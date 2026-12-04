import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const apps = process.argv.includes("--all")
  ? ["client", "owner", "admin"]
  : [path.basename(process.cwd())];
const required = ["API_KEY", "AUTH_DOMAIN", "PROJECT_ID", "APP_ID"];
const projects = new Set();
for (const app of apps) {
  if (!["client", "owner", "admin"].includes(app)) {
    throw new Error("Run this check from a portal directory, or pass --all.");
  }
  const directory = path.join(root, app);
  const require = createRequire(path.join(directory, "package.json"));
  const { loadEnv } = await import(require.resolve("vite"));
  const env = loadEnv("production", directory, "VITE_");
  const missing = required.filter((key) => {
    const value = env[`VITE_FIREBASE_${key}`]?.trim();
    return !value || /YOUR_|REPLACE_|placeholder|^<|^undefined$/i.test(value);
  });
  if (missing.length) {
    throw new Error(
      `${app}: configure ${missing.map((key) => `VITE_FIREBASE_${key}`).join(", ")} before building. See docs/deployment.md.`,
    );
  }
  if (!/^[a-zA-Z0-9.-]+$/.test(env.VITE_FIREBASE_AUTH_DOMAIN)) {
    throw new Error(
      `${app}: VITE_FIREBASE_AUTH_DOMAIN must be a hostname without https:// or a path.`,
    );
  }
  projects.add(env.VITE_FIREBASE_PROJECT_ID);
  console.log(
    `${app}: production Firebase configuration present (Storage not required).`,
  );
}
if (projects.size > 1) {
  throw new Error("All portals must use the same Firebase project.");
}
