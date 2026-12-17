# One place for the commands of this repository. CI runs `make test`.
P := plugins/wolfpack
S := $(P)/skills/docs-system/scripts
VERSION := $(shell python3 -c "import json; print(json.load(open('$(P)/.claude-plugin/plugin.json'))['version'])")

.PHONY: test check package

# The Python checks and tests: what CI runs.
test:
	python3 $(S)/check_docs.py --selftest
	python3 $(S)/check_git.py --selftest
	python3 $(S)/run_quiet.py --selftest
	python3 $(P)/hooks/test_hook.py
	python3 -m py_compile $(P)/hooks/wolfpack_hook.py bench/run.py \
		$(P)/skills/accessibility-conformance/scripts/build_wcag.py $(P)/skills/security-verification/scripts/build_asvs.py
	python3 -c "import json; [json.load(open(f)) for f in ('.claude-plugin/marketplace.json', '$(P)/.claude-plugin/plugin.json', '$(P)/hooks/hooks.json')]"
	python3 -c "t=open('$(P)/skills/project-lead/SKILL.md').read().split('---\n',2)[2].strip(); assert len(t) <= 7000, len(t)"

# Everything before a release: `test`, and the two checks that need the claude CLI (not in CI).
check: test
	claude plugin validate .
	claude plugin validate ./$(P)
	claude plugin test $(P)

# The package to upload at claude.ai/customize/plugins: dist/wolfpack-<version>.zip
package:
	mkdir -p dist
	rm -f dist/wolfpack-$(VERSION).zip
	cd $(P) && zip -q -r $(CURDIR)/dist/wolfpack-$(VERSION).zip . -x '*/__pycache__/*' '.claude-plugin/types/*'
	@echo dist/wolfpack-$(VERSION).zip
