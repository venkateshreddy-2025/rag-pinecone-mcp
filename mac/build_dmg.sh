#!/bin/bash
# Build RAG-Tutorial.dmg for Apple Silicon and Intel Macs (macOS 13 or newer).
#
#   mac/build_dmg.sh
#
# With an Apple "Developer ID Application" certificate, students can open the app
# without a security warning:
#
#   DEVELOPER_ID="Developer ID Application: Name (TEAMID)" NOTARY_PROFILE=name mac/build_dmg.sh
#
# NOTARY_PROFILE is the name you gave to: xcrun notarytool store-credentials
set -euo pipefail
cd "$(dirname "$0")"

OUTPUT="$PWD/RAG-Tutorial.dmg"
WORK="$(mktemp -d)"   # on the Mac's own disk: code signing fails on exFAT drives
trap 'rm -rf "${WORK:?}"' EXIT
APP="$WORK/dmg/RAG Tutorial.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$WORK/icon.iconset"

echo "Compiling..."
for arch in arm64 x86_64; do
    xcrun swiftc -O -parse-as-library -target "$arch-apple-macos13.0" RAGTutorial.swift -o "$WORK/app-$arch"
done
lipo -create "$WORK/app-arm64" "$WORK/app-x86_64" -output "$APP/Contents/MacOS/RAG Tutorial"

xcrun swiftc icon.swift -o "$WORK/icon"
"$WORK/icon" "$WORK/icon.iconset"
iconutil -c icns "$WORK/icon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
cat setup.sh > "$APP/Contents/Resources/setup.sh"

cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key><string>RAG Tutorial</string>
    <key>CFBundleExecutable</key><string>RAG Tutorial</string>
    <key>CFBundleIdentifier</key><string>io.github.venkateshreddy-2025.rag-tutorial</string>
    <key>CFBundleIconFile</key><string>AppIcon</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleShortVersionString</key><string>1.0</string>
    <key>CFBundleVersion</key><string>1</string>
    <key>LSMinimumSystemVersion</key><string>13.0</string>
    <key>LSApplicationCategoryType</key><string>public.app-category.education</string>
    <key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
PLIST

echo "Signing..."
if [ -n "${DEVELOPER_ID:-}" ]; then
    codesign --force --options runtime --timestamp --sign "$DEVELOPER_ID" "$APP"
else
    codesign --force --sign - "$APP"
    cat open-first.txt > "$WORK/dmg/Open me first.txt"
fi
codesign --verify --strict "$APP"

echo "Building the DMG..."
ln -s /Applications "$WORK/dmg/Applications"
hdiutil create -quiet -volname "RAG Tutorial" -srcfolder "$WORK/dmg" -ov -format UDZO "$WORK/out.dmg"
if [ -n "${DEVELOPER_ID:-}" ]; then
    codesign --timestamp --sign "$DEVELOPER_ID" "$WORK/out.dmg"
    if [ -n "${NOTARY_PROFILE:-}" ]; then
        echo "Asking Apple to notarize it (a few minutes)..."
        xcrun notarytool submit "$WORK/out.dmg" --keychain-profile "$NOTARY_PROFILE" --wait
        xcrun stapler staple "$WORK/out.dmg"
    fi
fi
cat "$WORK/out.dmg" > "$OUTPUT"
echo "Done: $OUTPUT"
