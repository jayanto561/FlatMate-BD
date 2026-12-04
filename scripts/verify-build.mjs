import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const name = path.join(directory, entry.name);
      return entry.isDirectory() ? files(name) : [name];
    }),
  );
  return nested.flat();
}
for (const app of ["client", "owner", "admin"]) {
  const directory = path.join(root, app, "dist");
  const html = await readFile(path.join(directory, "index.html"), "utf8");
  if (
    !html.includes(
      `FlatMate BD | ${app === "client" ? "Client" : app === "owner" ? "Owner" : "Admin"}`,
    )
  ) {
    throw new Error(`${app}: incorrect page title in build.`);
  }
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)) {
    await stat(path.join(directory, match[1]));
  }
  const outputs = await files(directory);
  for (const file of outputs) {
    if (
      /(?:\.env|\.map$|firebase-adminsdk|service-account)/i.test(
        path.basename(file),
      )
    ) {
      throw new Error(
        `${app}: unexpected private or debugging file in deployment output.`,
      );
    }
    if (/\.(?:js|json|html)$/.test(file)) {
      const content = await readFile(file, "utf8");
      if (
        /-----BEGIN (?:RSA )?PRIVATE KEY-----|"type"\s*:\s*"service_account"/.test(
          content,
        )
      ) {
        throw new Error(
          `${app}: administrator credentials found in deployment output.`,
        );
      }
    }
  }
  const config = JSON.parse(
    await readFile(path.join(root, app, "vercel.json"), "utf8"),
  );
  if (
    config.outputDirectory !== "dist" ||
    !config.rewrites.some(
      (rule) => rule.source === "/(.*)" && rule.destination === "/index.html",
    )
  ) {
    throw new Error(`${app}: missing SPA deployment configuration.`);
  }
  console.log(
    `${app}: ${outputs.length} production files verified; asset references and SPA configuration valid.`,
  );
}
