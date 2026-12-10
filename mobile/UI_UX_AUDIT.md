# UI/UX Audit – AI Millionaire Mobile

## Phạm vi đã rà soát

- Authentication: Google Login screen and session entry navigation.
- Main navigation and bottom tabs.
- Home, game, result, history, game detail, ranking and profile screens.
- Performance, knowledge profile and recommendation screens.
- Admin management screen and shared form/list components.
- Shared theme tokens, reusable buttons/inputs, question options, lifelines and prize ladder.
- Frontend game Redux flow and game API service contract (read-only inspection).

## Findings

### Critical

1. **Answer labels are not stable identifiers.** The game API receives `selectedAnswer` as the original A/B/C/D key. Lifeline results also refer to original answer keys. Display-only shuffling must never replace those keys.
2. **A previous result could leak into a new round.** Starting a new game from some entry points did not clear the previous Redux result, which could immediately route a fresh game to the result screen.

### High

1. Home content could exceed the available height on compact devices because the screen was not scrollable.
2. Login and result layouts had limited vertical overflow handling on short devices.
3. Recommendation screens could briefly show the empty state while the initial request was still loading.
4. Answer feedback did not have distinct selected/correct/wrong visual states or motion feedback.
5. There was no in-game audio preference or locally bundled game sound effect.

### Medium

1. Tab icons used inconsistent glyph sizing and the tab bar had no explicit elevation reset.
2. Shared design tokens did not yet describe all status/surface colors and modal radius.
3. Feedback and sound playback needed lifecycle cleanup and protection against repeated or racing playback.

### Low

1. Several screens still contain local style literals instead of consuming every shared theme token. These were not mass-refactored to avoid broad, unnecessary UI changes.

## Changes implemented

- Fisher–Yates shuffle runs on the current question ID and creates a copied display list.
- Every displayed answer retains its `originalLetter`; answer submission, 50:50 removal and audience percentages continue to use original answer keys.
- Result navigation carries the display-label map so the result screen can show the label the player saw.
- Question options now support correct/wrong states, a subtle pulse for correct answers and a short shake for wrong answers.
- Added haptic feedback for answer outcomes.
- Added original short WAV effects for correct, wrong, victory and game-over states.
- Added `expo-audio` at the Expo SDK 58 compatible version and a persisted sound on/off setting. Players are paused on mute/unmount; playback generations prevent stale async seek operations from starting audio after mute or navigation.
- New game and smart-practice entry points clear the previous game state before requesting a new round.
- Home, login and result screens support vertical scrolling on smaller displays.
- Recommendations now show a loading state rather than a premature empty state.
- Added shared status colors and refined tab bar dimensions.
- Added a GitHub Actions workflow using the existing EAS `preview` profile to build and upload an APK artifact.

## Files changed

- `mobile/package.json`
- `mobile/package-lock.json`
- `mobile/src/hooks/useGameAudio.js`
- `mobile/src/utils/shuffleAnswers.js`
- `mobile/tests/shuffleAnswers.test.cjs`
- `mobile/src/components/QuestionOption.js`
- `mobile/src/screens/game/GameScreen.js`
- `mobile/src/screens/game/ResultScreen.js`
- `mobile/src/screens/home/HomeScreen.js`
- `mobile/src/screens/auth/LoginScreen.js`
- `mobile/src/screens/history/HistoryScreen.js`
- `mobile/src/screens/learning/RecommendationsScreen.js`
- `mobile/src/screens/profile/ProfileScreen.js`
- `mobile/src/navigation/MainNavigator.js`
- `mobile/src/theme/colors.js`
- `mobile/src/theme/theme.js`
- `mobile/assets/audio/*.wav`
- `.github/workflows/build-android-apk.yml`

## Protected areas

No Backend source, database schema/configuration, API endpoint, HTTP method, request/response contract, API base URL, Google Sign-In configuration, JWT flow or authorization logic was changed.

## Verification status

- JSON syntax: `package.json` and `package-lock.json` parse successfully.
- Dependency install: GitHub Actions `npm ci` completed successfully.
- Shuffle unit tests: 3/3 passed (original-key/content preservation, reversible display mapping, incomplete-option handling).
- Android JS bundle: `npx expo export --platform android` completed successfully and included all four WAV assets.
- GitHub source: all changed files are present on `main`.
- Automated Android build workflow: configured to run `npm ci`, `expo install --check`, EAS Android preview build, APK download and artifact upload.
- Physical-device UI testing: pending; this environment cannot launch an Android handset or emulator.
- APK build: blocked until the repository has an `EXPO_TOKEN` Actions secret. The latest workflow run stopped at this explicit prerequisite; EAS build, APK download and artifact upload were not started.
- Expo compatibility check reports pre-existing patch-version drift for Expo, Expo Status Bar, React Native and React Native Screens. Those versions were intentionally left unchanged under the project's no-upgrade constraint.
- `npm ci` reported 8 dependency-tree vulnerabilities (4 moderate, 2 high, 2 critical). No automated dependency fixes were applied because they could alter protected dependency versions. The workflow checks this prerequisite and will then build with the existing `preview` profile, which is configured for APK output.

## Manual device test checklist

1. Google sign-in and session restoration.
2. Start a normal game and a smart-practice game.
3. Confirm options shuffle once per question and original answer matching remains correct.
4. Test 50:50 and audience help after shuffling.
5. Test correct/wrong feedback, audio on/off, and mute persistence after navigating away and returning.
6. Test win, loss, timeout, stop and replay flows.
7. Verify home, login, game, result, history, ranking and profile on small and large Android screens.
8. Confirm no audio from the previous round plays after replay.
