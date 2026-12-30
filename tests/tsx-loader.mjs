// Permette a "node --test" di importare i componenti .tsx senza altre dipendenze
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const src = new URL("../src/", import.meta.url);

registerHooks({
	resolve(specifier, context, nextResolve) {
		const isAlias = specifier.startsWith("@/");
		const isLocal =
			specifier.startsWith(".") && context.parentURL?.startsWith(src.href);
		if (isAlias || isLocal) {
			const base = isAlias
				? new URL(specifier.slice(2), src)
				: new URL(specifier, context.parentURL);
			for (const extension of [".tsx", ".ts"]) {
				const url = base.href + extension;
				if (existsSync(fileURLToPath(url))) return { url, shortCircuit: true };
			}
		}
		// Next non dichiara gli "exports": fuori dal bundler serve l'estensione
		if (/^next\/[\w-]+$/.test(specifier))
			return nextResolve(`${specifier}.js`, context);
		return nextResolve(specifier, context);
	},
	load(url, context, nextLoad) {
		if (!url.startsWith(src.href) || !/\.tsx?$/.test(url))
			return nextLoad(url, context);
		const { outputText } = ts.transpileModule(
			readFileSync(fileURLToPath(url), "utf8"),
			{
				compilerOptions: {
					module: ts.ModuleKind.ESNext,
					target: ts.ScriptTarget.ES2022,
					jsx: ts.JsxEmit.ReactJSX,
				},
			}
		);
		return { format: "module", source: outputText, shortCircuit: true };
	},
});
