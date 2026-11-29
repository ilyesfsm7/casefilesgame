# Game engine extraction boundary

The legacy renderer remains the compatibility implementation. New gameplay
flows must use `createGameEngine` and dispatch typed actions rather than
mutating screen names or card state directly.

`game-engine.ts` deliberately contains no DOM, storage, audio, or Supabase
dependencies. That separation allows the same transition rules to power the
offline app, secure-room mode, and future automated tests.

`role-engine.ts` and `evidence-engine.ts` are pure gameplay services. They
accept validated data and return new values without mutating the legacy global
state or touching browser APIs.

Consumers should import from `src/engine/index.ts` rather than depending on
individual implementation paths.
