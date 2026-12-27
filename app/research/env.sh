#!/usr/bin/env bash
# Invoke from app/ so package installs, browser profiles and logs stay here.
set -euo pipefail
[[ "$PWD" == "$(pwd -P)" && "$PWD" == */app && "$PWD/research/env.sh" == "$(realpath "$0")" ]] ||
  { echo "Run bash research/env.sh from app/" >&2; exit 2; }
for dir in .local .local/{home,config,data,runtime,cache,tmp,browsers,npm,qt,android} node_modules; do
  [[ ! -L "$dir" ]] || { echo "Refusing link at $dir" >&2; exit 2; }
done
mkdir -p .local/{home,config,data,runtime,cache,tmp,browsers,npm}
chmod 700 .local/runtime
export HOME="$PWD/.local/home" TMPDIR="$PWD/.local/tmp"
export XDG_CACHE_HOME="$PWD/.local/cache" XDG_CONFIG_HOME="$PWD/.local/config"
export XDG_DATA_HOME="$PWD/.local/data" XDG_RUNTIME_DIR="$PWD/.local/runtime"
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.local/browsers"
export npm_config_cache="$PWD/.local/npm" npm_config_workspaces=false
export npm_config_audit=false npm_config_fund=false npm_config_update_notifier=false
export PYTHONDONTWRITEBYTECODE=1
if [[ ${1:-} == setup ]]; then
  npm --prefix "$PWD" ci --workspaces=false --ignore-scripts
  exec node node_modules/playwright/cli.js install chromium webkit
fi
if [[ ${1:-} == android-setup ]]; then
  exec /usr/bin/python3 -B -m research.android.setup
fi
if [[ ${1:-} == android ]]; then
  shift
  exec /usr/bin/python3 -B -m research.android.run "$@"
fi
if [[ ${1:-} == qt-setup ]]; then
  exec uv pip install --no-config --only-binary :all: --no-python-downloads --python /usr/bin/python3 \
    --link-mode copy --target "$PWD/.local/qt" --require-hashes -r research/qt-linux.txt
fi
if [[ ${1:-} == qt || ${1:-} == qt-window ]]; then
  [[ -d .local/qt/PySide6 ]] || { echo "Run bash research/env.sh qt-setup" >&2; exit 2; }
  export PYTHONPATH="$PWD/.local/qt:$PWD" PYTHONNOUSERSITE=1
  export QT_QUICK_BACKEND=software QT_QUICK_CONTROLS_STYLE=Basic QML_DISABLE_DISK_CACHE=1
  if [[ $1 == qt ]]; then
    export QT_QPA_PLATFORM=offscreen
    export QT_SCALE_FACTOR=1
    # Synthetic runs must never share a settings file or an open display.
    work=$(mktemp -d "$PWD/.local/quick-XXXXXXXX")
    trap 'rm -r -- "$work"' EXIT
    export HOME="$work" XDG_DATA_HOME="$work/data" XDG_CONFIG_HOME="$work/config"
    export XDG_RUNTIME_DIR="$work/runtime" XDG_CACHE_HOME="$work/cache" TMPDIR="$work/tmp"
    mkdir -m 700 "$XDG_DATA_HOME" "$XDG_CONFIG_HOME" "$XDG_RUNTIME_DIR" "$XDG_CACHE_HOME" "$TMPDIR"
    shift
    /usr/bin/python3 -B "$@"
    exit
  fi
  shift
  exec /usr/bin/python3 -B -m research.quick --window "$@"
fi
exec "$@"
