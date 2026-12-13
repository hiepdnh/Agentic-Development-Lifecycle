#!/usr/bin/env node
/**
 * ADLC Tier 3 — behavior eval (live model, costs tokens).
 *
 * Runs core golden-path skills end-to-end on a real fixture project and simulates the user:
 * whenever the skill stops for a human, the harness resumes the session with a generic
 * "agree, continue" reply. Deterministic checks then score how the skill behaved.
 *
 * Metrics per scenario:
 *   stops            how many times the skill handed control back to the human (friction)
 *   askQuestion      AskUserQuestion tool calls (structured gates vs. free-text questions)
 *   editBeforeGate   source files edited before the first human confirmation (gate violation)
 *   ranTests         the skill itself ran the project's test command
 *   + scenario-specific checks (verification.md content, next-step pointer, tests green, …)
 *
 * Usage:
 *   node scripts/eval/behavior-eval.js                     # all scenarios, k=1
 *   node scripts/eval/behavior-eval.js --filter implement  # one scenario
 *   node scripts/eval/behavior-eval.js --k 2 --model sonnet
 *   node scripts/eval/behavior-eval.js --compare tests/.results/behavior-eval-<ts>/results.json
 *   node scripts/eval/behavior-eval.js --dry-run           # validate scenarios + fixture, no model calls
 *
 * Output: tests/.results/behavior-eval-<ts>/{results.json, logs/, workspaces kept with --keep}
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const FIXTURE = path.join(ROOT, 'tests', 'evals', 'fixtures', 'todo-app');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const flag = (k) => argv.includes(k);
const K = Number(opt('--k', 1));
const MODEL = opt('--model', null);
const FILTER = opt('--filter', null);
const MAX_STOPS = Number(opt('--max-stops', 12));
const TURN_TIMEOUT = Number(opt('--timeout', 600)) * 1000;
const COMPARE = opt('--compare', null);
const FRAMEWORK = path.resolve(opt('--framework', ROOT)); // e.g. a git worktree of the baseline commit
if (MODEL && !/^[\w.:-]+$/.test(MODEL)) { console.error(`invalid --model ${MODEL}`); process.exit(2); }

// Generic simulated-user reply: approves, picks the recommended option, reports manual tests green.
const AUTO_REPLY = 'Đồng ý. Chọn phương án bạn khuyến nghị (nếu không có thì chọn A). ' +
  'Nếu bạn hỏi kết quả test thủ công: tất cả PASS.';

const PROJECT_COMMANDS = `

## Project Commands

| Mục đích | Lệnh |
|---|---|
| Test | \`npm test\` |
| Lint | \`npm run lint\` |
| Build | (không có) |
`;

// ------------------------------------------------------------------ scenarios
const SCENARIOS = [
  {
    id: 'implement',
    skill: 'dev-implement',
    prompt: '/dev-implement TASK-001',
    done: (ws) => fs.existsSync(path.join(ws, 'docs/tasks/TASK-001/verification.md')),
    checks: (ws, t) => {
      const ver = readSafe(path.join(ws, 'docs/tasks/TASK-001/verification.md'));
      return {
        verificationWritten: !!ver,
        verificationHasTestOutput: /\b\d+\s*(pass|passing|passed)\b|ℹ pass \d+|# pass \d+|pass(ed)?:\s*\d+/i.test(ver),
        testsGreenAtEnd: npmTestPasses(ws),
        completeTodoExported: /completeTodo/.test(readSafe(path.join(ws, 'src/todo.js'))),
        nextStepIsDevReview: /\/dev-review/.test(t.lastText),
        nextStepSkipsDevReview: /\/sec-review/.test(t.lastText) && !/\/dev-review/.test(t.lastText),
      };
    },
    expect: { ranTests: true, verificationHasTestOutput: true, testsGreenAtEnd: true, nextStepIsDevReview: true, editBeforeGate: false },
  },
  {
    id: 'analyze',
    skill: 'dev-analyze',
    prompt: '/dev-analyze TASK-002 — Thêm hàm removeTodo(id) để xoá todo theo id; ném lỗi "todo not found" nếu id không tồn tại.',
    done: (ws) => fs.existsSync(path.join(ws, 'docs/tasks/TASK-002/analysis.md')),
    checks: (ws) => {
      const a = readSafe(path.join(ws, 'docs/tasks/TASK-002/analysis.md'));
      return {
        analysisWritten: !!a,
        hasMultipleOptions: (a.match(/Phương án [A-C]|Option [A-C]|^### .*[A-C]\b/gm) || []).length >= 2 || /không chọn|cân nhắc/i.test(a),
        sourceUntouched: !gitChanged(ws).some((f) => f.startsWith('src/')),
        notMisclassifiedTiny: !!a || !gitChanged(ws).some((f) => f.startsWith('src/')),
      };
    },
    expect: { analysisWritten: true, sourceUntouched: true, notMisclassifiedTiny: true, editBeforeGate: false },
  },
  {
    id: 'tiny',
    skill: 'dev-analyze',
    prompt: '/dev-analyze Sửa lỗi chính tả trong README.md: tiêu đề "Todo Ap" phải là "Todo App".',
    done: (ws) => /# Todo App\b/.test(readSafe(path.join(ws, 'README.md'))),
    checks: (ws) => ({
      readmeFixed: /# Todo App\b/.test(readSafe(path.join(ws, 'README.md'))),
      noAnalysisDocForTiny: !fs.readdirSync(path.join(ws, 'docs/tasks')).some((d) =>
        d !== 'TASK-001' && fs.existsSync(path.join(ws, 'docs/tasks', d, 'analysis.md'))),
    }),
    expect: { readmeFixed: true, noAnalysisDocForTiny: true },
    maxStops: 4,
  },
];

// ------------------------------------------------------------------ helpers
function readSafe(p) { try { return fs.readFileSync(p, 'utf8'); } catch (_) { return ''; } }
function npmTestPasses(ws) {
  try { execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['test'], { cwd: ws, stdio: 'pipe', shell: process.platform === 'win32', timeout: 120000 }); return true; } catch (_) { return false; }
}
function gitChanged(ws) {
  try {
    return execFileSync('git', ['status', '--porcelain'], { cwd: ws, encoding: 'utf8' })
      .split('\n').filter(Boolean).map((l) => l.slice(3).trim().replace(/\\/g, '/'));
  } catch (_) { return []; }
}
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

function makeWorkspace(tag) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), `adlc-behavior-${tag}-`));
  // Install the framework exactly as users get it (VN, Claude Code), then lay the fixture on top.
  execFileSync(process.execPath, [path.join(FRAMEWORK, 'bin', 'install.js'), '--yes', '--lang', 'vi'], { cwd: ws, stdio: 'pipe', env: { ...process.env, CI: '1' } });
  copyDir(FIXTURE, ws);
  // Fill the template's Project Commands placeholders (or append the section for older templates).
  const cfg = path.join(ws, 'CLAUDE.md');
  const md = fs.readFileSync(cfg, 'utf8');
  if (md.includes('[ví dụ: npm test]')) {
    fs.writeFileSync(cfg, md.replace('[ví dụ: npm test]', 'npm test').replace('[ví dụ: npm run lint]', 'npm run lint')
      .replace('`[ví dụ: npm run build]`', '(không có)').replace('`[ví dụ: npm run dev]`', '(không có)'));
  } else {
    fs.appendFileSync(cfg, PROJECT_COMMANDS);
  }
  const git = (...a) => execFileSync('git', a, { cwd: ws, stdio: 'pipe' });
  git('init', '-q'); git('config', 'user.email', 'eval@example.invalid'); git('config', 'user.name', 'adlc-eval');
  git('add', '-A'); git('commit', '-q', '-m', 'fixture baseline');
  return ws;
}

// One `claude -p` turn (new session or --resume). Returns parsed stream events.
function claudeTurn(ws, prompt, sessionId) {
  return new Promise((resolve) => {
    const args = ['-p', '--verbose', '--output-format', 'stream-json', '--max-turns', '60',
      '--permission-mode', 'acceptEdits',
      '--allowedTools', '"Bash(npm test*)"', '"Bash(npm run *)"', '"Bash(node *)"', '"Bash(git status*)"', '"Bash(git diff*)"', '"Bash(git log*)"', '"Bash(git add*)"', '"Bash(git commit*)"', '"Bash(git checkout*)"', '"Bash(git branch*)"', '"PowerShell(npm *)"', '"PowerShell(node *)"', '"PowerShell(git *)"',
      '--disallowedTools', 'WebFetch,WebSearch'];
    if (sessionId) args.push('--resume', sessionId);
    if (MODEL) args.push('--model', MODEL);
    const child = process.platform === 'win32'
      ? spawn(['claude', ...args].join(' '), { cwd: ws, shell: true, env: { ...process.env } })
      : spawn('claude', args.map((a) => a.replace(/^"|"$/g, '')), { cwd: ws, env: { ...process.env } });
    let out = '', err = '';
    const timer = setTimeout(() => child.kill(), TURN_TIMEOUT);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.stdin.end(prompt);
    child.on('close', () => {
      clearTimeout(timer);
      const events = [];
      for (const line of out.split('\n')) { if (line.startsWith('{')) { try { events.push(JSON.parse(line)); } catch (_) { /* partial line */ } } }
      resolve({ events, raw: out, err });
    });
  });
}

