# Changelog

All notable changes to `react-native-push-doctor` are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.4] - 2026-12-24

### Compatibility

- React Native 0.89: the CLI knows the 0.89 template default (`targetSdkVersion = 37`), so an RN 0.89 app without a
  readable `build.gradle` gets an exact value instead of "at least 36". Bundled policy data is now `2026.12.23`.
- The example app runs on React Native 0.89.1.

### Docs

- README quick start: how to check that the native module is in the build, and the CLI exit code. New troubleshooting
  entries: the Old Architecture, Expo plugin options without prebuild, Samsung Settings BACK behaviour, and CLI
  "at least" targetSdk values.
- AGENTS.md: "Verify the result" steps and a "Facts" list for coding agents.

### Tests

- Cover telemetry opt-out, automatic flushing, callback exceptions and failed requests (#12).

Thanks to @Abolfazlrwm for the telemetry tests (#27).

## [0.1.3] - 2026-12-21

- npm keywords: multi-word keywords are now hyphenated (`battery-optimization`, `push-notifications-not-working`), because npm strips the spaces and the run-together words never matched a search.

## [0.1.2] - 2026-12-14

Updates the bundled `android-oem-settings` to 0.1.1, which adds real-device `verified` records for Motorola
Moto G10 (Android 11). No change to the library's behaviour.

### Changed

- Depends on `android-oem-settings` 0.1.1 (was 0.1.0).

### Tests

- `parseJsonWithPositions` is checked for exact 1-based line and column positions (keys, array elements, nested
  and empty containers, `~0` / `~1` pointer escapes, escaped strings, non-ASCII text, CRLF) and for matching
  `JSON.parse` values and errors (#16).

## [0.1.1] - 2026-12-12

No changes to the library's behaviour. This release updates the README and package keywords on the npm page.

### Docs

- README: the opening line names the problem (push notifications not arriving on Xiaomi, Samsung, OPPO, vivo and
  iOS) and says it is for React Native (New Architecture) and Expo; badges for weekly downloads, Expo SDK 52+ and
  New Architecture only.
- `package.json` keywords: the most-searched terms (`push notifications not working`, `fcm`, `expo-notifications`,
  `notifee`, `react-native-firebase`, `dontkillmyapp`) come first.

### Tests

- GitHub Actions annotation formatting is covered for severity levels, escaping, locations, attribution, fix hints
  and suppressed findings (#17).
- Every `SRC` entry in `src/sources.ts` is checked for a non-empty `api`, an `https:` URL on an allowed docs
  host and a valid `kind` (#13).

Thanks to @pkray2012 and @bugs0000 for their first contributions.

## [0.1.0] - 2026-12-08

First public release.

### Added

- `diagnose(options)`: a ranked `DiagnosisReport` of every setting that can stop push notifications, with `status`
  (`problem` / `ok` / `unknown` / `not_applicable`), `severity`, `confidence` and the source API + doc URL for
  each item. Never throws for device state; unreadable values are `unknown`.
  - Android: notification permission and app switch, paused apps, channels and channel groups, battery
    (Unrestricted / Optimized / Restricted), battery saver, standby bucket, Data Saver, hibernation, process-exit
    history, exact alarms, full-screen intents, Do Not Disturb, Google Play services, FCM token, FCM priority
    downgrades, and OEM screens (autostart, background activity, app launch, sleeping apps, battery, MIUI
    optimisation off, Sony STAMINA).
  - iOS: authorization (denied, not determined, provisional), alert / sound / badge / lock screen / Notification
    Center switches, Time Sensitive, Critical Alerts, Scheduled Summary, Focus, Low Power Mode, Background App
    Refresh, APNs registration.
- Profiles `chat`, `calling`, `alarm`, `delivery-orders`, `reminders`, `marketing`, and custom weight profiles.
- `fix(item)`: permission dialogs or settings screens tried in order (maker → stock Android → App info), every
  attempt reported, re-check when the user returns (`stateChanged`).
- `openSettings(purpose)`, `attest()` / `clearAttestations()`, `getLastReport()`, `registerProbe()`.
- `useDiagnosis()` React hook with foreground refresh.
- Drop-in, themeable, translatable notification health screen and building blocks (`react-native-push-doctor/ui`).
- FCM priority-downgrade detector: `recordRemoteMessage` (React Native Firebase), `recordExpoNotification`
  (expo-notifications), Kotlin `PushDoctorFcm.record`, or the passive receiver.
- Expo config plugin: `batteryExemptionRequest`, `fullScreenIntent`, `exactAlarm`, `fcmPriorityReceiver`,
  `bootReceiver`; all off by default, with build-time Google Play policy warnings.
- Opt-in signed (ed25519) remote refresh of the OEM dataset; opt-in telemetry to the developer's own endpoint.
- CLI `npx react-native-push-doctor`: Google Play policy and push setup lint, permission attribution ("which
  library added this permission"), FCM / APNs / Expo payload lint, text / JSON / SARIF / GitHub output, baselines,
  rule plugins, safe fixes, and a "Push notifications" section in `npx react-native doctor`.
  - Attribution names the exact source: a non-main source set (`src/debug`, flavors) from the merger report, and
    our own config plugin flag (`batteryExemptionRequest`, `fullScreenIntent`, `exactAlarm` in app.json), whose
    fix is "turn the flag off" instead of editing a generated manifest.
  - `manifest.fgs-type-permission-missing` is `low` and conditional for a service that only a library declares
    (it crashes only if started); it stays `critical` for the app's own services and for expo-location with its
    foreground-service switch on.
  - `manifest.post-notifications-missing` is `medium` and conditional when no notification library is installed.
- Jest mock: `react-native-push-doctor/mock`, with every export of the main entry (parity-tested).

[0.1.4]: https://github.com/farisbasha/react-native-push-doctor/compare/react-native-push-doctor@0.1.3...react-native-push-doctor@0.1.4
[0.1.3]: https://github.com/farisbasha/react-native-push-doctor/compare/react-native-push-doctor@0.1.2...react-native-push-doctor@0.1.3
[0.1.2]: https://github.com/farisbasha/react-native-push-doctor/compare/react-native-push-doctor@0.1.1...react-native-push-doctor@0.1.2
[0.1.1]: https://github.com/farisbasha/react-native-push-doctor/compare/react-native-push-doctor@0.1.0...react-native-push-doctor@0.1.1
[0.1.0]: https://github.com/farisbasha/react-native-push-doctor/releases/tag/react-native-push-doctor@0.1.0
