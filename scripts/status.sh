#!/usr/bin/env bash
set -u
cd "$(dirname "$0")/.."

pass=0
warn=0
fail=0

ok()   { printf "  \033[32mOK\033[0m   %s\n" "$1"; pass=$((pass + 1)); }
note() { printf "  \033[33mWARN\033[0m %s\n" "$1"; warn=$((warn + 1)); }
bad()  { printf "  \033[31mFAIL\033[0m %s\n" "$1"; fail=$((fail + 1)); }

tmp="${TMPDIR:-/tmp}"
lint_log="$tmp/cig-forge-lint.log"
test_log="$tmp/cig-test.log"
typecheck_log="$tmp/cig-typecheck.log"

echo "Change Impact Graph - status"
echo

# Make the check use the Forge-supported Node even when the login shell is on Node 26.
unset npm_config_prefix
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$HOME/.nvm/nvm.sh"
  nvm use 24 >/dev/null 2>&1 || true
fi

node_version="$(node -v 2>/dev/null || true)"
case "$node_version" in
  v22.*|v24.*) ok "Node $node_version" ;;
  "") bad "Node missing" ;;
  *) bad "Node $node_version (Forge needs 22.23.4+ or 24.22.1+)" ;;
esac

if command -v forge >/dev/null 2>&1; then
  ok "Forge CLI $(forge --version 2>/dev/null)"
else
  bad "Forge CLI missing - run: npm install -g @forge/cli@latest"
fi

if [ -f manifest.yml ]; then
  ok "manifest.yml present"
else
  bad "manifest.yml missing"
fi

if grep -qE '^[[:space:]]*id:' manifest.yml 2>/dev/null; then
  ok "app.id present"
  registered=1
else
  note "app.id missing - run: forge register change-impact-graph"
  registered=0
fi

if [ -f static/ui/build/index.html ]; then
  ok "Custom UI build present"
else
  bad "Custom UI build missing - run: npm run build:ui"
fi

if [ -d node_modules ]; then
  ok "Backend dependencies installed"
else
  bad "Backend dependencies missing - run: npm install"
fi

if [ -d static/ui/node_modules ]; then
  ok "UI dependencies installed"
else
  bad "UI dependencies missing - run: npm --prefix static/ui install"
fi

if npm test --silent >"$test_log" 2>&1; then
  ok "Engine tests pass"
else
  bad "Engine tests failed - see $test_log"
fi

if npm run typecheck --silent >"$typecheck_log" 2>&1; then
  ok "Backend TypeScript clean"
else
  bad "Backend TypeScript errors - see $typecheck_log"
fi

if npm run typecheck:ui --silent >>"$typecheck_log" 2>&1; then
  ok "UI TypeScript clean"
else
  bad "UI TypeScript errors - see $typecheck_log"
fi

if command -v forge >/dev/null 2>&1; then
  if forge whoami >/dev/null 2>&1; then
    ok "Forge logged in"
    if [ "$registered" -eq 1 ]; then
      if forge lint >"$lint_log" 2>&1; then
        ok "forge lint clean"
      else
        bad "forge lint failed - see $lint_log"
      fi
    else
      note "forge lint skipped until app.id is present"
    fi
  else
    note "Forge not logged in - run: forge login"
  fi
fi

echo
echo "Result: $pass ok, $warn warnings, $fail failures"
if [ "$fail" -gt 0 ]; then
  exit 1
fi
