#!/bin/bash
# Renders Update Party frame by frame in a headless compositor.
#   tools/look.sh <data.json> <outdir> <times> [theme] [language]
# times: a comma list of seconds (0.5,3,6) or "video" for every frame at 60 fps.
# Frames are grabbed from the scene graph, so they are exactly what the
# shell draws, over the theme's first background.
# Needs: sway (headless) on $WAYLAND_DISPLAY, quickshell, an Omarchy checkout.
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
data=$(realpath "$1"); out=$(realpath -m "$2"); times=$3; theme=${4:-tokyo-night}; lang=${5:-en}
: "${OMARCHY_PATH:?set OMARCHY_PATH to an Omarchy checkout}"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
mkdir -p "$work/config" "$work/home/.local/state/omarchy/current" "$work/cfg/omarchy" "$out"
for item in "$OMARCHY_PATH"/shell/*; do [[ $(basename "$item") == shell.qml ]] || ln -s "$item" "$work/config/$(basename "$item")"; done
ln -s "$here" "$work/config/party"
python3 "$here/tools/theme_shell.py" "$OMARCHY_PATH" "$OMARCHY_PATH/themes/$theme" "$work/home/.local/state/omarchy/current/theme" >/dev/null
echo "$lang" > "$work/cfg/omarchy/language"
bg=$(ls "$OMARCHY_PATH/themes/$theme/backgrounds/"* 2>/dev/null | grep -E "\.(png|jpg|jpeg|webp)$" | head -1 || true); [[ -z $bg ]] && bg="$OMARCHY_PATH/themes/$theme/preview.png"
sed -e "s#@DATA@#$data#; s#@OUT@#$out#; s#@TIMES@#$times#; s#@BG@#${bg}#g" "$here/tools/look.qml" > "$work/config/shell.qml"
PATH="/tmp/qs/bin:$OMARCHY_PATH/bin:$PATH" OMARCHY_PATH="$OMARCHY_PATH" XDG_CONFIG_HOME="$work/cfg" XDG_STATE_HOME="$work/home/.local/state" HOME="$work/home" \
  QT_QPA_PLATFORM=wayland timeout 1800 quickshell -p "$work/config" > "$work/log" 2>&1 || true
grep -E "LOOK_|WARN|ERROR|TypeError|ReferenceError|\.qml:|\.js:" "$work/log" | grep -v -E "fontconfig|hyprctl|Hyprland" | sort -u | head -30
ls "$out" | wc -l
