# Backend integration boundary

Place API adapters here after the backend is specified. No endpoints, authentication mechanism, schema, database, or provider is assumed. Use `src/config/env.ts` for the eventual public API URL. Backend authorization must enforce roles independently of frontend navigation. Do not persist identity documents, OTPs, or credentials in the browser.
