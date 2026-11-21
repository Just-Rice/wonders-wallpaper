#!/bin/zsh
# Builds "Wonders Wallpaper.app" and "Wonders Wallpaper.dmg" into ./build
set -euo pipefail
cd "${0:A:h}"
NAME="Wonders Wallpaper"
VERSION="0.4.15"
[[ -n "${WW_VERSION:-}" ]] && VERSION="$WW_VERSION"   # a different version for testing the updater
APP="build/$NAME.app"
rm -rf "$APP" build/dmg "build/$NAME.dmg"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

# One universal binary: native on Apple silicon (arm64) and on Intel Macs (x86_64).
for ARCH in arm64 x86_64; do
  swiftc -O -target $ARCH-apple-macos14 -framework AppKit -framework WebKit -framework ServiceManagement \
    Sources/*.swift -o "build/WondersWallpaper-$ARCH"
done
lipo -create build/WondersWallpaper-arm64 build/WondersWallpaper-x86_64 -output "$APP/Contents/MacOS/WondersWallpaper"
rm -f build/WondersWallpaper-arm64 build/WondersWallpaper-x86_64

cp -R Scenes "$APP/Contents/Resources/Scenes"
[[ -f icon/AppIcon.icns ]] && cp icon/AppIcon.icns "$APP/Contents/Resources/AppIcon.icns"

cat > "$APP/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>$NAME</string>
  <key>CFBundleDisplayName</key><string>$NAME</string>
  <key>CFBundleIdentifier</key><string>local.wonders.wallpaper</string>
  <key>CFBundleExecutable</key><string>WondersWallpaper</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>LSUIElement</key><true/>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
EOF

codesign --force --deep --sign - "$APP"

mkdir -p build/dmg
cp -R "$APP" build/dmg/
ln -s /Applications build/dmg/Applications
hdiutil create -quiet -volname "$NAME" -srcfolder build/dmg -ov -format UDZO "build/$NAME.dmg"
rm -rf build/dmg
echo "Built: $PWD/$APP"
echo "Built: $PWD/build/$NAME.dmg"

# Install over the copy in /Applications and restart it (skip with --no-install).
if [[ "${1:-}" != "--no-install" ]]; then
  osascript -e "quit app \"$NAME\"" >/dev/null 2>&1 || true
  for i in {1..20}; do pgrep -x WondersWallpaper >/dev/null || break; sleep 0.25; done
  pkill -x WondersWallpaper 2>/dev/null || true
  rm -rf "/Applications/$NAME.app"
  ditto "$APP" "/Applications/$NAME.app"
  open "/Applications/$NAME.app"
  echo "Installed and restarted: /Applications/$NAME.app"
fi
