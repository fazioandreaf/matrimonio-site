# 💒 Andrea & Giuliana

Un sito web elegante per condividere i momenti speciali del matrimonio, con una galleria privata dove gli invitati caricano e guardano le foto (salvate a qualità originale su Cloudflare R2).

## 🚀 Funzionalità

- **Homepage elegante** con informazioni sul matrimonio
- **Galleria foto privata** (`/galleria`): gli invitati entrano con un codice, caricano le foto a qualità originale e scaricano quelle degli altri
- **Programma eventi** dettagliato
- **Design responsive** ottimizzato per mobile e desktop
- **Upload diretto** su Cloudflare R2 con URL firmati
- **Deploy automatico** su Vercel

## 🛠️ Tecnologie Utilizzate

- **Next.js 15** - Framework React con App Router
- **TypeScript** - Tipizzazione statica
- **Tailwind CSS** - Styling utility-first
- **Cloudflare R2** - Archivio delle foto della galleria
- **Prisma Postgres** - RSVP ed elenco delle foto
- **Vercel** - Deploy e hosting
- **Lucide React** - Icone moderne

## 📦 Installazione

1. **Clona la repository**
   ```bash
   git clone <your-repo-url>
   cd matrimonio-site
   ```

2. **Installa le dipendenze**
   ```bash
   npm install
   ```

3. **Configura le variabili d'ambiente**
   ```bash
   cp env.example .env.local
   ```
   
   Compila le variabili: database, Resend, reCAPTCHA e quelle della galleria.

## 📷 Galleria foto

Configurazione (bucket R2, CORS, variabili su Vercel, tabella nel database, link per il QR code): vedi [docs/galleria.md](docs/galleria.md).

## 🚀 Deploy su Vercel

1. **Connetti il repository a Vercel**
2. **Aggiungi le variabili d'ambiente** in Vercel:
   - `CLOUDFLARE_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
   - `GALLERY_CODE` e `ADMIN_PASSWORD`
3. **Deploy automatico** ad ogni push

## 📱 Pagine del Sito

- **/** - Homepage con informazioni principali
- **/galleria** - Galleria foto privata (con codice)

## 🎨 Personalizzazione

### Modificare le informazioni del matrimonio
Edita il file `src/app/page.tsx` per cambiare:
- Nome degli sposi
- Data del matrimonio
- Luogo
- Descrizioni

### Modificare il programma eventi
Edita il file `src/app/events/page.tsx` per aggiornare:
- Orari degli eventi
- Luoghi
- Descrizioni

### Personalizzare i colori
Modifica il file `tailwind.config.js` per cambiare la palette colori.

## 🔒 Sicurezza

- Galleria accessibile solo con il codice degli invitati; bucket R2 privato
- Le foto vanno dal browser direttamente su R2 con URL firmati che fissano tipo e dimensione del file
- Dopo l'upload il server controlla dimensione e primi byte: solo le immagini vere diventano visibili
- Limiti per dispositivo e per l'intera galleria; gli sposi possono nascondere o eliminare qualsiasi foto
- HTTPS forzato su Vercel

## 📊 Performance

- **Ottimizzazione automatica** delle immagini con Cloudflare
- **Lazy loading** per le immagini
- **Server-side rendering** per SEO
- **CDN globale** per velocità di caricamento

## 🐛 Troubleshooting

### Errore di upload nella galleria
- Verifica le variabili `R2_*`, `CLOUDFLARE_ACCOUNT_ID` e `GALLERY_CODE` su Vercel
- Controlla la regola CORS del bucket (dominio del sito e header ammessi)
- Formati accettati: JPEG, HEIC, PNG e WebP fino a 30 MB

### Problemi di deploy
- Verifica che tutte le dipendenze siano installate
- Controlla i log di build su Vercel
- Assicurati che le variabili d'ambiente siano configurate

## 📞 Supporto

Per problemi o domande, contatta gli sviluppatori o apri un issue su GitHub.

---

**Fatto con ❤️ per il giorno più bello della vostra vita**