#!/usr/bin/env bash
# Invoke from app/ so package installs, browser profiles and logs stay here.
set -euo pipefail
[[ "$PWD" == "$(pwd -P)" && "$PWD" == */app && "$PWD/research/env.sh" == "$(realpath "$0")" ]] ||
  { echo "Run bash research/env.sh from app/" >&2; exit 2; }
for dir in .local .local/{home,config,data,runtime,cache,tmp,browsers,npm} node_modules; do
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
exec "$@"
