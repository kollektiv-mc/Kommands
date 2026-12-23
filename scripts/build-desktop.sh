#!/usr/bin/env bash
# Builds the packaged desktop app with the Wails v3 CLI's tools, for the
# release and snapshot workflows. Run from the repo root on the target
# platform, with wails3, pnpm and (on Windows) makensis on PATH:
#
#   scripts/build-desktop.sh windows|darwin|linux <version>
#
# <version> reaches the binary through -X main.Version. Its numeric core
# (1.2.3 of v1.2.3-rc.1) becomes the product version in the installer and the
# bundle, which accept only numbers there.
#
# Output in build/bin/: kommands-amd64-installer.exe (windows), kommands.app
# (darwin, universal, unsigned), kommands (linux).
set -euo pipefail

platform="${1:?platform: windows, darwin or linux}"
version="${2:?version}"

core="${version#v}"
core="${core%%[-+]*}"
if [[ ! "$core" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "::error::cannot derive a numeric product version from '$version'."
  exit 1
fi

pnpm build:desktop

# build/config.yml is the source of the product name, identifier and the
# kommands:// protocol. This rewrites build/windows, build/darwin and
# build/linux from it with this build's version; the committed copies carry
# the base version.
wails3 update build-assets -config build/config.yml -dir build \
  -name kommands -binaryname kommands -productversion "$core" -silent

# Windows reads an application manifest's assembly version as four parts;
# v3.1.0's template writes the three-part product version there.
# shortcut: drop once a Wails release writes four parts itself.
manifest=build/windows/wails.exe.manifest
sed -i.bak -E "s/(<assemblyIdentity type=\"win32\" name=\"[^\"]+\" version=\")$core\"/\1$core.0\"/" "$manifest"
rm "$manifest.bak"
grep -q "version=\"$core.0\" processorArchitecture" "$manifest" || {
  echo "::error::could not set a four-part assembly version in $manifest."
  exit 1
}

mkdir -p build/bin

case "$platform" in
  windows)
    wails3 generate icons -input build/appicon.png \
      -windowsfilename build/windows/icon.ico -macfilename build/darwin/icons.icns
    wails3 generate syso -arch amd64 -icon build/windows/icon.ico \
      -manifest build/windows/wails.exe.manifest -info build/windows/info.json \
      -out kommands_windows_amd64.syso
    # Wails v3 needs no cgo on Windows.
    CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -tags production -trimpath \
      -ldflags "-w -s -H windowsgui -X main.Version=$version" -o build/bin/kommands.exe .
    rm -f kommands_windows_amd64.syso
    wails3 generate webview2bootstrapper -dir build/windows/nsis
    # makensis resolves the binary relative to project.nsi's directory.
    (cd build/windows/nsis && makensis -DARG_WAILS_AMD64_BINARY=..\\..\\bin\\kommands.exe project.nsi)
    ;;
  darwin)
    wails3 generate icons -input build/appicon.png \
      -windowsfilename build/windows/icon.ico -macfilename build/darwin/icons.icns
    # 12.0 is Wails v3's floor, and Info.plist's LSMinimumSystemVersion.
    export MACOSX_DEPLOYMENT_TARGET=12.0 CGO_ENABLED=1
    for arch in arm64 amd64; do
      GOARCH="$arch" go build -tags production -trimpath \
        -ldflags "-w -s -X main.Version=$version" -o "build/bin/kommands-$arch" .
    done
    app=build/bin/kommands.app
    rm -rf "$app"
    mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
    lipo -create -output "$app/Contents/MacOS/kommands" build/bin/kommands-arm64 build/bin/kommands-amd64
    cp build/darwin/Info.plist "$app/Contents/"
    cp build/darwin/icons.icns "$app/Contents/Resources/"
    rm build/bin/kommands-arm64 build/bin/kommands-amd64
    ;;
  linux)
    # GTK3 and WebKit2GTK 4.1: v3's default GTK4 backend needs GTK 4.14, and
    # the release container is Ubuntu 22.04 (GTK 4.6), whose glibc 2.35 floor
    # Konnekt shares.
    go build -tags production,gtk3 -trimpath \
      -ldflags "-w -s -X main.Version=$version" -o build/bin/kommands .
    ;;
  *)
    echo "::error::unknown platform '$platform'."
    exit 1
    ;;
esac
