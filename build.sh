#!/usr/bin/env bash
# Lull build: no Gradle, same toolchain as Lumen and Engram (tools/toolchain.sh sets it up in $TC).
# The version comes from AndroidManifest.xml. LULL_KEYS is the folder with lull.p12 and pass.txt.
# RELEASE=1 also puts the signed APK in releases/; merging that to main publishes it.
set -euo pipefail
cd "$(dirname "$0")"
TC=${TC:-/root/tc}
AJ=$TC/aj/android-36/android.jar
AJRES=$TC/aj/android-34/android.jar  # this aapt2 cannot read the API 35+ resource table
AAPT2=$TC/aapt2dl/aapt2/bin/Linux/aapt2
VN=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
VC=$(sed -n 's/.*android:versionCode="\([0-9]*\)".*/\1/p' AndroidManifest.xml)
KEYS=${LULL_KEYS:?set LULL_KEYS to the folder with lull.p12 and pass.txt}
B=build/apk; rm -rf $B; mkdir -p $B/gen/com/ev/lull $B/classes dist

echo "▸ Tests"
node --test test/*.test.js > $B/tests.log || { cat $B/tests.log; exit 1; }

echo "▸ Lull $VN ($VC)"
echo "package com.ev.lull; final class BuildConfig { static final String VERSION = \"$VN\"; }" > $B/gen/com/ev/lull/BuildConfig.java
$AAPT2 compile --dir res -o $B/res.zip
$AAPT2 link -I $AJRES --manifest AndroidManifest.xml -A assets $B/res.zip --java $B/gen --auto-add-overlay -o $B/base.apk
javac -nowarn -source 8 -target 8 -bootclasspath $AJ -d $B/classes $(find src $B/gen -name '*.java') > $B/javac.log 2>&1 || { cat $B/javac.log; exit 1; }
java -jar $TC/bt/common/framework/dx.jar --dex --min-sdk-version=26 --output=$B/classes.dex $B/classes 2>&1 | grep -v JAVA || true
(cd $B && zip -q -j base.apk classes.dex)
LD_LIBRARY_PATH=$TC/bt/linux-x86/lib64 $TC/bt/linux-x86/bin/zipalign -p -f 4 $B/base.apk $B/aligned.apk
APK=dist/Lull-$VN.apk
java -cp $TC/apksig-classes:$TC/sign Sign "$KEYS/lull.p12" "$(cat "$KEYS/pass.txt")" lull $B/aligned.apk $APK 2>&1 | grep -v JAVA || true

# Android only installs an update signed with the same key. Never make a new key to get past this check: restore the first one.
python3 -I tools/apk-cert.py $APK --expect "$(tr -d ' \n' < signing-cert.sha256)" > /dev/null || { rm -f $APK; echo "✗ Not signed with Lull's key" >&2; exit 1; }
java -cp $TC/apksig-classes:$TC/sign Sign verify $APK 2>&1 | grep -v JAVA
ls -l $APK
if [ "${RELEASE:-0}" = 1 ]; then rm -f releases/Lull-*.apk; cp $APK releases/; echo "▸ In releases/. Merge to main to publish v$VN"; fi
