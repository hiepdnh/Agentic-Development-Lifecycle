# Changelog

All notable changes to this project will be documented in this file.

Format: [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)  
Versioning: [Semantic Versioning](https://semver.org/spec/v2.0.0.html)

---

## [Unreleased]

### Added

- **Ask First guard hook** (`bin/hooks/adlc-guard.js` → `.claude/hooks/`). A Claude Code `PreToolUse` hook returns `permissionDecision: "ask"` when a tool call edits a sensitive path (migrations, auth, `.env`, CI workflows, IaC, agent config) or runs a high-impact command (force push, DB migrate, destructive SQL, `terraform apply`, `kubectl apply`, publish, data upload via curl/wget). Ask First gates #1, #4, #6, #11 and #12 are now enforced, not just requested, including inside `/dev-autopilot` and subagents. Rules are in `.claude/adlc-guard.json` (team-owned, never overwritten). The installer merges the hook into an existing `.claude/settings.json`. `ADLC_GUARD=off` disables it; the hook fails open on its own errors.
- **Native subagents with tool allowlists.** All 12 `agents/*.md` gain `name`, `description` and `tools: Read, Grep, Glob` (`task-reader`: `Read`). Claude Code installs also place them in `.claude/agents/`. Skills spawn them with `subagent_type`, so "read-only" is enforced by the tool allowlist instead of the prompt.
- **Lint L026** (agent frontmatter and read-only allowlist) and **L027** (`--install`: subagents present, guard registered and valid, framework-dev section stripped).
- **Behavior eval (Tier 3)** — `npm run eval:behavior` (`scripts/eval/behavior-eval.js`) installs the framework into a copy of the `tests/evals/fixtures/todo-app` fixture, runs core skills end-to-end with a simulated user, and scores stops, `AskUserQuestion` use, gate violations, whether the project's tests were run, and artifact content. `--framework <dir>` measures an older checkout for before/after comparison.
- **Project Commands** section in `CLAUDE.md` and `bin/CLAUDE.lite.md` (test / lint / build / run). `/dev-implement`, `/dev-review`, `/dev-debug`, `/qa-ut`, `/qa-it` run exactly these commands instead of guessing.
- **Lint L025** (warn) — a Claude skill gate rendered as a markdown option table instead of `AskUserQuestion`.
- **Golden path** (`docs/workflows/golden-path.md`) — 3–4 commands per role, team rules, handoff flow.
- **Eval system** (`tests/evals/README.md`):
  - **Tier 1 static lint** (`scripts/eval/lint.js`, `npm run eval:lint[:install]`) runs in CI and catches stub translations, stale pointers, dead file refs, missing human gates, VN/EN/JA drift, trigger-prompt coverage and trigger-phrase collisions.
  - With `--install`, it also runs the real installer across platform × `--lang` and checks the files users actually receive.
  - **Tier 2 trigger eval** (`scripts/eval/trigger-eval.js`, `npm run eval:trigger`) runs on the live model with positive, negative and confusable cases. It reports pass@k / pass^k, per-skill recall/precision and a confusion list, writes an HTML report, and supports `--compare` for regression gating. It can also be run manually from CI (`trigger-eval.yml`).
- `tests/evals/trigger-cases.jsonl`: 40 negative and confusable cases (e.g. qa-ut vs qa-it vs qa-testplan, dev-review vs sec-review vs arch-review).
- Trigger prompts for `dev-autopilot`, `qa-ut` and `qa-it` (vi/en/ja).
- **Explicit-only invocation** for `/dev-autopilot`, `/install`, `/pm-kickoff`. Canonical skills declare `metadata: { adlc-invocation: explicit }`, which keeps them spec-conformant. The installer injects `disable-model-invocation: true` (Claude Code), or writes `agents/openai.yaml` with `policy.allow_implicit_invocation: false` (Codex / Copilot CLI). These skills no longer auto-trigger; users type the command (`bin/invocation-policy.js`).
- **Agentic security baseline** (OWASP Top 10 for Agentic Applications 2026):
  - **R-11 Agents Rule of Two** in `docs/risk-classifier*.md`: untrusted input + secrets/PII + external effect is a Hard Trigger.
  - Ask First #11–#12: Rule of Two, and new MCP/plugin/hook/agent tool permissions.
  - ASI01–ASI10 checklist in `/sec-review`.
  - ASI threat model in `docs/agent-harness*.md`.
  - `/dev-autopilot` refuses to run while R-11 holds.
  - New `templates/settings.sandbox.json` (Claude Code sandbox profile with a network allowlist and secret/egress denies).
- Lint rule **L024** (`--install`): explicit-only skills must receive the host switch. Codex/Copilot installs are now also checked by `validate-codex-skills.js`.
- **`--lite` install flag** — `npx agentic-development-lifecycle --yes --lite` installs the 8-skill Developer Lite subset (`/dev-analyze` `/dev-implement` `/dev-review` `/dev-pr` `/dev-debug` `/sec-review` `/arch-adr` `/docs-update`) plus 4 supporting agents, using a slim `bin/CLAUDE.lite.md`. Combines with `--lang ja|en|vi`. Claude Code only — rejects combinations with `--opencode/--cursor/--antigravity`.

### Removed

- **`packages/developer-lite/`** — the standalone sub-package and its broken `npx github:hiepdnh/Agentic-Development-Lifecycle/packages/developer-lite --yes` install path (npm doesn't support subdirectories of GitHub repos via npx, so the command silently no-op'd). Use `--lite` on the main installer instead.

### Changed

- **Installed `CLAUDE.md` is ~250 lines shorter.** The "Developing This Framework" part is wrapped in `ADLC:FRAMEWORK-DEV` markers and removed by the installer (`bin/claude-md.js`), so team sessions no longer load framework-maintainer instructions.
- **`/dev-implement` has fewer stops.** One plan gate (plan + Standard/TDD mode in a single `AskUserQuestion`), then continuous implementation with a one-line progress note per file. It stops mid-way only when blocked, off-plan, or on an Ask First change. It runs lint/test itself and pastes real output into `verification.md`. Manual test steps are asked only for what automated tests do not cover. The next step now points to `/dev-review` (previously `/sec-review`).
- **`/dev-analyze` merges its gates.** "Confirm understanding" and "confirm code map" become one gate; unknowns stop the flow only when marked blocking. Option choice uses `AskUserQuestion`. Tiny lane is defined as "no behaviour change": a new function with error handling is no longer patched directly.
- **`AskUserQuestion` replaces markdown option tables** in `/be-bridge`, `/dev-debug`, `/docs-update`, `/qa-regression`.
- **`/qa-ut`** — when a test command is configured, the AI runs it and pre-fills pass/fail; the human still confirms and runs manual cases.
- **Lint is stricter.** L007 now rejects top-level frontmatter keys outside the Agent Skills spec (claude.ai and the Skills API reject them). L011 (>500 lines) is now an error.
- **CI** validates on Node 18, 20 and 22. `engines.node` is raised to `>=18`. The package description and keywords now mention Codex CLI and Copilot CLI.
- **CLAUDE.md drift fixed:**
  - OpenCode file count.
  - `/qa-ut` and `/qa-it` added to the command table.
  - `api-designer` and `screen-designer` added to the agents table.
  - The permissions section now matches `settings.json`: `git push` is not denied.
  - Format-matrix count corrected.

### Fixed

- **Japanese skills were empty stubs.** In both `.claude/skills` and `.opencode/skills`, 29/35 JA skills were about 43-line placeholders that pointed at files that no longer exist (`spec.en.md`), so users of `--lang ja`, Cursor, Codex and Antigravity got skills with no workflow. All 58 files now hold a full translation with the same steps and gates as EN/VN.
- **Installed skills referenced missing files.** The installer never copied `assets/ask-first-gates*.md` or `docs/agent-harness*.md` (the `/dev-autopilot` contract). On single-language installs it renamed `x.en.md` / `x.ja.md` → `x.md` without updating the references to them, and `--lang vi` dropped the JP deliverable templates that the `/be-*` skills need.
  - The fix is a new `bin/resolve-refs.js` step at the end of every install, plus explicit `assets/` and `agent-harness` copies.
  - Verified with `lint --install`: 0 dead refs across 8 platform × lang combinations, down from 524.
- **`pm-dashboard` EN** was missing the Step 0 scope gate that VN/JA have.
- Canonical gate markers (`**Chờ confirm.**` / `**Wait for confirmation.**` / `**確認待ち。**`) were added to every gate in VN/EN skills that only had implicit gates.
- **`bin/install.js --update` no longer destroys user customizations.** Confirmed by direct reproduction: an existing `CLAUDE.md`/`AGENTS.md`/`.cursorrules` (Claude Code/OpenCode/Antigravity/Cursor targets) was being **completely replaced** by the framework's own template on every `--update` run — any project-specific edits were silently lost. This contradicted the installer's own documented policy ("Do not overwrite existing files — Skip and inform the user to merge manually"). `--update` now treats an existing config file the same safe way a fresh install already does — skip + warn (with a message explaining *why*, pointing at the framework's version to diff manually) — instead of overwriting. Codex CLI was never affected (it already merges into a marked section).
- **`templates/*` no longer overwritten on `--update`.** Templates are documented as user-customizable skeletons; a hand-edited template now survives `--update` (new templates not yet present still get added).
- **`docs/validation-matrix.md` no longer overwritten on `--update`.** It's a living document populated by agents/users during real use (see `docs/improvement-backlog.md` IB-002) — it was miscategorized alongside static reference docs (`risk-classifier.md`, which correctly keeps always-overwriting) and is now protected the same way as `docs/improvement-backlog.md`.
- **Installer now shows an estimated file count before the confirm prompt** — a totally default install (no `--lang` flag) drops all 3 languages onto disk (~181 files for Claude Code) with no prior warning; the confirm message and a `log.info` line now show `~N files` for the actual platform/lang/`--lite` combination.
- Reference path in the "already exists — merge manually" warning for OpenCode/Antigravity now correctly points at `AGENTS.md` instead of always citing `CLAUDE.md`.

---

## [1.3.0] — 2026-05-15

### Added

- **Japanese language support** — 32 skills × JP variants across Claude Code + OpenCode (`.ja.md` files). Includes JP business terminology (変更依頼, 引き継ぎ, 月次保守報告書, リリースノート), formal 敬語 language, and client-facing fields (`顧客名`, `プロジェクト名`, `対象システム`).
- **Cursor platform** — `--cursor` install flag generates `.cursor/rules/<role>/<name>.mdc` + `.cursorrules`. Transformer rewrites frontmatter, strips `# Skill:` prefix, relabels `Agent(...)` as `Sub-task Agent(...)`.
- **Antigravity platform** — `--antigravity` install flag generates `.antigravity/skills/` + `AGENTS.md` (aliases OpenCode `task()`/`question()` syntax).
- **`--lang` filter** — `--lang ja|en|vi|all` installs single-language variant **without language suffix** (`spec.ja.md` → installed as `spec.md`). Sibling-aware fallback includes untranslated files automatically.
- **17 template types upgraded to industry standards** — all templates now have VN/EN/JP variants (55 files total):
  - `test-plan` — IEEE 829 with TC matrix, exit criteria, risk section
  - `bug-report` — Severity/Priority/Steps to Reproduce
  - `user-story` — Connextra format + INVEST checklist
  - `analysis` — implementation options + trade-offs
  - `verification` — IEEE 829 sign-off
  - `adr` — MADR (Markdown Architectural Decision Records)
  - `change-request` — 変更依頼書 with impact analysis + approval trail
  - `release-notes` — Keep a Changelog format
  - `handover` — 引き継ぎ書 with codebase map + contact matrix
  - `monthly-maintenance-report` — 月次保守報告書
  - `incident-report` — Google SRE / PagerDuty blameless postmortem
  - `baseline-screen` — IPA 基本設計書 conventions
  - `baseline-api` — IPA API定義書 conventions
  - `github-issue`, `pr-description`, `task-doc-requirements`, `audit` — EN/JP variants added
- **CI pipelines** — installer smoke matrix (4 platforms × ubuntu/windows) + skill file validator on every PR
- **`npm run validate`** — `node scripts/validate-skills.js` checks VN/EN/JP variant completeness + frontmatter `name:`/`description:` per skill
- **JP foundation docs** — `docs/risk-classifier.ja.md`, `assets/ask-first-gates.ja.md`, `templates/jp-vn-en-glossary.md` (70+ terms), `docs/workflows/role-guide.ja.md`, `docs/workflows/sprint-lifecycle.ja.md`

### Fixed

- Installer `docRootFiles` loop: applied sibling-aware `langFilter` + `getLangDestName` (previously VN base files could be installed alongside lang variant with suffix)
- OpenCode `ba:reverse.en.md` / `ba:reverse.ja.md`: template reference pointed to VN `audit.md` instead of lang-specific variant
- OpenCode `be:changerequest.ja.md`: Step 4a referenced VN `change-request.md` instead of `change-request.ja.md`
- `ops:incident` (Claude Code + OpenCode, VN + EN): RCA output path changed from `docs/decisions/` to `docs/reports/`

### Changed

- Removed VTI company branding for open-source release
- `templates/release-notes.ja.md`: added `顧客名` + `プロジェクト名` fields to frontmatter

---

## [1.1.3] — 2026-05-01

- Initial public release with VN + EN skill variants
- 32 skills for Claude Code + OpenCode
- `--opencode` install flag
- Interactive installer with `@clack/prompts`

---

[1.3.0]: https://github.com/hiepdnh/Agentic-Development-Lifecycle/compare/v1.1.3...v1.3.0
[1.1.3]: https://github.com/hiepdnh/Agentic-Development-Lifecycle/releases/tag/v1.1.3
