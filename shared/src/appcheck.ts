import { getApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'

/**
 * Turns on App Check with reCAPTCHA v3 when a site key is configured.
 * Without a key nothing is initialised and the apps still work. The server enforces App Check only when
 * ENFORCE_APP_CHECK=true is set on Cloud Functions. For local development, register a debug token in the
 * Firebase console (App Check > Apps > Manage debug tokens); shared code does not read env vars.
 */
export function initAppCheck(siteKey: string | undefined): void {
  if (!siteKey) return
  initializeAppCheck(getApp(), {
    provider: new ReCaptchaV3Provider(siteKey),
    isTokenAutoRefreshEnabled: true,
  })
}
