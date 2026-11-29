# Supabase confidentiality boundary

This directory contains the first server-backed security boundary for player cards.

## Deployment order

1. Create the Supabase project.
2. Apply `migrations/001_case_confidentiality.sql`.
3. Populate `case_cards` from a trusted content-loading process. Do not expose this table through the client API.
4. Deploy `functions/get-player-card`.
5. Configure these function secrets:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
CASE_FILES_APP_ORIGIN
```

`CASE_FILES_APP_ORIGIN` must be the exact HTTPS origin hosting the application. Do not use `*` in production.

## Confidentiality boundary

Clients may read room membership and public room metadata subject to RLS. Direct reads from `case_cards` are revoked for anonymous and authenticated clients. The Edge Function verifies:

- A valid Supabase access token
- Membership in the requested room
- The requested player slot
- The case assigned to the room
- A phase in which cards may be revealed

Only then does it return one card.

Room memberships must use the same stable character IDs as the trusted `case_cards` rows. The legacy client derives an ID from the English character name when a case has not yet been migrated to explicit IDs (for example, `Dr. Simone Achebe` becomes `dr-simone-achebe`). Migrated cases should add explicit IDs and use those IDs in both public and confidential data.

Card responses are marked `Cache-Control: no-store` so browsers and intermediary caches do not retain confidential payloads.

The current legacy application can opt into this boundary by defining `window.CASE_FILES_CONFIDENTIALITY` before the application starts:

```js
window.CASE_FILES_CONFIDENTIALITY = {
  endpoint: 'https://PROJECT.supabase.co/functions/v1/get-player-card',
  roomId: 'ROOM_UUID',
  getAccessToken: async () => {
    // Return the current Supabase session access token.
  }
};
```

Secure-room configuration alone does not enable confidential delivery. The application must also be built without unrevealed `secretTruth` and `isKiller` fields in its public bundle and explicitly set:

```js
window.CASE_FILES_SECURE_CONTENT_READY = true;
```

Until that migration is complete, the client deliberately remains in offline mode. This prevents a server-backed room from creating a false security guarantee while the legacy case data is still inspectable in browser source and cache.

For the optional browser room client, define `window.CASE_FILES_SUPABASE` before the application starts:

```js
window.CASE_FILES_SUPABASE = {
  url: 'https://PROJECT.supabase.co',
  anonKey: 'PUBLIC_ANON_KEY'
};
```

The browser client uses Supabase anonymous authentication and stores its short-lived session in `sessionStorage`. It can create or join rooms through `window.CaseFilesSecureRooms`. The public anon key is safe to expose in the browser; the service-role key must never be placed in client code.

Without this configuration, the existing offline pass-and-play mode remains available. That mode is intentionally a limited-trust experience because its case secrets are client-side.

## Public case-data contract

New migrated cases must use the typed public-case contract in `src/domain/case/public-case.ts`. `validatePublicCase` rejects `secretTruth`, `isKiller`, `oath`, and their database-style equivalents at runtime. Keep confidential card fields only in the trusted `case_cards` import path and server response.
