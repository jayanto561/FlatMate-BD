import { defineConfig, devices } from '@playwright/test'

const FIREBASE_ENV = [
  'VITE_FIREBASE_API_KEY=fake-api-key',
  'VITE_FIREBASE_AUTH_DOMAIN=localhost',
  'VITE_FIREBASE_PROJECT_ID=demo-flatmate-bd',
  'VITE_FIREBASE_STORAGE_BUCKET=demo-flatmate-bd.appspot.com',
  'VITE_FIREBASE_MESSAGING_SENDER_ID=0',
  'VITE_FIREBASE_APP_ID=1:0:web:0',
  'VITE_USE_EMULATORS=true',
].join(' ')

/**
 * End-to-end tests against local emulators (Auth, Firestore, Storage, Functions) and the dev servers
 * for the client (4173) and owner (5174) apps. Nothing here touches a real Firebase project.
 * Run: npm run e2e. The functions package is built first so the emulator can load it.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  globalSetup: './e2e/support/seed.ts',
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4173' },
    },
  ],
  webServer: [
    {
      command:
        'pkill -f "[c]loud-firestore-emulator"; true; node tools/node_modules/firebase-tools/lib/bin/firebase.js emulators:start --only auth,firestore,functions,storage --project demo-flatmate-bd',
      cwd: '..',
      url: 'http://127.0.0.1:9099',
      reuseExistingServer: true,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: `${FIREBASE_ENV} npx vite --port 4173 --strictPort`,
      url: 'http://localhost:4173',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: `${FIREBASE_ENV} npx vite --port 5174 --strictPort`,
      cwd: '../owner',
      url: 'http://localhost:5174',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
})
