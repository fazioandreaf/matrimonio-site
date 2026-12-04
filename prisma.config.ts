import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer loads env files on its own. Load the same files Next.js
// and `vercel env pull` use locally; on Vercel the variables are already set.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
	schema: "prisma/schema.prisma",
	migrations: {
		path: "prisma/migrations",
	},
	datasource: {
		// process.env instead of env() so `prisma generate` (postinstall, build)
		// works without a database URL; migrate/db commands still need it.
		url: process.env.POSTGRES_URL,
	},
});
