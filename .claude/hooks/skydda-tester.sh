#!/usr/bin/env bash
# PreToolUse-hook: hindrar agenten från att ÄNDRA tester.
# Agenten får föreslå ändringar i tester, men aldrig själv skriva i dem.
# Blockerar Edit/Write/MultiEdit mot filer under tests/. Exit 2 = blockera.
set -uo pipefail
input="$(cat)"
path="$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.path // empty' 2>/dev/null)"
case "$path" in
  */tests/*|tests/*)
    echo "BLOCKERAT av skydda-tester: agenten får inte ändra tester. Föreslå ändringen i stället, så gör en människa den." >&2
    exit 2
    ;;
esac
exit 0
