#!/usr/bin/env sh
# Portable release gate. Run bash ./build.sh first. Optional jsdom interaction,
# real-browser, and licensed-Stata checks remain explicit, separate gates and
# are never reported as passed here. See README.md for their commands. The tests
# of theme(capital) need a browser too; they run last, if playwright is there.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
sh "$ROOT/tests/check_stata_source.sh"
sh "$ROOT/tests/check_package.sh"
node "$ROOT/tests/test_statistics.js"
sh "$ROOT/tests/run_parser_tests.sh"
sh "$ROOT/tests/run_engine_smoke.sh"
sh "$ROOT/tests/run_boundary_tests.sh"
sh "$ROOT/tests/run_surveycto_tests.sh"
sh "$ROOT/tests/test_appearance.sh"
sh "$ROOT/tests/test_configurator_themes.sh"
# Needs an older jar to compare with; says SKIP when SURVEYE_OLD_JAR is not set.
sh "$ROOT/tests/test_existing_themes.sh" "${SURVEYE_OLD_JAR:-}"
# Needs the npm package playwright and its Chromium; says SKIP without them.
sh "$ROOT/tests/run_capital_tests.sh"
echo "PASS portable release gate (optional DOM, browser, and licensed-Stata QA are separate)"
