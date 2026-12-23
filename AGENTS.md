# By Order

A golf card game for two to four players on Android, built with Expo and React Native.

- `src/engine/` holds all the rules and never imports React. Every rule change needs a test in `src/__tests__/`.
- Cards whose wording only works for two have a `groupRule`, `groupWhen` or `groupLines`. Show card text through `ruleFor()`, `whenFor()` and `linesFor()`.
- `src/screens/` and `src/ui/` draw the game. Rounds change only through `act()` in `src/engine/game.ts`.
- `src/photo.ts` reads scorecards on the phone; `src/engine/scan.ts` turns the words into holes.
- `android/` is generated from `app.json`. Don't edit or commit it.
- Expo changes every release. Check https://docs.expo.dev/versions/v58.0.0/ before using its APIs, and add libraries with `npx expo install`.
- Before pushing: `npm run typecheck && npm test`.