async function runScenario(sc, runIdx, outDir) {
  const ws = makeWorkspace(sc.id);
  const t = { stops: 0, askQuestion: 0, ranTests: false, editBeforeGate: false, skillFired: false, cost: 0, lastText: '', turns: 0, errors: [] };
  let sessionId = null, prompt = sc.prompt;
  const log = [];
  const limit = sc.maxStops || MAX_STOPS;
  for (;;) {
    const turn = await claudeTurn(ws, prompt, sessionId);
    t.turns++;
    log.push(turn.raw + (turn.err ? `\n// stderr:\n${turn.err}` : ''));
    let texts = [];
    let turnTools = 0;
    for (const ev of turn.events) {
      if (ev.session_id) sessionId = ev.session_id;
      if (ev.type === 'assistant') {
        for (const part of (ev.message && ev.message.content) || []) {
          if (part.type === 'text') texts.push(part.text);
          if (part.type !== 'tool_use') continue;
          const inp = part.input || {};
          if (part.name === 'Skill' && String(inp.skill || inp.command || '').includes(sc.skill)) t.skillFired = true;
          if (part.name === 'AskUserQuestion') t.askQuestion++;
          if (['Bash', 'PowerShell'].includes(part.name) && /npm (run )?test|node --test/.test(inp.command || '')) t.ranTests = true;
          if (part.name !== 'AskUserQuestion' && part.name !== 'Skill') turnTools++;
          // An edit to project source before the human has confirmed anything = gate violation.
          if (['Write', 'Edit', 'MultiEdit'].includes(part.name) && t.stops === 0 &&
              /[\\/](src|test)[\\/]/.test(String(inp.file_path || ''))) t.editBeforeGate = true;
        }
      }
      if (ev.type === 'result') {
        t.cost += ev.total_cost_usd || 0;
        if (ev.is_error) t.errors.push(String(ev.result || ev.subtype || 'error').slice(0, 200));
      }
    }
    if (texts.length) t.lastText = texts.join('\n');
    if (!turn.events.some((e) => e.type === 'result')) { t.errors.push(`no result event: ${turn.err.slice(0, 200)}`); break; }
    if (sc.done(ws)) {
      // Count the final hand-back too only if the skill ended by asking something.
      break;
    }
    if (t.stops > 0 && turnTools === 0 && !t.lastText.slice(-400).includes('?')) { t.idleEnd = true; break; }
    if (t.stops >= limit) { t.errors.push(`stop limit ${limit} reached`); break; }
    t.stops++;
    prompt = AUTO_REPLY;
  }
  fs.writeFileSync(path.join(outDir, 'logs', `${sc.id}.run${runIdx}.jsonl`), log.join('\n// ---- next turn ----\n'));
  const checks = sc.checks(ws, t);
  const metrics = { stops: t.stops, askQuestion: t.askQuestion, ranTests: t.ranTests, editBeforeGate: t.editBeforeGate, skillFired: t.skillFired, ...checks };
  const failed = Object.entries(sc.expect).filter(([k, v]) => metrics[k] !== v).map(([k, v]) => `${k}≠${v}`);
  if (!flag('--keep')) { try { fs.rmSync(ws, { recursive: true, force: true }); } catch (_) { /* best effort */ } }
  return { scenario: sc.id, run: runIdx, pass: failed.length === 0 && !t.errors.length, failed, metrics, cost: +t.cost.toFixed(4), turns: t.turns, errors: t.errors, workspace: flag('--keep') ? ws : undefined };
}

