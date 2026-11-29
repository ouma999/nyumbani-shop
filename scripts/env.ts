// Loads .env when present (local runs). On hosts like Vercel the variables are already set.
try { process.loadEnvFile(".env"); } catch {}
