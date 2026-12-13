---
name: dev:implement
description: >
  Implement code after the option has been selected from /dev:analyze: confirm the plan once, code continuously,
  run the project's own test/lint automatically, and stop only when blocked or when hitting a sensitive change.
  Triggers when: user says "start implementing", "code the chosen plan", "write code for task",
  "start implementation", "implement feature", or types /dev:implement.
---

# /dev:implement
**Role**: Developer  
**Purpose**: Implement code according to the option selected in `/dev:analyze`. The human approves the plan **once** at the start and reports manual test results **once** at the end; in between, the skill codes on its own, runs the tests itself, and stops only when there is a real reason.

---

## Important: Run /dev:analyze first

This skill requires `docs/tasks/[TASK-ID]/analysis.md` to exist.
If it does not exist → run `/dev:analyze` first. (A **tiny** task does not need this skill — `/dev:analyze` patches it directly.)

---

## How to Spawn Subagents

Use OpenCode's **task tool** to spawn subagents. Each subagent receives minimal required context — do not pass full conversation history.

---

## Execution Guide

### Step 1 — Read input

1. `docs/tasks/[TASK-ID]/analysis.md` — selected option, file list, technical decisions.
2. `docs/tasks/[TASK-ID]/requirements.md` (if present) — Acceptance Criteria.
3. **Project Commands** in the project's `CLAUDE.md`/`AGENTS.md` (section `## Project Commands`: test / lint / build).
   - If this section is missing → ask for the test/lint commands in the Step 2 gate and suggest the user add them to `CLAUDE.md`/`AGENTS.md` so the whole team shares them.
   - **Do not guess a test command** different from the one in `CLAUDE.md`/`AGENTS.md`.

### Step 2 — Gate: Confirm the plan (the only gate before coding)

Present the plan:

```
## I will implement [TASK-ID] using Option [X].

**Files** (in order):
1. `[file 1]` — [create/modify/delete] — [reason]
2. `[file 2]` — [create/modify/delete] — [reason]

**Order**: [why — dependencies]
**Branch**: `feature/[TASK-ID]-[slug]`
**Migration**: [yes/no] · **New ENV**: [list or "none"]
**Automated checks**: test `[test command]` · lint `[lint command]`
```

Then use the `question` tool (1 call, 2 questions):

question({
  questions: [{
    question: "Start implementing [TASK-ID] with the plan above?",
    header: "Plan",
    options: [
      { label: "Start (Recommended)", description: "Code everything in the order above, run test/lint automatically, stop only when blocked" },
      { label: "Adjust plan", description: "Change the order / add or remove files before coding" },
    ]
  }, {
    question: "Implementation mode?",
    header: "Mode",
    options: [
      { label: "Standard", description: "Code first, write/update tests afterwards — default" },
      { label: "TDD", description: "Write failing tests first for business logic, then code until they pass — recommended for complex logic" },
    ]
  }]
})

**Wait for confirm.** Do not modify any file before this confirmation.

### Step 3 — Implement continuously

Code file by file in the approved order, **without stopping between files**. After each file, print 1 progress line:

```
✅ [N/Total] `[path]` — [1-line summary of the change]
```

If **TDD** was chosen: for each business-logic file, write the test first → run the test command (it must fail for the right reason) → code → run again until it passes.

**Stop and ask (`question` tool, 2–3 options) only when:**
- **Blocked** — missing dependency, state not as expected, conflict with existing code.
- **Plan deviation** — need to modify/create a file outside the approved list.
- **Ask First** — hitting a sensitive change listed in `assets/ask-first-gates.md` (auth, data-losing migration, breaking API, PII, agent permissions…).

Do not decide on your own in these 3 cases.

### Step 4 — Self-check (no human needed)

1. Run **lint** and **test** with exactly the commands in Project Commands. Keep the actual output (command + pass/fail counts).
2. If something fails because of the code just written → fix it and re-run (max 2 rounds). Still failing → stop, report the error + 2–3 ways forward (`question` tool).
3. Go through the checklist yourself, recording results with evidence (file:line or "N/A"):
   - No hardcoded values (URLs, credentials, magic numbers)
   - Error cases are handled
   - Input validated at the system boundary (API endpoint / form)
   - No logging of sensitive data (password, token, PII)
   - DB migration is reversible (if any)

### Step 5 — Verification: manual tests + record results

Spawn a subagent to read the diff (READ ONLY, no edits):

task(
  description: "Analyze git diff for verification",
  prompt: "Read the `git diff` of the current branch. Return:\n1. **Impact summary**: affected modules, edge cases\n2. **AC coverage**: map each AC → the file:line that covers it\n3. **Manual test steps**: 0–5 MANUAL test steps only for what automated tests do not cover (action + expected result). If automated tests already cover all ACs, return 0 steps.\nREAD ONLY, do not modify anything.",
  subagent_type: "explorer"
)

Present:

```
## Verification — [TASK-ID]

**Automated tests**: `[command]` → [N pass / M fail] · Lint: [pass/fail]
**Checklist**: [5 items, each ✅ + evidence or N/A]

**AC coverage**:
- ✅ AC-001: [file:line + covering test]
- ⚠️ AC-002: [needs manual verification]

**Manual tests to run** (if any):
| # | Action | Expected Result |
|---|--------|----------------|
| T-01 | [...] | [...] |
```

- **There are manual test steps** → **Wait for human to report results.** (PASS / FAIL / SKIP per step).
- **No manual steps** (automated tests cover all ACs) → no need to wait, continue to Step 6.

### Step 6 — Write verification.md and stop

Create `docs/tasks/[TASK-ID]/verification.md` from `templates/verification.en.md`:
- **Frontmatter**: `taskId`, `verifiedBy`, `signOffStatus` (Pass if both automated and manual tests pass, otherwise Fail)
- **Automated Tests**: paste the **actual output** from Step 4 (command + pass/fail counts + coverage if available)
- **AC table**: test method + result
- **Manual Test Steps**: T-01…T-N with the results reported by the human (or "Not needed — automated tests cover all ACs")
- **Issues Found**: each FAIL + severity
- **Sign-off**: Step 4 checklist; date = today JST

```
## Implementation complete ✓ — [TASK-ID]

`docs/tasks/[TASK-ID]/verification.md` has been saved.

**STOP HERE.** Next steps:
1. `/dev:review` — review code + architecture + security (replaces running /arch:review + /sec:review separately)
2. `/dev:pr` — create the PR (reads verification.md automatically)
```

**Do not automatically run `/dev:review` or `/dev:pr`.**

### Harness Delta Check

Before finishing, ask yourself: was any gate unclear so you had to guess? Is a template missing a field? Is this a recurring issue from a previous task?
If yes → add an entry to `docs/improvement-backlog.md` (no confirmation needed):
```
| IB-XXX | dev:implement / [TASK-ID] | [friction description] | [proposed fix] | open |
```

---

## Rules

- Implement in exactly the order and scope of the approved plan — no refactoring or features beyond the ACs
- Test/lint commands come from Project Commands in `CLAUDE.md`/`AGENTS.md` — do not invent other commands
- A migration that may lose data → always stop and ask before creating it
- Sensitive changes → stop per `assets/ask-first-gates.md`
- Unrelated bug discovered → note it, create a separate issue, do not fix it in this task
