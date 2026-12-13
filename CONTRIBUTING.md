# Contributing to Agentic Development Lifecycle

Thanks for your interest. This guide covers how to add skills, fix bugs, and submit PRs.

---

## Quick start

```bash
git clone https://github.com/hiepdnh/Agentic-Development-Lifecycle.git
cd Agentic-Development-Lifecycle
npm install
```

No build step — skill files are plain Markdown.

---

## Repository layout

```
.claude/skills/         # Claude Code Agent Skills (one folder per skill)
.opencode/skills/       # OpenCode skills (VN + .en.md EN variants)
agents/                 # Read-only subagent definitions (installed to .claude/agents/)
templates/              # Skeleton templates referenced by skills
bin/install.js          # npm installer
bin/CLAUDE.lite.md      # Drop-in CLAUDE.md used by `--lite` minimal install
bin/claude-md.js        # Strips the ADLC:FRAMEWORK-DEV block from the installed CLAUDE.md
bin/guard-settings.js   # Merges the guard hook into .claude/settings.json
bin/hooks/              # adlc-guard.js — Ask First PreToolUse hook (installed to .claude/hooks/)
scripts/eval/           # lint.js (Tier 1), trigger-eval.js (Tier 2), behavior-eval.js (Tier 3)
tests/skill-triggering/ # Trigger test prompts + test scripts
tests/evals/            # Trigger cases, behavior-eval fixtures, rule docs (README.md)
```

---

## Adding a new skill

Every skill ships in **6 files**:

| File | Platform | Language |
|------|----------|----------|
| `.claude/skills/<role-command>/SKILL.md` | Claude Code | Vietnamese |
| `.claude/skills/<role-command>/SKILL.en.md` | Claude Code | English |
| `.claude/skills/<role-command>/SKILL.ja.md` | Claude Code | Japanese |
| `.opencode/skills/<role>/<name>.md` | OpenCode | Vietnamese |
| `.opencode/skills/<role>/<name>.en.md` | OpenCode | English |
| `.opencode/skills/<role>/<name>.ja.md` | OpenCode | Japanese |

### Claude Code skill anatomy

```markdown
---
name: role-command
description: >
  One-line description. Used for auto-triggering.
  Trigger khi: user nói "...", hoặc gõ /role-command.
---

# Skill: /role-command
**Role**: Developer
**Mục đích**: What this skill does.

## Step 1 — ...

**Chờ confirm.**
```

### OpenCode skill differences

- Header: `# /role:command` (no "Skill:" prefix)
- Spawn agents: `task(subagent_type: "explorer"|"oracle")` not `Agent(model:)`
- Gate tool: `question` not `AskUserQuestion`
- EN variant: `Triggers when:` not `Trigger khi:`

### Rules

- Every skill must have **at least 1 human gate** (`**Chờ confirm.**` / `**Wait for confirm.**`)
- `name` in frontmatter must equal the folder name (`role-command`) for Claude Code; OpenCode uses `role:command`
- `description` drives auto-trigger — include natural-language phrases users would type
- Multi-choice gates use the `AskUserQuestion` tool, never a markdown option table (lint L025)
- Spawn ADLC agents with `Agent({ subagent_type: "<agent-name>", ... })` so the installed read-only subagent is used

---

## Adding or changing an agent (`agents/`)

Each `agents/<name>.md` needs frontmatter (lint L026):

```markdown
---
name: <name>            # must equal the filename
model: haiku | sonnet
description: >
  ADLC subagent. Read-only. What it returns.
tools: Read, Grep, Glob # allowlist — only these three are allowed
---
```

The `tools:` allowlist is what keeps the agent read-only once installed to `.claude/agents/`; the calling skill writes files after a human gate.

---

## Adding test prompts

For each new skill, add prompt files to `tests/skill-triggering/prompts/`:

```
tests/skill-triggering/prompts/<role>-<name>.txt       # VN Claude Code
tests/skill-triggering/prompts/<role>-<name>.en.txt    # EN Claude Code
tests/skill-triggering/opencode-prompts/<role>-<name>.txt     # VN OpenCode
tests/skill-triggering/opencode-prompts-en/<role>-<name>.txt  # EN OpenCode
```

Filename convention (Claude Code): the basename maps directly to the skill folder name → `ba-spec.txt` tests `/ba-spec`. (OpenCode prompts still map the first hyphen to a colon → `ba:spec`.)

Run tests:

```bash
# Claude Code
bash tests/skill-triggering/run-all.sh
bash tests/skill-triggering/run-all.sh --filter ba-*

# OpenCode (validates prompt→file mapping)
pwsh tests/skill-triggering/opencode-run-all.ps1
```

Requires: `claude` CLI authenticated + `jq` installed.

---

## Validation and evals

```bash
npm test                            # validate + Tier 1 lint incl. installer matrix (same as CI)
npm run eval:lint                   # Tier 1 static lint only (rules L001–L027, see tests/evals/README.md)
npm run eval:trigger -- --dry-run   # Tier 2 trigger eval — live model, costs tokens
npm run eval:behavior -- --dry-run  # Tier 3 behavior eval — live model (~$3/run), fixture tests/evals/fixtures/todo-app
```

`npm test` must pass with 0 errors. When changing a skill `description`, run Tier 2 before/after with `--compare`; when changing a core skill's flow or gates (`dev-analyze`, `dev-implement`, …), do the same with Tier 3.

---

## Updating the installer

When adding skills, update `bin/install.js` if new directories need to be copied. The installer uses `copyDir()` — add a new step following the existing pattern.

Test the installer from a separate directory:

```bash
mkdir /tmp/test-install && cd /tmp/test-install
npx agentic-development-lifecycle --yes
```

---

## Submitting a PR

1. Fork → create branch `feat/<name>` or `fix/<name>`
2. Make changes — 6 files per new skill (VN + EN + JA × Claude Code + OpenCode)
3. Add test prompts
4. Run `npm test` (0 errors) and verify the installer still works
5. Open PR against `main`

PR description should list:
- Which skills added/modified
- Whether EN variants are included
- Whether OpenCode variants are included
- Test prompt files added

---

## Commit style

```
feat(skill): add /role:command — short description
fix(skill): fix VN phrases in role:command.en.md
docs: update README install commands
chore: bump version to x.x.x
```

---

## Publishing (maintainers only)

```bash
# Bump version in package.json, then:
npm publish --access public "--//registry.npmjs.org/:_authToken=$NPM_TOKEN"

# Create GitHub release
gh release create vX.X.X --title "vX.X.X — description" --notes "..."
```

---

## Questions

Open an [issue](https://github.com/hiepdnh/Agentic-Development-Lifecycle/issues) or start a [discussion](https://github.com/hiepdnh/Agentic-Development-Lifecycle/discussions).
