import { createHash, createHmac } from "node:crypto";

// Accesso a Cloudflare R2 tramite l'API compatibile S3, con URL firmati
// (AWS Signature V4 in query string). Niente SDK: servono solo PUT, GET,
// HEAD e DELETE, e così decidiamo noi quali header firmare (tipo e
// dimensione del file, che R2 poi fa rispettare).

export interface R2Config {
	endpoint: string; // es. https://<account>.r2.cloudflarestorage.com
	bucket: string; // vuoto se il bucket è già nell'host (solo per i test)
	accessKeyId: string;
	secretAccessKey: string;
	region?: string; // "auto" per R2
}

export function r2Config(): R2Config | null {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
	const accessKeyId = process.env.R2_ACCESS_KEY_ID;
	const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
	const bucket = process.env.R2_BUCKET;
	// R2_ENDPOINT serve solo per puntare a un R2 finto in locale
	const endpoint =
		process.env.R2_ENDPOINT ||
		(accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");
	if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) return null;
	return {
		endpoint: endpoint.replace(/\/+$/, ""),
		bucket,
		accessKeyId,
		secretAccessKey,
	};
}

// RFC 3986: encodeURIComponent lascia !'()* che SigV4 vuole codificati
function encodeRfc3986(value: string): string {
	return encodeURIComponent(value).replace(
		/[!'()*]/g,
		(c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
	);
}

const sha256Hex = (data: string) =>
	createHash("sha256").update(data, "utf8").digest("hex");

const hmac = (key: Buffer | string, data: string) =>
	createHmac("sha256", key).update(data, "utf8").digest();

// 2013-05-24T00:00:00.000Z -> 20130524T000000Z
const toAmzDate = (date: Date) =>
	date.toISOString().replace(/[:-]|\.\d{3}/g, "");

export interface PresignOptions {
	method: "GET" | "PUT" | "HEAD" | "DELETE";
	key: string;
	expiresIn: number; // secondi
	// Header firmati: il client deve inviarli identici (content-length lo
	// imposta il browser da solo in base al file)
	headers?: Record<string, string>;
	date?: Date;
}

export function presignUrl(config: R2Config, options: PresignOptions): string {
	const region = config.region ?? "auto";
	const amzDate = toAmzDate(options.date ?? new Date());
	const day = amzDate.slice(0, 8);
	const scope = `${day}/${region}/s3/aws4_request`;
	const endpoint = new URL(config.endpoint);

	const segments = [config.bucket, ...options.key.split("/")].filter(Boolean);
	const canonicalUri = "/" + segments.map(encodeRfc3986).join("/");

	const headers = new Map<string, string>([["host", endpoint.host]]);
	for (const [name, value] of Object.entries(options.headers ?? {})) {
		headers.set(name.toLowerCase(), value.trim().replace(/\s+/g, " "));
	}
	const headerNames = [...headers.keys()].sort();
	const canonicalHeaders = headerNames
		.map((name) => `${name}:${headers.get(name)}\n`)
		.join("");
	const signedHeaders = headerNames.join(";");

	const canonicalQuery = [
		["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
		["X-Amz-Credential", `${config.accessKeyId}/${scope}`],
		["X-Amz-Date", amzDate],
		["X-Amz-Expires", String(options.expiresIn)],
		["X-Amz-SignedHeaders", signedHeaders],
	]
		.map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)])
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.map(([k, v]) => `${k}=${v}`)
		.join("&");

	const canonicalRequest = [
		options.method,
		canonicalUri,
		canonicalQuery,
		canonicalHeaders,
		signedHeaders,
		"UNSIGNED-PAYLOAD",
	].join("\n");

	const stringToSign = [
		"AWS4-HMAC-SHA256",
		amzDate,
		scope,
		sha256Hex(canonicalRequest),
	].join("\n");

	const signingKey = hmac(
		hmac(hmac(hmac(`AWS4${config.secretAccessKey}`, day), region), "s3"),
		"aws4_request"
	);
	const signature = createHmac("sha256", signingKey)
		.update(stringToSign, "utf8")
		.digest("hex");

	return `${endpoint.origin}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

// URL di lettura stabili per un'ora (data arrotondata all'ora, validità 2 ore):
// il browser può tenerle in cache mentre si sfoglia la galleria.
export function presignDisplayUrl(config: R2Config, key: string): string {
	const date = new Date();
	date.setUTCMinutes(0, 0, 0);
	return presignUrl(config, { method: "GET", key, expiresIn: 7200, date });
}

export async function headObject(
	config: R2Config,
	key: string
): Promise<{ size: number; contentType: string } | null> {
	const url = presignUrl(config, { method: "HEAD", key, expiresIn: 60 });
	const res = await fetch(url, { method: "HEAD", cache: "no-store" });
	if (res.status === 404) return null;
	if (!res.ok) throw new Error(`R2 HEAD ${res.status}`);
	return {
		size: Number(res.headers.get("content-length") ?? -1),
		contentType: res.headers.get("content-type") ?? "",
	};
}

// Primi byte di un oggetto, per controllare che sia davvero un'immagine
export async function readObjectStart(
	config: R2Config,
	key: string,
	length: number
): Promise<Uint8Array | null> {
	const url = presignUrl(config, { method: "GET", key, expiresIn: 60 });
	const res = await fetch(url, {
		headers: { Range: `bytes=0-${length - 1}` },
		cache: "no-store",
	});
	if (res.status === 404) return null;
	if (!res.ok || !res.body) throw new Error(`R2 GET ${res.status}`);

	// Se il Range venisse ignorato non scarichiamo tutto il file
	const reader = res.body.getReader();
	const bytes = new Uint8Array(length);
	let filled = 0;
	while (filled < length) {
		const { done, value } = await reader.read();
		if (done) break;
		const take = Math.min(value.length, length - filled);
		bytes.set(value.subarray(0, take), filled);
		filled += take;
	}
	// Senza await: il fetch di Next.js duplica il corpo della risposta e
	// l'annullamento di una sola copia non si conclude mai
	reader.cancel().catch(() => {});
	return bytes.subarray(0, filled);
}

export async function deleteObjects(
	config: R2Config,
	keys: string[]
): Promise<void> {
	await Promise.all(
		keys.map(async (key) => {
			const url = presignUrl(config, { method: "DELETE", key, expiresIn: 60 });
			const res = await fetch(url, { method: "DELETE", cache: "no-store" });
			if (!res.ok && res.status !== 404) {
				throw new Error(`R2 DELETE ${res.status}`);
			}
		})
	);
}
