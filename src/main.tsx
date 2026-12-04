import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './lib/i18n'
// Applies the saved text size / layout before the first render (no size jump on load).
import './lib/display-settings'
import App from './App.tsx'
import { API_BASE_URL } from './lib/api'
import { keepFocusedFieldVisible } from './lib/keep-field-visible'
import { captureReferralUrl } from './lib/referral-storage'
import { disablePageZoom } from './lib/page-zoom'

const releaseZoomLock = disablePageZoom()
if (import.meta.hot) import.meta.hot.dispose(releaseZoomLock)

// Phones: a tapped field always ends up above the keyboard.
keepFocusedFieldVisible()
captureReferralUrl(window.location.href)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The backend sleeps when idle (Render free plan) and takes ~30s to wake.
// Nudge it now, while the visitor is still on the splash, so it's ready sooner.
fetch(API_BASE_URL.replace(/\/api\/?$/, '') + '/health').catch(() => {
  // Purely a wake-up call; failures don't matter.
})

// A production preview can leave a worker controlling localhost. Remove only
// our shell caches in development so old bundles cannot shadow Vite updates.
if ("serviceWorker" in navigator && import.meta.env.DEV) {
  void navigator.serviceWorker.getRegistrations().then(async registrations => {
    const controlled = Boolean(navigator.serviceWorker.controller);
    await Promise.all(registrations.map(registration => registration.unregister()));
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.filter(name => name.startsWith("voicemunshi-shell-")).map(name => caches.delete(name)));
    }
    if (controlled) window.location.reload();
  }).catch(() => { /* Private browsing can restrict service-worker storage. */ });
}

// Only register in production — the dev server serves modules the cache would shadow.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Registration failures are non-fatal; the app still works online.
    })
  })
}
