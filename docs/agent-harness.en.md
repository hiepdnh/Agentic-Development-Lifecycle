# Agent Harness Contract

Use this contract only after the user explicitly authorizes autonomous execution via `/dev-autopilot`. It
makes long-running work resumable across sessions and closes only on verified evidence.

## Required artifact

Create `docs/tasks/[TASK-ID]/agent-state.md` before editing code. It records status, iteration budget,
objective and ACs, risk lane, autonomy envelope, baseline commands, iteration evidence, reviewer verdicts,
and open risks — plus three explicit handoff fields so a new agent/human can immediately orient without
re-deriving them from the raw log: **Decisions** (what was decided and why), **Next steps** (the concrete
next action, not "continue implementing"), and **Open questions** (what's unresolved and blocks a clean
resume).

## Initializer

1. Read repository instructions and inspect git/worktree state.
2. Classify risk with `docs/risk-classifier.md`; use `assets/ask-first-gates.md` for sensitive changes.
3. Normalize the objective into verifiable ACs. For normal/high-risk work, create or update
   `analysis.md` (from `/dev-analyze`) before coding if one already exists.
4. Run and record the smallest meaningful baseline. Do not attribute a pre-existing failure to the task
   without a before/after signal.

## Autonomous loop

1. Select the smallest incomplete AC and make one coherent increment.
2. Run narrow deterministic checks first, then broader checks.
3. Record commands, summarized output, and the next hypothesis in `agent-state.md`.
4. Run two read-only evaluators, blind to each other: `agents/autopilot-reviewer.md` and
   `agents/autopilot-adversary.md`. If both return `pass`, run one more devil's-advocate re-check before
   treating it as an earned pass (see `.claude/skills/dev-autopilot/SKILL.en.md` Step 3).
5. Handle the verdict: `pass` (past the anti-sycophancy check if unanimous) continues/finalizes;
   `changes_required` from either evaluator logs findings and iterates within budget; `escalate` from
   either evaluator stops with evidence and the smallest human decision required.

Failure is feedback; never weaken a test or rewrite an AC to manufacture a pass.

## Guardrails

- High-risk and Ask First triggers require confirmation before implementation; approval does not waive
  security or architecture review.
- Escalate after two materially different failed hypotheses on one blocker, an unexplained failing
  baseline, a requirement conflict, or exhaustion of the iteration budget.
- The evaluators are read-only and may not waive their own findings.
- Do not push, merge, release, or change production without separate authority.
- **Rule of Two (R-11)**: autopilot refuses to run autonomously when the task meets all 3 — untrusted input, secrets/PII, external actions. One condition must be removed (e.g. sandbox with `templates/settings.sandbox.json`, read-only token, push/PR disabled) or switch to the manual lane; approval does not unlock it.
- Use `agent-state.md`, `analysis.md`, `verification.md`, and `review-log-R[N].md` as handoff context, not
  chat history.
- The evaluators (`autopilot-reviewer`, `autopilot-adversary`) and all 12 agents are installed as native
  subagents in `.claude/agents/` with `tools: Read, Grep, Glob` — read-only is enforced by the tool
  allowlist, not just the prompt.

### Ask First guard hook

A prompt is advice; the guard hook makes the Ask First gate deterministic. `.claude/hooks/adlc-guard.js` (source: `bin/hooks/adlc-guard.js`) is a Claude Code `PreToolUse` hook: when a tool call edits a sensitive path or runs a high-impact command, it returns `permissionDecision: "ask"`, so a human must always confirm — in manual lanes, in `/dev-autopilot`, and inside subagents. It enforces Ask First #1, #4, #6, #11, #12 (`assets/ask-first-gates.md`).

