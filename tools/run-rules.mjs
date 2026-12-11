import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const require = createRequire(import.meta.url);
const cli = require.resolve("firebase-tools/lib/bin/firebase.js");
const env = { ...process.env };
// Shell DEBUG flags can cause the CLI to log its entire inherited environment.
delete env.DEBUG;

// Rules tests clear Firestore before each case. Run them on a disposable port so
// that the suite can never clear a developer's already-running emulator data.
const configDir = await mkdtemp(join(tmpdir(), "flatmate-rules-tests-"));
const configPath = join(configDir, "firebase.json");
await writeFile(
  configPath,
  JSON.stringify({
    firestore: { rules: resolve(import.meta.dirname, "../firestore.rules") },
    emulators: { firestore: { port: 18080 }, ui: { enabled: false } },
  }),
);
const child = spawn(
  process.execPath,
  [
    cli,
    "emulators:exec",
    "--config",
    configPath,
    "--only",
    "firestore",
    "--project",
    "demo-flatmate-bd",
    "node --test rules.test.mjs",
  ],
  { cwd: import.meta.dirname, env, stdio: "inherit" },
);
child.on("error", (e) => {
  console.error(e.message);
  void rm(configDir, { recursive: true, force: true });
  process.exitCode = 1;
});
child.on("exit", async (code) => {
  await rm(configDir, { recursive: true, force: true });
  process.exitCode = code ?? 1;
});
