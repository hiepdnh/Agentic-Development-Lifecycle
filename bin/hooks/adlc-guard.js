#!/usr/bin/env node
/**
 * ADLC Ask First guard — Claude Code PreToolUse hook.
 *
 * Skills already tell the model to stop before sensitive changes (assets/ask-first-gates.md), but a
 * prompt is advice, not enforcement. This hook makes the gate deterministic: when a tool call edits a
 * sensitive path or runs a high-impact command, it returns permissionDecision "ask", so Claude Code
 * always asks the human first — in manual lanes, in /dev-autopilot, and inside subagents.
 *
 * Config: .claude/adlc-guard.json (paths = globs relative to the project root, commands = regexes).
 * Disable for one session: ADLC_GUARD=off. On any internal error the hook stays silent (fail-open),
 * so a broken config can never lock the team out of their own repo; `node .claude/hooks/adlc-guard.js --check`
 * validates the config.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  paths: [
    { glob: '**/migrations/**', gate: 'DB migration (Ask First #4)' },
    { glob: '**/migrate/**', gate: 'DB migration (Ask First #4)' },
    { glob: '**/*.sql', gate: 'DB schema / data change (Ask First #4)' },
    { glob: '**/prisma/schema.prisma', gate: 'DB schema change (Ask First #4)' },
    { glob: '**/auth/**', gate: 'Authentication / authorization (Ask First #1)' },
    { glob: '**/security/**', gate: 'Authentication / authorization (Ask First #1)' },
    { glob: '**/.env', gate: 'Secrets / shared config (Ask First #6)' },
    { glob: '**/.env.*', gate: 'Secrets / shared config (Ask First #6)' },
    { glob: '**/secrets/**', gate: 'Secrets / shared config (Ask First #6)' },
    { glob: '.github/workflows/**', gate: 'CI/CD pipeline — shared infrastructure (Ask First #6)' },
    { glob: '**/*.tf', gate: 'Infrastructure as code (Ask First #6)' },
    { glob: '**/terraform/**', gate: 'Infrastructure as code (Ask First #6)' },
    { glob: '**/k8s/**', gate: 'Infrastructure / deployment (Ask First #6)' },
    { glob: '**/helm/**', gate: 'Infrastructure / deployment (Ask First #6)' },
    { glob: '.claude/settings.json', gate: 'Agent permissions / hooks (Ask First #12)' },
    { glob: '.claude/hooks/**', gate: 'Agent permissions / hooks (Ask First #12)' },
    { glob: '.mcp.json', gate: 'MCP servers / agent tools (Ask First #12)' },
  ],
  commands: [
    { regex: 'git\\s+push\\b.*(--force|\\s-f\\b|--force-with-lease)', gate: 'Force push rewrites shared history' },
    { regex: '\\b(DROP|TRUNCATE)\\s+(TABLE|DATABASE|SCHEMA)\\b', gate: 'Destructive SQL (Ask First #4)' },
    { regex: '\\bDELETE\\s+FROM\\s+\\w+\\s*;?\\s*$', gate: 'DELETE without WHERE (Ask First #4)' },
    { regex: '\\b(prisma\\s+migrate\\s+(deploy|reset)|rails\\s+db:(migrate|drop|reset)|alembic\\s+upgrade|flyway\\s+migrate|knex\\s+migrate|sequelize\\s+db:migrate)\\b', gate: 'Running DB migration (Ask First #4)' },
    { regex: '\\bterraform\\s+(apply|destroy)\\b', gate: 'Infrastructure change (Ask First #6)' },
    { regex: '\\bkubectl\\s+(apply|delete|rollout|scale)\\b', gate: 'Cluster change (Ask First #6)' },
    { regex: '\\b(npm|pnpm|yarn)\\s+publish\\b', gate: 'Publishing a package (external effect)' },
    { regex: '\\b(curl|wget)\\b.*\\s(-d|--data|-F|--form|-T|--upload-file)\\b', gate: 'Sending data to an external service (Rule of Two, Ask First #11)' },
  ],
};

const FILE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const SHELL_TOOLS = new Set(['Bash', 'PowerShell']);

function globToRegex(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + re + '$', 'i');
}

function loadConfig(root) {
  const p = path.join(root, '.claude', 'adlc-guard.json');
  if (!fs.existsSync(p)) return DEFAULTS;
  const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
  return { paths: cfg.paths || DEFAULTS.paths, commands: cfg.commands || DEFAULTS.commands };
}

function decide(input, root, cfg) {
  const tool = input.tool_name;
  const ti = input.tool_input || {};
  if (FILE_TOOLS.has(tool)) {
    const abs = ti.file_path || ti.notebook_path;
    if (!abs) return null;
    let rel = path.relative(root, path.resolve(root, abs)).replace(/\\/g, '/');
    if (rel.startsWith('../')) rel = String(abs).replace(/\\/g, '/'); // outside the project: match on the raw path
    const hit = cfg.paths.find((r) => globToRegex(r.glob).test(rel));
    return hit ? `ADLC Ask First — ${hit.gate}: ${rel}` : null;
  }
  if (SHELL_TOOLS.has(tool)) {
    const cmd = String(ti.command || '');
    const hit = cfg.commands.find((r) => new RegExp(r.regex, 'i').test(cmd));
    return hit ? `ADLC Ask First — ${hit.gate}` : null;
  }
  return null;
}

function main() {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  if (process.argv.includes('--check')) {
    const cfg = loadConfig(root);
    cfg.paths.forEach((r) => globToRegex(r.glob));
    cfg.commands.forEach((r) => new RegExp(r.regex, 'i'));
    console.log(`adlc-guard: ${cfg.paths.length} path rules, ${cfg.commands.length} command rules — OK`);
    return;
  }
  if ((process.env.ADLC_GUARD || '').toLowerCase() === 'off') return;
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { raw += d; });
  process.stdin.on('end', () => {
    try {
      const reason = decide(JSON.parse(raw || '{}'), root, loadConfig(root));
      if (!reason) return;
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'ask',
          permissionDecisionReason: `${reason}. Xem assets/ask-first-gates.md — cần người xác nhận trước khi thực hiện.`,
        },
      }));
    } catch (_) { /* fail-open: never block the team because the guard itself broke */ }
  });
}

if (require.main === module) main();
module.exports = { decide, globToRegex, DEFAULTS };
