# By Order

A two-player golf card game for Android, built with Expo and React Native.

- `src/engine/` holds all the rules and never imports React. Every rule change needs a test in `src/__tests__/`.
- `src/screens/` and `src/ui/` draw the game. Rounds change only through `act()` in `src/engine/game.ts`.
- `src/photo.ts` reads scorecards on the phone; `src/engine/scan.ts` turns the words into holes.
- `android/` is generated from `app.json`. Don't edit or commit it.
- Expo changes every release. Check https://docs.expo.dev/versions/v58.0.0/ before using its APIs, and add libraries with `npx expo install`.
- Before pushing: `npm run typecheck && npm test`.
