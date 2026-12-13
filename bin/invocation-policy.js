// Host-neutral invocation policy for ADLC skills.
//
// Canonical SKILL*.md stay Agent Skills spec-conformant (claude.ai / Skills API reject unknown
// top-level keys), so a skill that must never auto-trigger declares it in the spec-allowed
// free-form `metadata` map:
//
//   metadata:
//     adlc-invocation: explicit
//
// The installer then injects each host's own switch:
//   Claude Code  → `disable-model-invocation: true` in the installed SKILL.md frontmatter
//   Codex/Copilot → `agents/openai.yaml` with `policy.allow_implicit_invocation: false`

const FM_RE = /^(﻿?---\r?\n)([\s\S]*?)(\r?\n---)/;

function isExplicitOnly(source) {
  const fm = source.match(FM_RE);
  if (!fm) return false;
  const lines = fm[2].split(/\r?\n/);
  const i = lines.findIndex((l) => /^metadata:\s*$/.test(l));
  if (i < 0) return false;
  for (let j = i + 1; j < lines.length && /^\s+\S/.test(lines[j]); j++) {
    if (/^\s+adlc-invocation:\s*["']?explicit["']?\s*$/.test(lines[j])) return true;
  }
  return false;
}

// Claude Code: add `disable-model-invocation: true` (user can still type /skill-name).
function injectClaude(source) {
  if (!isExplicitOnly(source) || /^disable-model-invocation:/m.test(source)) return source;
  return source.replace(FM_RE, (_, open, body, close) => {
    const eol = close.startsWith('\r\n') ? '\r\n' : '\n';
    return `${open}${body}${eol}disable-model-invocation: true${close}`;
  });
}

// Codex / Copilot CLI: per-skill agents/openai.yaml (explicit `$skill` still works).
const OPENAI_YAML = 'policy:\n  allow_implicit_invocation: false\n';

module.exports = { isExplicitOnly, injectClaude, OPENAI_YAML };
