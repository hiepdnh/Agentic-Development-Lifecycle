'use strict';
/**
 * Merge the ADLC Ask First guard hook into a project's .claude/settings.json without touching
 * anything else the team configured. Idempotent: an existing adlc-guard entry is left as is.
 */
const GUARD_COMMAND = 'node "$CLAUDE_PROJECT_DIR/.claude/hooks/adlc-guard.js"';
const GUARD_MATCHER = 'Edit|Write|MultiEdit|NotebookEdit|Bash|PowerShell';

function mergeGuardHook(existingText) {
  const settings = existingText && existingText.trim() ? JSON.parse(existingText) : {};
  settings.hooks = settings.hooks || {};
  const pre = Array.isArray(settings.hooks.PreToolUse) ? settings.hooks.PreToolUse : [];
  const present = pre.some((e) => (e.hooks || []).some((h) => String(h.command || '').includes('adlc-guard.js')));
  if (!present) pre.push({ matcher: GUARD_MATCHER, hooks: [{ type: 'command', command: GUARD_COMMAND }] });
  settings.hooks.PreToolUse = pre;
  return { text: JSON.stringify(settings, null, 2) + '\n', added: !present };
}

module.exports = { mergeGuardHook, GUARD_COMMAND, GUARD_MATCHER };
