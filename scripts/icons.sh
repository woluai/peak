#!/bin/sh
# Every app icon, from the drawings in src-tauri/icons/source. Run it with: npm run icons
set -e
cd "$(dirname "$0")/.."
from=src-tauri/icons/source to=src-tauri/icons made=node_modules/.cache/icons
xcode=src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset
rm -rf "$made"

# Made outside src-tauri: there, Tauri puts the iPhone's in the Xcode project and leaves the ones in icons/ios as they were.
npx tauri icon $from/icons.json -o $made/all
npx tauri icon $from/icon.svg -o $made/plain   # for Android before 8, where the layers above come out cropped
npx tauri icon $from/mac.svg -o $made/mac

cp -R $made/all/ $to/
cp $made/mac/icon.icns $to/
for size in $made/plain/android/mipmap-*dpi; do
  cp "$size/ic_launcher.png" "$size/ic_launcher_round.png" "$to/android/$(basename "$size")/"
done
if [ -d $xcode ]; then cp $to/ios/* $xcode/; fi