- **Rules**: `.claude/adlc-guard.json` — team-owned, reviewed via diff. `paths` = globs relative to the project root (`{ "glob": "**/migrations/**", "gate": "..." }`), `commands` = regexes (`{ "regex": "\\bterraform\\s+(apply|destroy)\\b", "gate": "..." }`). No file → the hook's built-in defaults.
- **Validate rules**: `node .claude/hooks/adlc-guard.js --check`.
- **Disable for one session**: `ADLC_GUARD=off`.
- **Fail-open**: on its own internal errors (broken config, etc.) the hook stays silent so it never locks the team out of the repo — run `--check` after editing the rules.
- **Registration**: the installer merges the entry into `.claude/settings.json`. If `settings.json` is not valid JSON the installer skips it — add it manually:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit|NotebookEdit|Bash|PowerShell",
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/adlc-guard.js\"" }
        ]
      }
    ]
  }
}
```

## Threat model (OWASP Agentic Top 10)

| ASI | Risk in ADLC | Existing control |
|---|---|---|
| ASI01 Agent Goal Hijack | Issue/PR/client file contains malicious instructions | Rule of Two (R-11); objective/ACs fixed in `agent-state.md`, not taken from content being read |
| ASI02 Tool Misuse | Autopilot runs commands outside the envelope | "Allowed commands" declared in Step 0; permission deny in settings; Ask First guard hook (`.claude/hooks/adlc-guard.js`) returns `ask` for sensitive paths/commands; sandbox template |
| ASI03 Identity & Privilege Abuse | Agent uses a broad-scope token | Read-only token when there is untrusted input; push/PR requires separate authority |
| ASI04 Supply Chain | Unreviewed skill/MCP/plugin | Ask First #12; `/sec-review` ASI checklist |
| ASI05 Unexpected Code Execution | Shell commands generated from LLM output | `autoAllowBashIfSandboxed: false`; read-only evaluators |
| ASI06 Memory & Context Poisoning | `agent-state.md` / audit gets written with malicious content | State is a file in the repo, reviewed via diff; no auto-loading of shared memory |
| ASI07 Inter-Agent Communication | Evaluator returns a free-form verdict | Schema-based JSON verdict (`agents/autopilot-*.md`); 2 evaluators blind to each other; native subagents in `.claude/agents/` with `tools: Read, Grep, Glob` |
| ASI08 Cascading Failures | Loop amplifies errors | Iteration budget; escalate after 2 failed hypotheses |
| ASI09 Human-Agent Trust | Human blindly approves the handoff | Evidence-based handoff: AC → command output; anti-sycophancy re-check |
| ASI10 Rogue Agents | Agent acts outside scope and cannot be stopped | Append-only `audit.md`; dedicated worktree; no push/merge without authority |

**Sandbox profile**: `templates/settings.sandbox.json` enables the Claude Code sandbox (network allowlist, blocks unsandboxed commands) and denies reading `.env`/secrets, `curl`/`wget`, and `git push`. Merge it into `.claude/settings.local.json` of the worktree running autopilot and adjust `allowedDomains` for the project. The sandbox runs on macOS, Linux, and WSL2 (native Windows requires WSL2). The sandbox reduces risk but is not an absolute security boundary.

## Completion

Complete only when every AC has evidence or an explicit limitation, the evaluator loop returns `pass`, and
`verification.md` plus `review-log-R[N].md` (`verdict: approve` or `approve-with-fixes`) have been written.

## Recovery tier (current state and roadmap)

Using the autonomy-tier × recovery-tier taxonomy (none → retry → resumable → durable):

- **Current recovery tier: `resumable`** — `agent-state.md` is a markdown checkpoint readable across
  sessions, but resuming still depends on an agent/human re-reading and re-interpreting it; nothing
  executes an automatic resume.
- **Not yet `durable`** — no process/daemon recovers automatically after a crash; if a session is
  interrupted mid-iteration, a human must reopen `agent-state.md` and issue the continue instruction by
  hand.
- **Current autonomy tier**: between `checkpoint-gated` (every increment needs the evaluators, possibly a
  human at `escalate`) and `bounded` (runs within a declared iteration budget) — not `headless`, since
  `/dev-autopilot`'s Step 0 always requires confirmation before touching files.
