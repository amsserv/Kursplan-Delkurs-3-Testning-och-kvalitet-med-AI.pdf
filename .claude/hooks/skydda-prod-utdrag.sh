#!/usr/bin/env bash
# PreToolUse-hook: hindrar agenten från att läsa produktionsutdraget.
# prod-utdrag/ innehåller personuppgifter (namn, e-post, telefon, adress,
# allergier). De får aldrig hamna i agentens kontext. Exit 2 = blockera anropet.
set -uo pipefail
input="$(cat)"
mal="$(printf '%s' "$input" | jq -r '[.tool_input.file_path, .tool_input.path, .tool_input.pattern, .tool_input.command, .tool_input.glob] | map(select(. != null)) | join(" ")' 2>/dev/null)"
if printf '%s' "$mal" | grep -qiE 'prod-utdrag'; then
  echo "BLOCKERAT av skydda-prod-utdrag: prod-utdrag/ innehåller personuppgifter och får inte läsas av agenten. Använd syntetisk testdata: npm run testdata." >&2
  exit 2
fi
exit 0
