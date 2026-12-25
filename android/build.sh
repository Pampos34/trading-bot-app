#!/usr/bin/env bash
# Builds build/tradebot.apk (or with FROM=../android-lab: the Lab app, build/lab.apk) with the plain Android tools (no Gradle, no outside libraries).
# Needs ANDROID_HOME, key.p12 (any key: here it is a throwaway one, only for the test phone) and KEY_PASS. VERSION = a number that only goes up.
# build/<name>-unsigned.apk is the same app without a signature: the owner signs exactly that file elsewhere, with a key that is never in this project.
set -euo pipefail
cd "$(dirname "$0")"
BT=$(ls -d "$ANDROID_HOME"/build-tools/3[4-9]* | sort -V | tail -1)
JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-9] | sort -V | tail -1)/android.jar
FROM=${FROM:-.}; OUT=${OUT:-tradebot}
rm -rf build/{gen,classes,res.zip,base.apk,classes.dex} && mkdir -p build/gen build/classes
"$BT/aapt2" compile --dir "$FROM/res" -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest "$FROM/AndroidManifest.xml" --java build/gen build/res.zip \
  --min-sdk-version 29 --target-sdk-version 34 --version-code "$VERSION" --version-name "1.$VERSION"
javac -nowarn -source 17 -target 17 -cp "$JAR" -d build/classes $(find "$FROM/src" build/gen -name '*.java') 2>&1 | grep -v '^Note:\|^warning:\|^[0-9]* warning' || true
"$BT/d8" --release --min-api 29 --lib "$JAR" --output build $(find build/classes -name '*.class')
(cd build && zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk "build/$OUT-unsigned.apk"
"$BT/apksigner" sign --ks key.p12 --ks-type PKCS12 --ks-pass env:KEY_PASS --out "build/$OUT.apk" "build/$OUT-unsigned.apk"
"$BT/apksigner" verify --print-certs "build/$OUT.apk" | grep SHA-256
ls -l "build/$OUT.apk"
