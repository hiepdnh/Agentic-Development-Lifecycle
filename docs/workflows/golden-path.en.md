# Golden path — each role only needs a few commands

> This page is the **team-wide convention** for working with AI. Each role has one golden path (3–4 commands). Following it is enough; the other skills are only for specific situations.
> Full catalog: `docs/workflows/role-guide.md`. Sprint flow: `docs/workflows/sprint-lifecycle.md`.

There are 2 ways to call a skill, with the same result:
- Type the command: `/dev-analyze TASK-123`
- Say it naturally: "analyze issue TASK-123 and propose options" → the AI picks the skill

Only `/dev-autopilot`, `/install`, `/pm-kickoff` **must be typed** (they never auto-trigger).

---

## 6 rules for the whole team

1. **Classify risk before you start** — tiny / normal / high-risk (`docs/risk-classifier.md`). High-risk → ask the Tech Lead first.
2. **Never skip customer-facing gates** — specs, 変更依頼 (change requests), JP deliverables and releases always go through a human reviewer. Internal gates on tiny tasks can move fast.
3. **One folder per task** `docs/tasks/TASK-XXX/` — the AI reads/writes here instead of relying on chat history.
4. **Ask First** (auth, migrations that lose data, breaking APIs, PII, agent permissions…) → stop and ask a senior (`assets/ask-first-gates.md`). The Ask First guard hook pops up a confirmation prompt when the AI is about to edit a sensitive file (migrations, auth, `.env`, CI…) or run a high-impact command — read it carefully before approving.
5. **Fill in Project Commands** (test / lint / build / run locally) in `CLAUDE.md` as soon as the project is set up — every team member's AI runs exactly these commands to check its own work, instead of guessing.
6. **When the AI struggles or repeats the same mistake** → add one line to `docs/improvement-backlog.md` so the Tech Lead can tune the skill set.

---

## Hand-off flow between roles

```
JP customer ──► BE /be-bridge ──► BA /ba-spec → /ba-user-story ──► PM /pm-breakdown
                                                                        │
        ◄── BE /be-bridge (deliverable) ◄── QA /qa-ut → /qa-it ◄── Dev /dev-analyze → /dev-implement → /dev-review → /dev-pr
```

---

## Developer

| # | Command | When | What you get |
|---|---------|------|--------------|
| 1 | `/dev-analyze` | You pick up an issue, before coding | `analysis.md` with 2–3 options — **choose one before coding** |
| 2 | `/dev-implement` | An option has been chosen | Continuous implementation (confirm the plan once) + runs test/lint itself + `verification.md` |
| 3 | `/dev-review` | Code done, test/lint passing | Code + architecture + security review in one pass |
| 4 | `/dev-pr` | Review passed | Standard PR description |

**When needed**: `/dev-debug` (bug with unknown cause) · **tiny** task (text fix, small config, no behaviour change) → patch directly + run lint/test, skip step 1.
**Natural-language examples**: "analyze issue #45" · "start implementing option B" · "review the code before merge" · "create a PR".

## QA

| # | Command | When | What you get |
|---|---------|------|--------------|
| 1 | `/qa-ut` | A spec exists / dev starts coding | UT plan (単体テスト仕様書); the AI runs the tests and pre-fills pass/fail, you confirm + run the manual TCs |
| 2 | `/qa-it` | After UT passes | IT/E2E plan + recorded results |
| 3 | `/qa-bug` | You find a defect | Standard bug report, enough for dev to fix |
| 4 | `/qa-regression` | Before a release | Go/no-go checklist |

**When needed**: `/qa-testplan` (test strategy for a large feature).
**Examples**: "create a unit test plan for TASK-123" · "write a bug report: login fails on Safari".

## BA

| # | Command | When | What you get |
|---|---------|------|--------------|
| 1 | `/ba-spec` | A requirement exists (translated/clarified by BE) | Structured `requirements.md` + clarifying questions |
| 2 | `/ba-user-story` | Spec is finalized | User Stories + Acceptance Criteria |

**When needed**: `/pm-ideate` (the idea is still vague) · `/ba-reverse` (taking over an old codebase from another vendor).

## Bridge Engineer

| # | Command | When | What you get |
|---|---------|------|--------------|
| 1 | `/be-bridge` | You receive a JP requirement **and** before sending a deliverable to the customer | VN spec + JP version + bilingual `deliverable.html` |
| 2 | `/be-changerequest` | The customer changes the spec mid-way | 変更依頼書 + impact analysis + approval trail |
| 3 | `/be-glossary` | A new term appears / translations are inconsistent | Updated JP-VN-EN glossary |

**Examples**: "translate this JP requirement and list the unclear points" · "the customer wants to change the registration screen".

## PM

| # | Command | When | What you get |
|---|---------|------|--------------|
| 1 | `/pm-breakdown` | User Stories exist | Estimated tasks + GitHub Issues |
| 2 | `/pm-status` | Weekly / customer report | Status report (HTML kanban when sent to the customer) |
| 3 | `/pm-release` | Before each release | Bilingual リリースノート (release notes) |

**When needed**: `/pm-maintain` (project in maintenance → 月次保守報告書) · `/pm-handover` (member leaves the team / contract ends) · `/pm-kickoff` (new project).

## Tech Lead

| # | Command | When | What you get |
|---|---------|------|--------------|
| 1 | (approve) | A dev flags a **high-risk** or **Ask First** task | Decision to proceed / change direction |
| 2 | `/dev-review` | Reviewing a dev's PR | Code + architecture + security review |
| 3 | `/arch-adr` | A technical decision needs recording | ADR — answers 「なぜこの設計?」 later on |

**When needed**: `/sec-review` (hotfix needing a quick security check) · `/ops-deploy` · `/ops-incident`.

---

## No need to memorize

The remaining skills (`/sm-*`, `/docs-*`, `/pm-dashboard`, `/pm-ideate`, `/arch-review`, `/dev-autopilot`…) are **optional**. Just ask naturally and the AI will suggest them when they fit. Full catalog in `docs/workflows/role-guide.md`.
