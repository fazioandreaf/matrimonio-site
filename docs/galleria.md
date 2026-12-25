# Galleria foto

Gli invitati aprono `/galleria`, inseriscono il codice (o usano il link del QR code), scrivono il loro nome e caricano le foto. Tutti vedono le foto di tutti e possono scaricare gli originali.

## Come funziona

- **Originale intatto.** Il browser carica il file così com'è (JPEG, HEIC, PNG o WebP fino a 30 MB) direttamente su Cloudflare R2, con URL firmati: i file non passano da Vercel.
- **Anteprime.** Nello stesso momento il browser crea un'anteprima JPEG da 2048 px per sfogliare e una miniatura da 600 px per la griglia. Le anteprime non contengono i dati EXIF.
- **Controlli.** Gli URL firmati fissano tipo e dimensione di ogni file. Dopo l'upload il server controlla su R2 dimensione e primi byte: se il file non è un'immagine vera viene cancellato.
- **Limiti.** Al massimo 300 foto per dispositivo, 20.000 foto e 150 GB in tutto (`src/lib/galleryShared.ts`).
- **Moderazione.** Le foto sono visibili subito. Chi le ha caricate può eliminarle dallo stesso dispositivo. Gli sposi entrano da "Area sposi" in fondo alla pagina con `ADMIN_PASSWORD` e possono nascondere o eliminare qualsiasi foto.
- **Privacy.** Il bucket è privato. Le foto si vedono solo con il codice, tramite URL firmati che scadono dopo circa un'ora. Gli originali mantengono i dati EXIF, compresa l'eventuale posizione GPS.

## Configurazione (una volta)

### 1. Bucket R2 privato

Dashboard Cloudflare → R2 → **Create bucket**, per esempio `matrimonio-foto`. Lascia disattivati sia l'accesso pubblico sia l'URL `r2.dev`.

Non usare il vecchio bucket `images`: è pubblico tramite `r2.dev`.

### 2. Regola CORS

Bucket → Settings → **CORS policy**. Sostituisci `<dominio-del-sito>` con il dominio vero:

```json
[
	{
		"AllowedOrigins": ["https://<dominio-del-sito>", "http://localhost:3000"],
		"AllowedMethods": ["GET", "PUT", "HEAD"],
		"AllowedHeaders": ["content-type", "cache-control", "content-disposition"],
		"ExposeHeaders": ["ETag"],
		"MaxAgeSeconds": 3600
	}
]
```

### 3. Token API

R2 object storage → Overview → **Account Details** → **Manage** accanto a API Tokens → **Create Account API token**. Scegli il permesso **Object Read & Write**, limitato al solo bucket della galleria. Copia l'Access Key ID e la Secret Access Key: la secret si vede una volta sola.

### 4. Variabili su Vercel

Settings → Environment Variables, per Production (e Preview se vuoi provarla lì):

| Variabile               | Valore                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `CLOUDFLARE_ACCOUNT_ID` | ID dell'account Cloudflare (c'è già)                                                                                    |
| `R2_ACCESS_KEY_ID`      | dal token del punto 3                                                                                                   |
| `R2_SECRET_ACCESS_KEY`  | dal token del punto 3                                                                                                   |
| `R2_BUCKET`             | `matrimonio-foto`                                                                                                       |
| `GALLERY_CODE`          | il codice per gli invitati. Maiuscole, spazi e simboli non contano: `Andrea & Giuliana 27` vale come `andreagiuliana27` |
| `ADMIN_PASSWORD`        | la password degli sposi (c'è già nel `.env` locale)                                                                     |

Senza `GALLERY_CODE` o le variabili R2, la pagina mostra "La galleria aprirà a breve".

### 5. Tabella nel database

La galleria usa la tabella `photo` nello stesso database degli RSVP. Si crea una volta sola, da locale:

```bash
vercel env pull .env.local
npx prisma db push
```

`db push` aggiunge la tabella `photo` e non tocca `rsvp`. Se Prisma parla di perdita di dati, fermati e controlla.

### 6. QR code

Il link da mettere nel QR code è:

```
https://<dominio-del-sito>/galleria?codice=<GALLERY_CODE>
```

Chi lo apre entra direttamente, e il codice sparisce dall'indirizzo. Cambiando `GALLERY_CODE` i vecchi accessi smettono di funzionare.

## Costi

Con R2 lo spazio costa $0,015 per GB al mese oltre i 10 GB gratuiti, e il traffico in uscita è gratis. 10.000 foto originali occupano circa 55 GB, cioè meno di un dollaro al mese.

## Dopo il matrimonio: scaricare tutto

Con [rclone](https://rclone.org/) si scaricano tutti gli originali:

```bash
rclone config create r2 s3 provider=Cloudflare access_key_id=<R2_ACCESS_KEY_ID> secret_access_key=<R2_SECRET_ACCESS_KEY> endpoint=https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com
```

```bash
rclone copy r2:matrimonio-foto/foto ./foto-matrimonio --include "*/originale.*"
```

Il nome di chi ha caricato ogni foto è nella tabella `photo` (colonne `uploaderName` e `originalKey`).
