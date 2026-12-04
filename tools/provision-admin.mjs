// Trusted terminal only. Password is requested privately and never stored here.
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { createInterface } from "node:readline/promises";

const [projectId, email] = process.argv.slice(2);
if (!projectId || !email || !email.includes("@")) {
  console.error("Usage: npm run provision-admin -- PROJECT_ID EMAIL");
  process.exit(1);
}
if (!process.stdin.isTTY) {
  console.error(
    "Run this command in an interactive terminal to enter the password privately.",
  );
  process.exit(1);
}

function passwordPrompt() {
  return new Promise((resolve, reject) => {
    let password = "";
    process.stdout.write("Account password (hidden): ");
    process.stdin.setRawMode(true);
    process.stdin.resume();
    function finish() {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
      process.stdout.write("\n");
    }
    function onData(data) {
      for (const char of data.toString()) {
        if (char === "\u0003" || char === "\u0004") {
          finish();
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          finish();
          resolve(password);
          return;
        }
        if (char === "\u007f" || char === "\b")
          password = password.slice(0, -1);
        else if (char >= " ") password += char;
      }
    }
    process.stdin.on("data", onData);
  });
}

try {
  initializeApp({ credential: applicationDefault(), projectId });
  const auth = getAuth();
  // Verify trusted credentials before asking for a password or changing anything.
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch (error) {
    if (error.code !== "auth/user-not-found") throw error;
  }
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await prompt.question(
    `${user ? "Reset password and grant" : "Create account and grant"} admin access to ${email} in ${projectId}? Type yes: `,
  );
  prompt.close();
  if (answer.trim() !== "yes") throw new Error("Cancelled. No changes made.");
  const password = await passwordPrompt();
  if (password.length < 6)
    throw new Error("Firebase requires a password of at least 6 characters.");
  user = user
    ? await auth.updateUser(user.uid, { password })
    : await auth.createUser({ email, password });
  await auth.setCustomUserClaims(user.uid, {
    ...user.customClaims,
    admin: true,
  });
  console.log(
    `Administrator configured: ${email} (UID ${user.uid}). Sign out and sign in again.`,
  );
} catch (error) {
  console.error(`Admin setup failed: ${error.message}`);
  process.exitCode = 1;
}
