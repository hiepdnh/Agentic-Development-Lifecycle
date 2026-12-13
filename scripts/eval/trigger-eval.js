#!/usr/bin/env node
/**
 * ADLC Eval — Tier 2: skill-trigger eval (live model, costs tokens).
 *
 * Measures whether Claude Code picks the RIGHT skill for a naive prompt — and, just as
 * important, does NOT fire a skill when it shouldn't (negative cases) or fire the wrong
 * sibling (confusable cases, e.g. qa-ut vs qa-it vs qa-testplan).
 *
 * Case sources:
 *   1. tests/skill-triggering/prompts/<skill>[.en|.ja].txt   → positive, expect=<skill>
 *   2. tests/evals/trigger-cases.jsonl                        → negative / confusable / extra positives
 *      {"id":"neg-js-closure","lang":"vi","prompt":"...","expect":null,"category":"negative"}
 *      {"id":"conf-ut-vs-it","lang":"vi","prompt":"...","expect":"qa-ut","not":["qa-it"],"category":"confusable"}
 *
 * Each case runs k times (default 3) → pass@k (any run passes) and pass^k (all runs pass).
 * Per skill: recall (positives correctly fired) and precision (fires that were correct).
 *
 * Usage:
 *   node scripts/eval/trigger-eval.js --dry-run                 # list cases, no API calls
 *   node scripts/eval/trigger-eval.js                           # all cases, k=3, concurrency 4
 *   node scripts/eval/trigger-eval.js --k 1 --filter "qa-*" --lang ja
 *   node scripts/eval/trigger-eval.js --category negative,confusable
 *   node scripts/eval/trigger-eval.js --compare tests/.results/trigger-eval-<ts>/results.json
 *   node scripts/eval/trigger-eval.js --min-pass 0.9            # exit 1 if overall pass^k < 0.9
 *
 * Options: --k N  --concurrency N  --max-turns N (default 2)  --model <id>  --timeout <sec>
 * Requires: `claude` CLI on PATH, authenticated. Writes tests/.results/trigger-eval-<ts>/.
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const has = (n) => argv.includes(n);

const K = Number(opt('--k', 3));
const CONC = Number(opt('--concurrency', 4));
const MAX_TURNS = Number(opt('--max-turns', 2));
const TIMEOUT = Number(opt('--timeout', 240)) * 1000;
const MODEL = opt('--model', null);
const FILTER = opt('--filter', '*');
const LANG = opt('--lang', 'all');
const CATS = opt('--category', null);
const MIN_PASS = opt('--min-pass', null);
const COMPARE = opt('--compare', null);

const SKILLS = new Set(fs.readdirSync(path.join(ROOT, '.claude', 'skills'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name));
const globRe = new RegExp('^' + FILTER.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');

// ------------------------------------------------------------------ load cases
function loadCases() {
  const cases = [];
  const pdir = path.join(ROOT, 'tests', 'skill-triggering', 'prompts');
  for (const f of fs.readdirSync(pdir).filter((x) => x.endsWith('.txt')).sort()) {
    const m = f.match(/^(.+?)(?:\.(en|ja))?\.txt$/);
    const skill = m[1], lang = m[2] || 'vi';
    cases.push({ id: `pos-${skill}-${lang}`, lang, prompt: fs.readFileSync(path.join(pdir, f), 'utf8').trim(), expect: skill, not: [], category: 'positive' });
  }
  const jl = path.join(ROOT, 'tests', 'evals', 'trigger-cases.jsonl');
  if (fs.existsSync(jl)) {
    fs.readFileSync(jl, 'utf8').split('\n').forEach((line, i) => {
      if (!line.trim() || line.trim().startsWith('//')) return;
      try {
        const c = JSON.parse(line);
        cases.push({ not: [], category: c.expect ? 'positive' : 'negative', lang: 'vi', ...c });
      } catch (e) { console.error(`trigger-cases.jsonl:${i + 1} invalid JSON — ${e.message}`); process.exit(2); }
    });
  }
  // sanity: expected skills must exist
  for (const c of cases) {
    if (c.expect && !SKILLS.has(c.expect)) { console.error(`case ${c.id}: unknown skill '${c.expect}'`); process.exit(2); }
  }
  return cases.filter((c) =>
    (LANG === 'all' || c.lang === LANG) &&
    (FILTER === '*' || globRe.test(c.expect || '') || globRe.test(c.id)) &&
    (!CATS || CATS.split(',').includes(c.category)));
}

// ------------------------------------------------------------------ run one
const normalize = (s) => String(s || '').replace(/^.*:/, '').replace(/-(en|ja)$/, '').replace(/^\//, '');

function runOnce(c, runIdx, outDir) {
  return new Promise((resolve) => {
    const args = ['-p', '--verbose', '--output-format', 'stream-json', '--max-turns', String(MAX_TURNS),
      // Trigger eval only needs the routing decision — block side effects.
      '--disallowedTools', 'Write,Edit,NotebookEdit,Bash,WebFetch,WebSearch'];
    if (MODEL) args.push('--model', MODEL);
    const started = Date.now();
    // Windows needs a shell to resolve claude.cmd; pass one pre-joined command string (all args are
    // constants or validated model ids) to avoid Node's DEP0190 args+shell warning.
    if (MODEL && !/^[\w.:-]+$/.test(MODEL)) { console.error(`invalid --model ${MODEL}`); process.exit(2); }
    const child = process.platform === 'win32'
      ? spawn(['claude', ...args].join(' '), { cwd: ROOT, shell: true, env: { ...process.env } })
      : spawn('claude', args, { cwd: ROOT, env: { ...process.env } });
    let out = '', err = '';
    const timer = setTimeout(() => { child.kill(); }, TIMEOUT);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.stdin.end(c.prompt);
    child.on('close', () => {
      clearTimeout(timer);
      const log = path.join(outDir, 'logs', `${c.id}.run${runIdx}.jsonl`);
      fs.writeFileSync(log, out + (err ? `\n// stderr:\n${err}` : ''));
      const fired = [];
      let cost = 0;
      for (const line of out.split('\n')) {
        if (!line.startsWith('{')) continue;
        let ev; try { ev = JSON.parse(line); } catch (_) { continue; }
        if (ev.type === 'assistant') {
          for (const part of (ev.message && ev.message.content) || []) {
            if (part.type === 'tool_use' && part.name === 'Skill') fired.push(normalize(part.input && (part.input.skill || part.input.command)));
          }
        }
        if (ev.type === 'result' && ev.total_cost_usd) cost = ev.total_cost_usd;
      }
      const adlcFired = fired.filter((s) => SKILLS.has(s));
      const first = adlcFired[0] || null;
      let pass, reason;
      if (c.expect) {
        pass = first === c.expect;
        reason = pass ? 'ok' : first ? `fired ${first}` : 'no skill fired';
        if (pass && c.not.some((n) => adlcFired.includes(n))) { pass = false; reason = `also fired forbidden ${adlcFired.filter((s) => c.not.includes(s)).join(',')}`; }
      } else {
        pass = adlcFired.length === 0;
        reason = pass ? 'ok (no skill)' : `false fire: ${adlcFired.join(',')}`;
      }
      const errored = !out.includes('"type":"result"');
      resolve({ run: runIdx, pass, reason: errored && !pass ? `run error: ${err.slice(0, 160).trim() || 'no result event'}` : reason, fired: adlcFired, ms: Date.now() - started, cost, errored });
    });
  });
}

async function pool(tasks, n) {
  const results = new Array(tasks.length);
  let next = 0, done = 0;
  await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, async () => {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
      done++;
      if (process.stdout.isTTY) process.stdout.write(`\r  progress ${done}/${tasks.length}`);
    }
  }));
  if (process.stdout.isTTY) process.stdout.write('\n');
  return results;
}

// ------------------------------------------------------------------ metrics
function metrics(caseResults) {
  const perSkill = {};
  const S = (s) => (perSkill[s] = perSkill[s] || { skill: s, positives: 0, recallHits: 0, fires: 0, correctFires: 0, confusedWith: {} });
  let runs = 0, runPass = 0, cost = 0;
  for (const cr of caseResults) {
    for (const r of cr.runs) {
      runs++; if (r.pass) runPass++; cost += r.cost || 0;
      if (cr.expect) { S(cr.expect).positives++; if (r.pass) S(cr.expect).recallHits++; }
      for (const f of r.fired.slice(0, 1)) {
        S(f).fires++;
        if (f === cr.expect) S(f).correctFires++;
        else if (cr.expect) S(cr.expect).confusedWith[f] = (S(cr.expect).confusedWith[f] || 0) + 1;
      }
    }
  }
  for (const s of Object.values(perSkill)) {
    s.recall = s.positives ? s.recallHits / s.positives : null;
    s.precision = s.fires ? s.correctFires / s.fires : null;
  }
  const passAt = caseResults.filter((c) => c.passAtK).length / Math.max(1, caseResults.length);
  const passHat = caseResults.filter((c) => c.passHatK).length / Math.max(1, caseResults.length);
  const byCat = {};
  for (const c of caseResults) { const b = (byCat[c.category] = byCat[c.category] || { n: 0, passHatK: 0 }); b.n++; if (c.passHatK) b.passHatK++; }
  return { runs, runPassRate: runPass / Math.max(1, runs), passAtK: passAt, passHatK: passHat, costUsd: cost, byCategory: byCat, perSkill: Object.values(perSkill).sort((a, b) => a.skill.localeCompare(b.skill)) };
}

// ------------------------------------------------------------------ report
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const pct = (x) => (x == null ? '—' : (x * 100).toFixed(0) + '%');

function html(report) {
  const m = report.metrics;
  const rows = report.cases.map((c) => `<tr class="${c.passHatK ? 'ok' : c.passAtK ? 'flaky' : 'bad'}"><td>${esc(c.id)}</td><td>${c.category}</td><td>${c.lang}</td><td>${esc(c.expect || '(none)')}</td><td>${c.runs.map((r) => (r.pass ? '✔' : '✖')).join(' ')}</td><td>${esc([...new Set(c.runs.map((r) => r.reason))].join(' | '))}</td><td class="p">${esc(c.prompt.slice(0, 140))}</td></tr>`).join('\n');
  const skillRows = m.perSkill.map((s) => `<tr class="${(s.recall ?? 1) < 0.8 || (s.precision ?? 1) < 0.8 ? 'bad' : 'ok'}"><td>${s.skill}</td><td>${pct(s.recall)}</td><td>${pct(s.precision)}</td><td>${s.positives}</td><td>${s.fires}</td><td>${esc(Object.entries(s.confusedWith).map(([k, v]) => `${k}×${v}`).join(', '))}</td></tr>`).join('\n');
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>ADLC trigger eval ${report.timestamp}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#1b1b1f}table{border-collapse:collapse;width:100%;margin:12px 0 28px}th,td{border-bottom:1px solid #e3e3e8;padding:6px 8px;text-align:left;vertical-align:top}th{cursor:pointer;background:#f6f6f9;position:sticky;top:0}tr.bad td:first-child{border-left:4px solid #c62828}tr.flaky td:first-child{border-left:4px solid #ef8f00}tr.ok td:first-child{border-left:4px solid #2e7d32}.kpi{display:flex;gap:16px;flex-wrap:wrap}.kpi div{background:#f6f6f9;border-radius:8px;padding:10px 16px}.kpi b{display:block;font-size:22px}.p{color:#555;max-width:420px}input{padding:6px 10px;width:320px;margin-bottom:8px}</style></head><body>
<h1>ADLC skill-trigger eval</h1><p>${report.timestamp} · k=${report.config.k} · model=${esc(report.config.model || 'default')} · ${report.cases.length} cases · ${m.runs} runs · $${m.costUsd.toFixed(2)}</p>
<div class="kpi"><div>pass^k<b>${pct(m.passHatK)}</b></div><div>pass@k<b>${pct(m.passAtK)}</b></div><div>run pass rate<b>${pct(m.runPassRate)}</b></div>${Object.entries(m.byCategory).map(([k, v]) => `<div>${k}<b>${v.passHatK}/${v.n}</b></div>`).join('')}</div>
${report.regressions ? `<h2>So với lần chạy trước</h2><p>Regressions: ${report.regressions.regressed.map(esc).join(', ') || 'không có'}<br>Đã sửa: ${report.regressions.fixed.map(esc).join(', ') || '—'}</p>` : ''}
<h2>Theo skill</h2><table class="s"><thead><tr><th>Skill</th><th>Recall</th><th>Precision</th><th>Positives</th><th>Fires</th><th>Nhầm sang</th></tr></thead><tbody>${skillRows}</tbody></table>
<h2>Theo case</h2><input id="q" placeholder="Lọc theo id / skill / lý do…"><table class="c"><thead><tr><th>Case</th><th>Loại</th><th>Lang</th><th>Expect</th><th>Runs</th><th>Lý do</th><th>Prompt</th></tr></thead><tbody>${rows}</tbody></table>
<script>document.querySelectorAll('th').forEach((th,i)=>th.onclick=()=>{const tb=th.closest('table').tBodies[0];const r=[...tb.rows];const d=th.dataset.d=th.dataset.d==='1'?'-1':'1';r.sort((a,b)=>a.cells[th.cellIndex].innerText.localeCompare(b.cells[th.cellIndex].innerText,undefined,{numeric:true})*d);r.forEach(x=>tb.appendChild(x))});
q.oninput=()=>{const v=q.value.toLowerCase();document.querySelectorAll('table.c tbody tr').forEach(r=>r.style.display=r.innerText.toLowerCase().includes(v)?'':'none')}</script></body></html>`;
}

// ------------------------------------------------------------------ main
(async () => {
  const cases = loadCases();
  if (!cases.length) { console.error('No cases matched filters.'); process.exit(2); }
  const cats = cases.reduce((a, c) => ((a[c.category] = (a[c.category] || 0) + 1), a), {});
  console.log(`ADLC trigger eval: ${cases.length} cases × k=${K} = ${cases.length * K} runs  ${JSON.stringify(cats)}`);
  if (has('--dry-run')) {
    for (const c of cases) console.log(`  ${c.id.padEnd(34)} ${c.category.padEnd(11)} ${c.lang}  → ${c.expect || '(none)'}${c.not.length ? '  not:' + c.not.join(',') : ''}`);
    const uncovered = [...SKILLS].filter((s) => !cases.some((c) => c.expect === s));
    if (uncovered.length && FILTER === '*') console.log(`\n  skills without positive case: ${uncovered.join(', ')}`);
    return;
  }

  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(ROOT, 'tests', '.results', `trigger-eval-${ts}`);
  fs.mkdirSync(path.join(outDir, 'logs'), { recursive: true });

  const tasks = [];
  cases.forEach((c, ci) => { for (let r = 0; r < K; r++) tasks.push(() => runOnce(c, r, outDir).then((res) => ({ ci, res }))); });
  const flat = await pool(tasks, CONC);

  const caseResults = cases.map((c) => ({ ...c, runs: [] }));
  for (const { ci, res } of flat) caseResults[ci].runs.push(res);
  for (const c of caseResults) { c.runs.sort((a, b) => a.run - b.run); c.passAtK = c.runs.some((r) => r.pass); c.passHatK = c.runs.every((r) => r.pass); }

  const report = { timestamp: ts, config: { k: K, model: MODEL, maxTurns: MAX_TURNS, filter: FILTER, lang: LANG }, metrics: metrics(caseResults), cases: caseResults };

  if (COMPARE && fs.existsSync(COMPARE)) {
    const prev = JSON.parse(fs.readFileSync(COMPARE, 'utf8'));
    const prevMap = new Map(prev.cases.map((c) => [c.id, c.passHatK]));
    report.regressions = {
      regressed: caseResults.filter((c) => prevMap.get(c.id) === true && !c.passHatK).map((c) => c.id),
      fixed: caseResults.filter((c) => prevMap.get(c.id) === false && c.passHatK).map((c) => c.id),
    };
  }

  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outDir, 'report.html'), html(report));

  const m = report.metrics;
  console.log(`\npass^k ${pct(m.passHatK)} · pass@k ${pct(m.passAtK)} · run pass ${pct(m.runPassRate)} · cost $${m.costUsd.toFixed(2)}`);
  for (const [k, v] of Object.entries(m.byCategory)) console.log(`  ${k.padEnd(11)} ${v.passHatK}/${v.n}`);
  const fails = caseResults.filter((c) => !c.passHatK);
  if (fails.length) {
    console.log(`\nFailing / flaky cases (${fails.length}):`);
    for (const c of fails) console.log(`  ${c.passAtK ? '~' : '✖'} ${c.id.padEnd(34)} expect=${c.expect || '(none)'}  ${[...new Set(c.runs.map((r) => r.reason))].join(' | ')}`);
  }
  if (report.regressions) console.log(`\nRegressions vs ${path.basename(path.dirname(COMPARE))}: ${report.regressions.regressed.join(', ') || 'none'}`);
  console.log(`\nReport: ${path.join(outDir, 'report.html')}`);

  if (MIN_PASS != null && m.passHatK < Number(MIN_PASS)) process.exit(1);
  if (report.regressions && report.regressions.regressed.length) process.exit(1);
})();
