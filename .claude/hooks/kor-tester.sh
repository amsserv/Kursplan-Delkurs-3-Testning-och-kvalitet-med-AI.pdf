#!/usr/bin/env bash
# PostToolUse (Edit/Write i koden) och Stop: kör enhetstesterna som en grind.
# Röda tester -> exit 2, så agenten ser det direkt och inte går vidare på rött.
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 1
if npm run test:enhet --silent >/tmp/kor-tester.log 2>&1; then
  exit 0
fi
echo "Enhetstesterna är RÖDA – se /tmp/kor-tester.log. Åtgärda innan du går vidare." >&2
exit 2
