# Web, iOS, Android, and push notifications

## Current delivery

The [`apps/web`](../apps/web) client is a **responsive** Vite + React app with a **PWA** manifest (`vite-plugin-pwa`). It is meant to be used from:

- Desktop and mobile **browsers** (installable via “Add to Home Screen” on iOS/Android).
- Wrapped later as a **native shell** if you need store distribution or **push** (e.g. digest or scheduled alerts).

## iOS and Android browsers

- Use **Safari** (iOS) or **Chrome** (Android) against your deployed HTTPS origin.
- Ensure the API is reachable over HTTPS with **CORS** enabled for that origin (the API uses `@fastify/cors` with `origin: true` for development; tighten for production).
- The root layout uses `100dvh` and `viewport-fit=cover` so notched devices lay out reasonably.

## Path to native apps and push

1. **Capacitor (wrap the web build)**  
   - Build `apps/web` (`pnpm --filter @tpm/web run build`).  
   - Add Capacitor to the web project, point `webDir` at `dist`, add iOS/Android platforms.  
   - Use **Capacitor Push Notifications** + FCM/APNs for alerts you add later (e.g. scheduled summaries).

2. **Expo (React Native)**  
   - Share types and API client logic via a `packages/mobile-shared` workspace package.  
   - Rebuild the UI in React Native, or use **Expo Web** if you want one RN codebase for all surfaces.  
   - Use **Expo Notifications** for push.

3. **Backend hooks for notifications**  
   - If you add scheduled or delegated runs later, emit a webhook or enqueue a **notification** job when work finishes.  
   - That job can call FCM/APNs with the user’s device token (stored after login on mobile).

## Security reminder

Never ship **OpenAI** (or other LLM) API keys inside mobile apps. All model calls should continue to flow through **`apps/api`**.
