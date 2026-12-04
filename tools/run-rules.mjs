import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const cli = require.resolve("firebase-tools/lib/bin/firebase.js");
const env = { ...process.env };
// Shell DEBUG flags can cause the CLI to log its entire inherited environment.
delete env.DEBUG;
const child = spawn(
  process.execPath,
  [
    cli,
    "emulators:exec",
    "--config",
    "../firebase.json",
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
  process.exitCode = 1;
});
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
