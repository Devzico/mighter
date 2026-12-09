# Building Mighter

Part of [Mighter](../README.md).

One script builds the whole APK. No Gradle, no Android Studio.

```bash
./build.sh 19 3.1     # ./build.sh <versionCode> <versionName>
```

The result is `build/mighter.apk`, signed and ready to install.

## What you need

| Thing | Version | Where the script expects it |
| --- | --- | --- |
| JDK | 17 | `~/jdk17` |
| Android SDK build-tools | 34.0.0 | `~/android-sdk/build-tools/34.0.0` |
| Android SDK platform | android-34 (`android.jar`) | `~/android-sdk/platforms/android-34` |
| `zip` | any | on `PATH` |

Those paths are the first lines of [build.sh](../build.sh). If your SDK lives somewhere else, change
`SDK=` and `JAVA_HOME=` at the top; nothing else needs touching. The minimum Android version is 24
(Android 7) and the target is 34.

## What the script does

| Step | Command | Result |
| --- | --- | --- |
| 1 | `aapt2 compile --dir app/src/main/res` | compiled resources |
| 2 | `aapt2 link ... -A app/src/main/assets` | `base.apk`: the manifest, the resources, and every game file packed into `assets/` |
| 3 | `javac` | `MainActivity.class` and the generated `R` class |
| 4 | `d8` | `classes.dex` |
| 5 | `zip` | `classes.dex` added to `base.apk` |
| 6 | `zipalign -p 4` | aligned APK, required before signing |
| 7 | `apksigner sign` | signed with `keys/mighter.keystore` |
| 8 | `apksigner verify --print-certs` | prints the certificate it was signed with |

The game files are not compiled or transformed: whatever is in `app/src/main/assets/` is what runs.
Edit a JavaScript file, rebuild, and the change is in the APK.

## The signing key

`keys/mighter.keystore`, alias `mighter`, is the key this app is signed with. The store and key
password are `android`, which is what [build.sh](../build.sh) passes; that is fine for a game you
install on your own phone, and it is not fine for a store listing. If you ever publish this app,
generate your own key with your own passwords and change the `apksigner` line to match.

Android will only install an update over an installed copy when both are signed with the same key.
So:

- keep `keys/mighter.keystore` and back it up;
- if it is lost, the next build cannot install over the copy on the phone. You would have to uninstall
  first, which deletes the saved progress;
- if the file is missing, the script generates a new one and warns you. A build signed with a new key
  is a different app as far as Android is concerned.

The keystore is ignored by [.gitignore](../.gitignore) so it does not go up to GitHub with the code.
More in [keys/README.md](../keys/README.md).

## Installing

```bash
adb install -r build/mighter.apk
```

Or copy the APK to the phone and open it (allow installing from this source once).

The `versionCode` has to be higher than the one already installed, or Android refuses the update.
`versionName` is only the label shown to people.

## Running the game in a browser

The game is a web page, so most of the work can be done without an APK at all:

```bash
cd app/src/main/assets
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html` in Chrome. Sound, the save file (in `localStorage`) and
the self-checks all work. The two Android-only calls, exiting the app and opening the YouTube/GitHub
links, fall back to `window.open` and do nothing harmful.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `aapt2: not found` | wrong SDK path at the top of `build.sh` |
| `javac: invalid target release` | not JDK 17, or `JAVA_HOME` not set by the script |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | the installed copy was signed with a different key: uninstall it first |
| `INSTALL_FAILED_VERSION_DOWNGRADE` | the `versionCode` you passed is not higher than the installed one |
| black screen on the phone | check the assets made it in: `unzip -l build/mighter.apk | grep index.html` |
