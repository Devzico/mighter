#!/bin/bash
# Mighter APK build: aapt2 -> javac -> d8 -> zipalign -> apksigner
# usage: ./build.sh <versionCode> <versionName>      e.g.  ./build.sh 18 3.1
# The signing key lives in keys/mighter.keystore. If it is missing a new key is
# generated, and a build signed with a new key will NOT install over the app
# already on the phone. See keys/README.md.
set -e
cd "$(dirname "$0")"
SDK="$HOME/android-sdk"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
export JAVA_HOME="$HOME/jdk17"
PATH="$JAVA_HOME/bin:$PATH"
A="$PWD/app/src/main"
OUT="$PWD/build"
KS="$PWD/keys/mighter.keystore"
VCODE="${1:-1}"
VNAME="${2:-1.0}"

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

"$BT/aapt2" compile --dir "$A/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" \
  --manifest "$A/AndroidManifest.xml" \
  "$OUT/res.zip" -A "$A/assets" \
  --java "$OUT/gen" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VCODE" --version-name "$VNAME" \
  --no-version-vectors

javac -source 8 -target 8 -nowarn \
  -bootclasspath "$JAR" -classpath "$JAR" \
  -d "$OUT/classes" \
  $(find "$A/java" -name '*.java') $(find "$OUT/gen" -name '*.java')

"$BT/d8" --lib "$JAR" --min-api 24 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
cd "$OUT"
zip -q -j base.apk dex/classes.dex
"$BT/zipalign" -f -p 4 base.apk aligned.apk

if [ ! -f "$KS" ]; then
  echo "warning: $KS not found, generating a NEW key: this build will not update an installed copy"
  keytool -genkeypair -v -keystore "$KS" -storepass android -keypass android \
    -alias mighter -keyalg RSA -keysize 2048 -validity 10950 \
    -dname "CN=Mighter, OU=Games, O=Mighter, L=Cairo, C=EG" > /dev/null 2>&1
fi

"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --min-sdk-version 24 --out mighter.apk aligned.apk

"$BT/apksigner" verify --print-certs mighter.apk | head -3
ls -l mighter.apk
