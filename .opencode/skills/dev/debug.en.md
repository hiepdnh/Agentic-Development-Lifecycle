---
name: dev:debug
description: >
  Systematic debugging — find the root cause before fixing. Reproduce → Localize → Reduce → Fix → Guard.
  Triggers when: user says "debug lỗi", "tìm nguyên nhân bug", "tại sao bị lỗi",
  "fix bug", "investigate error", "lỗi không biết tại sao", or types /dev:debug.
---

# /dev:debug
**Role**: Developer  
**Purpose**: Systematic debugging — find the root cause before fixing. Avoid "random fixing until the bug goes away."

---

## Core Principles

**Never** touch code before having a minimal reproduction.  
Fixing the wrong root cause = creating more bugs.

## 5-Step Process

### Step 1 — Reproduce

Use the `question` tool to gather information:

question({
  questions: [{
    question: "Describe the bug: what happened vs what was expected?",
    header: "Describe",
    options: [
      { label: "Will describe", description: "Provide description + steps" },
    ]
  }, {
    question: "Is this bug new or has it always existed?",
    header: "Timing",
    options: [
      { label: "New", description: "After a recent change" },
      { label: "Always existed", description: "Bug has existed for a long time" },
      { label: "Not sure", description: "Cannot determine yet" },
    ]
  }, {
    question: "Is there an error message / stack trace?",
    header: "Error info",
    options: [
      { label: "Yes", description: "Will paste stack trace" },
      { label: "No", description: "No error message available" },
    ]
  }]
})

**Wait for confirmation.**

**Ask First Gate**: If the bug occurs on production with real users → notify the team immediately before debugging. See `assets/ask-first-gates.md`.

### Step 2 — Localize

Spawn a subagent to read related code (read-only):

task(
  description: "Find code related to reported bug",
  prompt: "Find the code that handles [described behavior]. Return file:line and the flow from entry point to the likely failure point. Do not modify anything.",
  subagent_type: "explorer"
)

Present results:

```
## Code areas that may be the source of the bug:

1. [file:line] — [why it is suspect]
2. [file:line] — [why it is suspect]

Hypotheses:
- H1: [Hypothesis 1 about the cause]
- H2: [Hypothesis 2]

I will check H1 first because [reason].
```

Use the `question` tool:

question({
  questions: [{
    question: "Do you have any additional hypotheses based on your context?",
    header: "Hypothesis",
    options: [
      { label: "No", description: "Proceed with current hypotheses" },
      { label: "Yes", description: "Will add hypotheses" },
    ]
  }]
})

**Wait for confirmation.**

### Step 3 — Reduce

Create a minimal reproduction — the smallest code that can trigger the bug.

```
## Minimal reproduction:

[Minimal code snippet or steps]

Does the bug reproduce with this code?
(If not → the problem lies in the interaction with another part, not here)
```

**Do not proceed without a minimal reproduction.**

### Step 4 — Fix

Only after confirming the root cause, use the `question` tool:

question({
  questions: [{
    question: "Root cause identified. Choose fix approach?",
    header: "Fix",
    options: [
      { label: "Targeted fix", description: "Fix exactly at the source, minimal side effects" },
      { label: "Broader fix", description: "Fix the whole pattern, more files involved" },
    ]
  }]
})

**Wait for confirmation.**

**Ask First Gate**: If the fix involves any sensitive changes (`assets/ask-first-gates.md`) → requires senior review before applying.

### Step 5 — Guard

After applying the fix, use the `question` tool:

question({
  questions: [{
    question: "Fix applied. Are additional tests needed to prevent regression?",
    header: "Guard",
    options: [
      { label: "Not needed", description: "Fix is sufficient" },
      { label: "Add tests", description: "Add regression tests" },
    ]
  }]
})

**Wait for confirmation.**

---

## Red Flags (stop if observed)

- Trying to fix multiple things at once without understanding why
- Bug "disappeared" but don't know why
- Fixed but can no longer reproduce the original failing case
- Stack trace points to library code — usually incorrect usage, not a bug in the library
