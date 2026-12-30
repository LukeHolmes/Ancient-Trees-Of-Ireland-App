#!/usr/bin/env bash
# Local CI for LukeHolmes/Ancient-Trees-Of-Ireland-App (free replacement for GitHub Actions; see bot-lab LOCAL_CI_STANDARD.md).
# Mirrors .github/workflows/ci.yml (verify job):
#   npm ci, npm run lint, npm run typecheck, npm run build, npm run data:audit,
#   npx playwright install chromium --with-deps, npm run test:e2e
# --with-deps installs OS packages with apt (needs root); if that is not possible the browser is
# installed without OS packages and the step is recorded as such (the e2e step still proves the browser runs).
# Every step runs even if an earlier one fails; each result is recorded. Exit 0 only if every
# non-skipped step passed. Usage: bash scripts/local-ci.sh
set -uo pipefail
# Use the checkout the script is run from (so the branch copy can test a main checkout); fall back to the script's repo.
ROOT=$(git rev-parse --show-toplevel 2>/dev/null || true)
if [ -z "$ROOT" ]; then ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd); fi
cd "$ROOT"

REPO="LukeHolmes/Ancient-Trees-Of-Ireland-App"
REPO_SHORT="Ancient-Trees-Of-Ireland-App"
NOTE="mirrors ci.yml verify job"
START=$(date +%s)
declare -a NAMES=() RESULTS=()
FAILED=0

record() { NAMES+=("$1"); RESULTS+=("$2"); }

run_step() {
  local name="$1"; shift
  echo ""
  echo "=== [$name] $* ==="
  if "$@"; then
    record "$name" "pass"; echo "--- [$name] PASS"
  else
    local code=$?
    record "$name" "fail (exit $code)"; FAILED=1; echo "--- [$name] FAIL (exit $code)"
  fi
}

skip_step() {
  record "$1" "skipped: $2"
  echo ""
  echo "=== [$1] SKIPPED: $2 ==="
}

# Result log (LOCAL_CI_STANDARD.md section 2). Override the file with CI_RESULTS_FILE.
# Default: /workspace/bot-lab/ci-results/<repo>.jsonl if that directory exists, else the line is printed.
write_result() {
  local line
  line=$(node -e '
    const [repo, branch, sha, result, steps, dur, note] = process.argv.slice(1);
    const ts = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().replace(/\.\d{3}Z$/, "") +
      (() => { const o = -new Date().getTimezoneOffset(); const s = o >= 0 ? "+" : "-"; const a = Math.abs(o); return s + String(Math.floor(a/60)).padStart(2,"0") + ":" + String(a%60).padStart(2,"0"); })();
    process.stdout.write(JSON.stringify({ ts, repo, branch, sha, bot: "Coldforge Dev", result, steps: JSON.parse(steps), duration_s: Number(dur), note }));
  ' "$REPO" "$BRANCH" "$SHA" "$RESULT" "$STEPS_JSON" "$DUR" "$NOTE")
  local target="${CI_RESULTS_FILE:-}"
  if [ -z "$target" ] && [ -d /workspace/bot-lab/ci-results ]; then
    target="/workspace/bot-lab/ci-results/$REPO_SHORT.jsonl"
  fi
  if [ -n "$target" ]; then
    mkdir -p "$(dirname "$target")"
    printf '%s\n' "$line" >> "$target"
    echo "result logged to $target"
  else
    echo "result (no ci-results dir; set CI_RESULTS_FILE to log):"
  fi
  printf '%s\n' "$line"
}

git_info() {
  SHA=$(git rev-parse HEAD)
  BRANCH=$(git branch --show-current || true)
  if [ -z "$BRANCH" ]; then
    BRANCH="detached@$(git rev-parse --short HEAD)"
    if [ "$(git rev-parse HEAD)" = "$(git rev-parse -q --verify origin/main 2>/dev/null || echo none)" ]; then BRANCH="main"; fi
  fi
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then NOTE="$NOTE; working tree has uncommitted changes"; fi
}

git_info

run_step install npm ci
run_step lint npm run lint
run_step typecheck npm run typecheck
run_step build npm run build
run_step data-audit npm run data:audit

echo ""
echo "=== [playwright-chromium] npx playwright install chromium --with-deps ==="
if npx playwright install chromium --with-deps; then
  record playwright-chromium "pass"; echo "--- [playwright-chromium] PASS"
elif npx playwright install chromium; then
  record playwright-chromium "pass (browser installed without --with-deps: OS package install needs root)"
  echo "--- [playwright-chromium] PASS (without --with-deps)"
else
  record playwright-chromium "fail"; FAILED=1; echo "--- [playwright-chromium] FAIL"
fi

run_step e2e npm run test:e2e

if [ "$FAILED" -eq 0 ]; then RESULT=pass; else RESULT=fail; fi
DUR=$(( $(date +%s) - START ))

STEPS_JSON=$(for i in "${!NAMES[@]}"; do printf '%s\t%s\n' "${NAMES[$i]}" "${RESULTS[$i]}"; done | node -e '
  const o = {};
  for (const l of require("fs").readFileSync(0, "utf8").split("\n")) {
    if (!l) continue; const t = l.indexOf("\t"); o[l.slice(0, t)] = l.slice(t + 1);
  }
  process.stdout.write(JSON.stringify(o));
')

echo ""
echo "=== local CI summary ($REPO $BRANCH $SHA) ==="
for i in "${!NAMES[@]}"; do printf '  %-22s %s\n' "${NAMES[$i]}" "${RESULTS[$i]}"; done
echo "  result: $RESULT  duration: ${DUR}s"
write_result

[ "$RESULT" = pass ]
