#!/bin/bash
set -eu
cd "$(dirname "$0")"
app="build/Release/日子里.app"
contents="$app/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"
cp Info.plist "$contents/"
cp ../calendar/{index.html,calendar.css,calendar.js,photos.js} "$contents/Resources/"
# Adapt storage messages only in the bundled copy.
sed -i '' -e 's/当前浏览器/这台 Mac/g' -e 's/浏览器存储空间/本地存储空间/g' \
    -e 's/刷新后/退出后/g' "$contents/Resources/"{index.html,calendar.js,photos.js}

for arch in arm64 x86_64; do
    xcrun swiftc -swift-version 6 -O -target "$arch-apple-macosx13.0" main.swift -o "build/MoodCalendar-$arch"
done
xcrun lipo -create build/MoodCalendar-{arm64,x86_64} -output "$contents/MacOS/MoodCalendar"
codesign --force --sign - "$app"
codesign --verify --strict --all-architectures "$app"
ditto -c -k --keepParent "$app" build/MoodCalendar.zip
