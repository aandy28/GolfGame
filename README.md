# By Order

A card game for two to four golfers, played during a real round. Each hole has a notice from the Committee, and each player has an envelope of slips to help themselves or annoy a rival. The app deals the cards and keeps score.

## Put it on an Android phone

1. On the phone, open https://aandy28.github.io/GolfGame/ and tap **Download for Android**.
2. Open `by-order.apk` when it has downloaded.
3. If Android asks, allow your browser to install apps.

Every push to `main` runs the tests, builds a new APK and replaces that file. New builds install over the old one and keep your courses and current round.

These builds are signed with the standard public test key, which is fine for your own phones. The Play Store needs a private key of your own, and switching to it later means uninstalling the test version first.

## Work on it

```
npm install
npm test          # rules, scoring and scorecard reading
npm run web       # quick look in a browser (no camera)
npx expo run:android   # full app, with Android Studio installed
```

Reading a scorecard photo uses native code, so Expo Go won't run the app.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/engine` | Cards, courses, handicaps, scoring and scorecard reading. No screens. |
| `src/screens` | One file per screen |
| `src/ui` | Shared buttons, signs, envelopes, colours and wording |
| `site` | The landing page, published to GitHub Pages. Run `npm run site:cards` after changing a card |
| `src/__tests__` | Tests, including hundreds of simulated rounds |

## Privacy

Courses and rounds are saved only on the phone. Scorecard photos are read on the phone by Google's ML Kit and aren't uploaded by the app.