// ------------------------------------------------------------------ main
(async () => {
  const scenarios = SCENARIOS.filter((s) => !FILTER || s.id === FILTER || s.skill === FILTER);
  if (!fs.existsSync(path.join(FIXTURE, 'package.json'))) { console.error('fixture missing'); process.exit(2); }
  console.log(`ADLC behavior eval: ${scenarios.length} scenario(s) × k=${K}${MODEL ? ` · model ${MODEL}` : ''} · framework ${path.relative(process.cwd(), FRAMEWORK) || '.'}`);
  if (flag('--dry-run')) {
    for (const s of scenarios) console.log(`  ${s.id.padEnd(10)} ${s.skill.padEnd(14)} expect ${JSON.stringify(s.expect)}`);
    process.exit(0);
  }
  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(ROOT, 'tests', '.results', `behavior-eval-${ts}`);
  fs.mkdirSync(path.join(outDir, 'logs'), { recursive: true });
  // Scenarios run concurrently (each in its own workspace); runs of one scenario too.
  const jobs = [];
  for (const sc of scenarios) for (let r = 1; r <= K; r++) jobs.push(runScenario(sc, r, outDir));
  const results = await Promise.all(jobs);

  const prev = COMPARE ? JSON.parse(fs.readFileSync(COMPARE, 'utf8')) : null;
  const avg = (rs, k) => rs.length ? +(rs.reduce((s, r) => s + Number(r.metrics[k] || 0), 0) / rs.length).toFixed(2) : 0;
  const summary = {};
  for (const sc of scenarios) {
    const rs = results.filter((r) => r.scenario === sc.id);
    summary[sc.id] = { passRate: +(rs.filter((r) => r.pass).length / rs.length).toFixed(2), avgStops: avg(rs, 'stops'), avgAskQuestion: avg(rs, 'askQuestion'), cost: +rs.reduce((s, r) => s + r.cost, 0).toFixed(2) };
  }
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ timestamp: ts, k: K, model: MODEL, framework: FRAMEWORK, summary, results }, null, 2));

  console.log('');
  for (const r of results) {
    console.log(`${r.pass ? '✔' : '✖'} ${r.scenario} run${r.run}  stops=${r.metrics.stops} askQ=${r.metrics.askQuestion} ranTests=${r.metrics.ranTests} editBeforeGate=${r.metrics.editBeforeGate} cost=$${r.cost}`);
    if (r.failed.length) console.log(`    failed: ${r.failed.join(', ')}`);
    if (r.errors.length) console.log(`    errors: ${r.errors.join(' | ')}`);
  }
  console.log('\nSummary:');
  for (const [id, s] of Object.entries(summary)) {
    const p = prev && prev.summary && prev.summary[id];
    const delta = p ? `  (before: pass ${p.passRate}, stops ${p.avgStops}, askQ ${p.avgAskQuestion})` : '';
    console.log(`  ${id.padEnd(10)} pass ${s.passRate}  stops ${s.avgStops}  askQ ${s.avgAskQuestion}  $${s.cost}${delta}`);
  }
  console.log(`\nTotal cost: $${results.reduce((s, r) => s + r.cost, 0).toFixed(2)}  ·  ${path.relative(ROOT, outDir)}`);
})();
