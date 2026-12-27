# Source from ppt/ in Bash. Use only the installed read-only runtime and local work files.
if [[ ! -f PPT_Design_Workflow.txt || ! -f lab.py || "$PWD" != "$(pwd -P)" ]]; then
  echo 'Run this from the physical ppt/ directory.' >&2
  return 2
fi
runtime_root="${CODEX_PRIMARY_RUNTIME_ROOT:-$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies}"
export RUNTIME_NODE="${RUNTIME_NODE:-$runtime_root/node/bin/node}"
export RUNTIME_NODE_MODULES="${RUNTIME_NODE_MODULES:-$runtime_root/node/node_modules}"
export RUNTIME_PYTHON="${RUNTIME_PYTHON:-$runtime_root/python/bin/python3}"
export RUNTIME_BIN_DIR="${RUNTIME_BIN_DIR:-$runtime_root/bin/override}"
export SKILL_DIR="${PRESENTATIONS_SKILL_DIR:-$HOME/.codex/plugins/cache/openai-primary-runtime/presentations/26.1130.10127/skills/presentations}"
if [[ ! -x "$RUNTIME_NODE" || ! -x "$RUNTIME_PYTHON" || ! -d "$RUNTIME_NODE_MODULES/@oai/artifact-tool" ||
      ! -x "$RUNTIME_BIN_DIR/soffice" || ! -f "$SKILL_DIR/container_tools/artifact_tool_utils.mjs" ]]; then
  echo 'Check the bundled runtime paths and PRESENTATIONS_SKILL_DIR.' >&2
  return 2
fi
export PATH="$RUNTIME_BIN_DIR:$PATH" PYTHONDONTWRITEBYTECODE=1
export TMPDIR="$PWD/.work/tmp" XDG_CACHE_HOME="$PWD/.work/cache" XDG_CONFIG_HOME="$PWD/.work/config"
export XDG_DATA_HOME="$PWD/.work/data" XDG_STATE_HOME="$PWD/.work/state"
mkdir -p "$TMPDIR" "$XDG_CACHE_HOME" "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_STATE_HOME"
