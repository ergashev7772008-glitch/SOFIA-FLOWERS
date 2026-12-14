#!/bin/bash
# Run on a Mac after the owner selects their team under Runner > Signing & Capabilities.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -s)" == Darwin ]] || { echo "macOS va Xcode kerak"; exit 1; }
version=$(xcrun --sdk iphoneos --show-sdk-version)
[[ "${version%%.*}" -ge 26 ]] || { echo "iOS SDK 26 yoki yangirog‘i kerak"; exit 1; }
[[ -f lib/firebase_options.dart ]] || cp tool/firebase_options.example lib/firebase_options.dart
flutter pub get
flutter analyze --no-pub
flutter test --no-pub
flutter build ipa --release --no-pub --build-number="${BUILD_NUMBER:-$(date -u +%Y%m%d%H%M)}"
