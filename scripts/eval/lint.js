#!/usr/bin/env node
/**
 * ADLC Eval — Tier 1: static lint (deterministic, zero tokens).
 *
 * Catches structural regressions that `validate-skills.js` (frontmatter-only) misses:
 * stub translations, stale pointers, dead file references, missing human gates,
 * cross-language drift, trigger-prompt coverage, trigger-phrase collisions, and
 * (with --install) what end users actually receive from the installer per platform/lang.
 *
 * Usage:
 *   node scripts/eval/lint.js                 # source lint
 *   node scripts/eval/lint.js --install       # + installer output matrix (temp dirs)
 *   node scripts/eval/lint.js --json          # machine-readable report on stdout
 *   node scripts/eval/lint.js --strict        # warnings also fail (exit 1)
 *   node scripts/eval/lint.js --rule L001,L004  # only selected rules
 *
 * Rules are documented in tests/evals/README.md.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const optVal = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const RULE_FILTER = optVal('--rule') ? new Set(optVal('--rule').split(',')) : null;

const LANGS = [
  { key: 'vi', claude: 'SKILL.md', oc: '.md', prompt: '.txt' },
  { key: 'en', claude: 'SKILL.en.md', oc: '.en.md', prompt: '.en.txt' },
  { key: 'ja', claude: 'SKILL.ja.md', oc: '.ja.md', prompt: '.ja.txt' },
];

// Human-gate markers per language. "strong" = the canonical bold wait marker the
// framework convention requires; "any" = any evidence the skill stops for a human.
const GATE = {
  vi: { strong: /\*\*Chờ [^*\n]{2,80}\*\*/g, any: /\*\*Chờ |AskUserQuestion|question\(|\bGate\b/i },
  en: { strong: /\*\*Wait (for|until) [^*\n]{2,80}\*\*/g, any: /\*\*Wait |AskUserQuestion|question\(|\bGate\b/i },
  ja: { strong: /\*\*[^*\n]{0,60}待[ちつ][^*\n]{0,20}\*\*/g, any: /待[ちつ]|AskUserQuestion|question\(|ゲート|\bGate\b/i },
};

// Stub phrases left behind by the old "see full version" placeholders.
const STUB_MARKERS = [
  /フルワークフロー、ゲート定義、サブエージェント仕様の詳細は以下を参照/,
  /ゲート内容の詳細は VN\/EN 版を参照/,
  /full workflow[^\n]{0,60}see (the )?(EN|VN|English|Vietnamese) version/i,
];

// Repo-relative path prefixes whose references must resolve to a real file.
// Output locations (docs/tasks, docs/baseline, docs/screens, ...) are produced by skills, so skipped.
const CHECKED_PREFIXES = ['templates/', 'agents/', 'assets/', 'scripts/', 'bin/', 'docs/workflows/', 'tests/'];
const CHECKED_DOC_FILES = /^docs\/[a-z0-9-]+(\.(en|ja))?\.md$/; // e.g. docs/risk-classifier.ja.md
const OUTPUT_DOC_FILES = new Set(['docs/improvement-backlog.md']); // created on demand in target projects
const PATH_RE = /(?:^|[\s`'"(\[|])((?:templates|agents|assets|scripts|bin|docs|tests)\/[A-Za-z0-9_\-./]+\.(?:md|html|json|js|ya?ml|ps1|sh|txt|mdc))/g;
const PLACEHOLDER = /[\[\]<>{}*]|XXX|TASK-|\.\.\//;

const findings = [];
const add = (rule, severity, file, line, msg) => {
  if (RULE_FILTER && !RULE_FILTER.has(rule)) return;
  findings.push({ rule, severity, file: file ? path.relative(ROOT, file).replace(/\\/g, '/') : '', line: line || 0, msg });
};

const read = (p) => fs.readFileSync(p, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
const lines = (t) => t.split('\n').length;
const lineOf = (t, idx) => t.slice(0, idx).split('\n').length;
const h2count = (t) => (stripCode(t).match(/^#{2,3} /gm) || []).length;
const stripCode = (t) => t.replace(/```[\s\S]*?```/g, '');

// Top-level frontmatter keys accepted by claude.ai upload / Skills API (others are a hard error there).
const SPEC_KEYS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
const { isExplicitOnly } = require(path.join(ROOT, 'bin', 'invocation-policy'));

function frontmatter(t) {
  const m = t.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const y = m[1];
  const name = (y.match(/^name:\s*(.+?)\s*$/m) || [])[1];
  // description may be inline or a folded/literal block (`>` / `|`) continued by indented lines.
  const yl = y.split('\n');
  const di = yl.findIndex((l) => /^description:/.test(l));
  let desc;
  if (di >= 0) {
    const parts = [yl[di].replace(/^description:\s*/, '').replace(/^[>|][-+]?\s*$/, '')];
    for (let i = di + 1; i < yl.length && (/^\s+\S/.test(yl[i]) || yl[i].trim() === ''); i++) parts.push(yl[i].trim());
    desc = parts.join(' ').replace(/^["']|["']$/g, '').replace(/\s+/g, ' ').trim() || undefined;
  }
  const keys = yl.map((l) => (l.match(/^([A-Za-z][\w-]*):/) || [])[1]).filter(Boolean);
  return { name, description: desc, keys, bodyStart: m[0].length };
}

// Ratio of Japanese script chars among letters — detects untranslated JA files.
function jaRatio(t) {
  const body = stripCode(t).replace(/`[^`]*`/g, '');
  const ja = (body.match(/[぀-ヿ一-鿿]/g) || []).length;
  const latin = (body.match(/[A-Za-z]/g) || []).length;
  return ja / Math.max(1, ja + latin / 4); // a latin word ~ one CJK char of information
}
const VN_DIACRITICS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệịỉĩọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi;

function checkRefs(file, text, baseDir) {
  const seen = new Set();
  let m;
  PATH_RE.lastIndex = 0;
  while ((m = PATH_RE.exec(text))) {
    let ref = m[1].replace(/[.,:;)]+$/, '');
    if (PLACEHOLDER.test(ref) || seen.has(ref)) continue;
    seen.add(ref);
    const checked = CHECKED_PREFIXES.some((p) => ref.startsWith(p)) || (CHECKED_DOC_FILES.test(ref) && !OUTPUT_DOC_FILES.has(ref));
    if (!checked) continue;
    if (!fs.existsSync(path.join(baseDir, ref))) {
      add('L003', 'error', file, lineOf(text, m.index), `references missing file: ${ref}`);
    }
  }
}

function checkVariantSet(label, variants, opts) {
  // variants: { vi: {file,text}, en: {...}, ja: {...} } — any may be missing
  const { leafName } = opts;
  for (const L of LANGS) {
    const v = variants[L.key];
    if (!v) continue;
    const { file, text } = v;
    const ref = L.key === 'ja' ? (variants.en || variants.vi) : L.key === 'en' ? variants.vi : null;

    // L001 stub / truncated translation
    const marker = STUB_MARKERS.find((re) => re.test(text));
    if (marker) add('L001', 'error', file, lineOf(text, text.search(marker)), 'stub placeholder text — variant has no real workflow');
    else if (ref && lines(ref.text) > 60 && lines(text) < 0.6 * lines(ref.text)) {
      add('L001', 'error', file, 0, `likely stub/truncated: ${lines(text)} lines vs ${lines(ref.text)} in ${path.basename(ref.file)}`);
    }

    // L002 stale sibling pointer (old `.claude/commands/<role>/<leaf>[.lang].md` layout)
    if (leafName) {
      const re = new RegExp('`(' + leafName.replace(/[-]/g, '\\-') + ')(\\.(en|ja))?\\.md`', 'g');
      let m;
      while ((m = re.exec(text))) {
        if (!fs.existsSync(path.join(path.dirname(file), m[0].slice(1, -1)))) {
          add('L002', 'error', file, lineOf(text, m.index), `stale pointer to ${m[0]} (file does not exist next to the skill)`);
        }
      }
    }

    checkRefs(file, text, ROOT);

    // L004 human gate present
    const g = GATE[L.key];
    if (!g.any.test(text)) add('L004', 'error', file, 0, 'no human gate found (framework rule: every skill needs ≥1 gate)');
    else if (!(text.match(g.strong) || []).length) add('L004', 'warn', file, 0, `no canonical bold wait marker (e.g. ${L.key === 'vi' ? '**Chờ confirm.**' : L.key === 'en' ? '**Wait for confirmation.**' : '**確認待ち。**'})`);

    // L009 language leakage
    if (L.key === 'ja' && jaRatio(text) < 0.35) add('L009', 'warn', file, 0, `JA file looks mostly untranslated (ja-script ratio ${jaRatio(text).toFixed(2)})`);
    if (L.key === 'en') {
      const vn = (stripCode(text).match(VN_DIACRITICS) || []).length;
      if (vn > 40) add('L009', 'warn', file, 0, `EN file contains ${vn} Vietnamese diacritic chars — partially untranslated?`);
    }
    // L025 Claude multi-choice gates must use AskUserQuestion, not a markdown option table
    // (CLAUDE.md Gate Patterns). OpenCode uses question() and is out of scope.
    if (label === 'claude') {
      const body = stripCode(text);
      const tbl = /^\|\s*\|\s*(Lựa chọn|Option|選択|選択肢)\s*\|/m;
      const inFence = /^\|\s*\|\s*(Lựa chọn|Option|選択|選択肢)\s*\|/m.test(text) && !/AskUserQuestion/.test(text);
      if (tbl.test(body) || inFence) add('L025', 'warn', file, 0, 'multi-choice gate rendered as a markdown option table — use AskUserQuestion (CLAUDE.md Gate Patterns)');
    }
    // L011 size budget (Agent Skills guidance: keep SKILL.md < 500 lines)
    if (lines(text) > 500) add('L011', 'error', file, 0, `${lines(text)} lines (> 500) — move detail into referenced files`);
  }

  // L005 / L006 cross-language parity
  const present = LANGS.filter((L) => variants[L.key]);
  const gateCounts = present.map((L) => (variants[L.key].text.match(GATE[L.key].strong) || []).length);
  if (present.length > 1 && Math.max(...gateCounts) - Math.min(...gateCounts) > 1) {
    add('L005', 'warn', variants[present[0].key].file, 0, `gate count drift across languages: ${present.map((L, i) => `${L.key}=${gateCounts[i]}`).join(' ')}`);
  }
  const hs = present.map((L) => h2count(variants[L.key].text));
  if (present.length > 1 && Math.min(...hs) < 0.7 * Math.max(...hs)) {
    add('L006', 'warn', variants[present[0].key].file, 0, `heading structure drift: ${present.map((L, i) => `${L.key}=${hs[i]}`).join(' ')}`);
  }
}

// ---------------------------------------------------------------- Claude source tree
const claudeDir = path.join(ROOT, '.claude', 'skills');
const skills = fs.readdirSync(claudeDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
const descriptions = [];

for (const s of skills) {
  const variants = {};
  for (const L of LANGS) {
    const f = path.join(claudeDir, s, L.claude);
    if (fs.existsSync(f)) variants[L.key] = { file: f, text: read(f) };
    else add('L007', 'error', f, 0, `missing ${L.key} variant`);
  }
  for (const L of LANGS) {
    const v = variants[L.key];
    if (!v) continue;
    const fm = frontmatter(v.text);
    if (!fm) { add('L007', 'error', v.file, 1, 'missing frontmatter'); continue; }
    if (fm.name !== s) add('L007', 'error', v.file, 2, `name '${fm.name}' != folder '${s}'`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) || s.length > 64) add('L007', 'error', v.file, 2, 'name must be kebab-case ≤64 chars (Agent Skills spec)');
    for (const k of fm.keys) if (!SPEC_KEYS.has(k)) add('L007', 'error', v.file, 1, `top-level key '${k}' is not in the Agent Skills spec — put ADLC flags under metadata:`);
    if (!fm.description) add('L007', 'error', v.file, 3, 'missing description');
    else {
      if (fm.description.length > 1024) add('L007', 'error', v.file, 3, `description ${fm.description.length} chars > 1024 (Agent Skills spec)`);
      if (!fm.description.includes('/' + s)) add('L007', 'warn', v.file, 3, `description does not mention /${s}`);
      descriptions.push({ skill: s, lang: L.key, file: v.file, description: fm.description });
    }
  }
  checkVariantSet('claude', variants, { leafName: s.split('-').slice(1).join('-') });

  // L008 trigger prompt coverage
  for (const L of LANGS) {
    const p = path.join(ROOT, 'tests', 'skill-triggering', 'prompts', s + L.prompt);
    if (!fs.existsSync(p) || !read(p).trim()) add('L008', 'error', p, 0, `missing trigger prompt for ${s} (${L.key})`);
  }
}

// L010 trigger-phrase collisions between different skills (same language)
const phraseOwners = new Map();
for (const d of descriptions) {
  const phrases = [...d.description.matchAll(/["“「]([^"”」]{3,60})["”」]/g)].map((m) => m[1].trim().toLowerCase());
  for (const p of new Set(phrases)) {
    const k = d.lang + '|' + p;
    if (!phraseOwners.has(k)) phraseOwners.set(k, []);
    phraseOwners.get(k).push(d);
  }
}
for (const [k, owners] of phraseOwners) {
  const uniq = [...new Set(owners.map((o) => o.skill))];
  if (uniq.length > 1) add('L010', 'warn', owners[0].file, 3, `trigger phrase "${k.split('|')[1]}" (${k.split('|')[0]}) shared by: ${uniq.join(', ')}`);
}

// ---------------------------------------------------------------- OpenCode source tree
const ocDir = path.join(ROOT, '.opencode', 'skills');
if (fs.existsSync(ocDir)) {
  for (const role of fs.readdirSync(ocDir, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    const roleDir = path.join(ocDir, role.name);
    const stems = new Set(fs.readdirSync(roleDir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.(en|ja)\.md$/, '').replace(/\.md$/, '')));
    for (const stem of stems) {
      const variants = {};
      for (const L of LANGS) {
        const f = path.join(roleDir, stem + L.oc);
        if (fs.existsSync(f)) variants[L.key] = { file: f, text: read(f) };
      }
      checkVariantSet('opencode', variants, { leafName: null });
    }
  }
}

// ---------------------------------------------------------------- Agents & templates refs
for (const dir of ['agents', 'templates', 'assets', path.join('docs', 'workflows')]) {
  const d = path.join(ROOT, dir);
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.md'))) checkRefs(path.join(d, f), read(path.join(d, f)), ROOT);
}

// L026 agents are native subagents: name = filename, description, and a read-only tool allowlist.
// The allowlist is the enforcement ("read-only" in the prompt is not). Writing is the orchestrator's job.
const AGENT_TOOLS_ALLOWED = new Set(['Read', 'Grep', 'Glob']);
for (const f of fs.readdirSync(path.join(ROOT, 'agents')).filter((x) => x.endsWith('.md'))) {
  const file = path.join(ROOT, 'agents', f);
  const fmText = (read(file).match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const name = (fmText.match(/^name:\s*(.+)$/m) || [])[1];
  const tools = (fmText.match(/^tools:\s*(.+)$/m) || [])[1];
  if (name !== f.replace(/\.md$/, '')) add('L026', 'error', file, 0, `frontmatter name: must equal "${f.replace(/\.md$/, '')}" (Claude Code subagent id)`);
  if (!/^description:/m.test(fmText)) add('L026', 'error', file, 0, 'missing description: (required for a Claude Code subagent)');
  if (!tools) add('L026', 'error', file, 0, 'missing tools: allowlist — without it the subagent inherits every tool, including Write/Bash');
  else {
    const extra = tools.split(',').map((t) => t.trim()).filter((t) => t && !AGENT_TOOLS_ALLOWED.has(t));
    if (extra.length) add('L026', 'error', file, 0, `tools: allows ${extra.join(', ')} — ADLC agents are read-only (Read, Grep, Glob)`);
  }
}

// ---------------------------------------------------------------- Installer output matrix
if (flag('--install')) {
  const matrix = [
    { platform: 'claude', flag: null, lang: 'vi' },
    { platform: 'claude', flag: null, lang: 'en' },
    { platform: 'claude', flag: null, lang: 'ja' },
    { platform: 'claude', flag: null, lang: 'all' },
    { platform: 'codex', flag: '--codex', lang: 'ja' },
    { platform: 'copilot', flag: '--copilot', lang: 'en' },
    { platform: 'cursor', flag: '--cursor', lang: 'ja' },
    { platform: 'opencode', flag: '--opencode', lang: 'ja' },
  ];
  for (const m of matrix) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `adlc-eval-${m.platform}-${m.lang}-`));
    const args = [path.join(ROOT, 'bin', 'install.js'), '--yes', '--lang', m.lang];
    if (m.flag) args.push(m.flag);
    const tag = `install:${m.platform}/${m.lang}`;
    try {
      execFileSync(process.execPath, args, { cwd: dir, stdio: 'pipe', timeout: 120000, env: { ...process.env, CI: '1' } });
    } catch (e) {
      add('L020', 'error', null, 0, `${tag} installer failed: ${(e.stderr || e.message).toString().slice(0, 300)}`);
      continue;
    }
    const files = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(md|mdc)$/.test(e.name)) files.push(p); } };
    const skillRoot = { claude: '.claude/skills', codex: '.agents/skills', copilot: '.github/skills', cursor: '.cursor/rules', opencode: '.opencode/skills' }[m.platform];
    if (!fs.existsSync(path.join(dir, skillRoot))) { add('L020', 'error', null, 0, `${tag}: ${skillRoot} not created`); continue; }
    walk(path.join(dir, skillRoot));
    const skillFiles = files.filter((f) => /SKILL\.md$|\.mdc$/.test(f) || m.platform === 'opencode');
    let stubs = 0, dead = 0, wrongLang = 0;
    for (const f of skillFiles) {
      const t = read(f);
      if (STUB_MARKERS.some((re) => re.test(t))) { stubs++; add('L021', 'error', null, 0, `${tag}: user receives stub skill ${path.relative(dir, f).replace(/\\/g, '/')}`); }
      if (m.lang === 'ja' && jaRatio(t) < 0.35 && !/references[\\/]/.test(f)) { wrongLang++; add('L023', 'warn', null, 0, `${tag}: ${path.relative(dir, f).replace(/\\/g, '/')} is not Japanese (ratio ${jaRatio(t).toFixed(2)})`); }
      // Refs must resolve inside the installed project (templates/agents/assets/docs filtered per lang).
      let mm; PATH_RE.lastIndex = 0; const seen = new Set();
      while ((mm = PATH_RE.exec(t))) {
        const ref = mm[1].replace(/[.,:;)]+$/, '');
        if (PLACEHOLDER.test(ref) || seen.has(ref)) continue; seen.add(ref);
        if (!(['templates/', 'agents/', 'assets/', 'docs/workflows/'].some((p) => ref.startsWith(p)) || (CHECKED_DOC_FILES.test(ref) && !OUTPUT_DOC_FILES.has(ref)))) continue;
        if (!fs.existsSync(path.join(dir, ref)) && !fs.existsSync(path.join(path.dirname(f), ref))) {
          dead++; add('L022', 'error', null, 0, `${tag}: ${path.relative(dir, f).replace(/\\/g, '/')} → ${ref} not installed`);
        }
      }
    }
    // L024 explicit-only skills must get the host's no-auto-invoke switch.
    const explicitSkills = fs.readdirSync(path.join(ROOT, '.claude', 'skills')).filter((n) => isExplicitOnly(read(path.join(ROOT, '.claude', 'skills', n, 'SKILL.md'))));
    let policyMiss = 0;
    for (const n of explicitSkills) {
      if (m.platform === 'claude') {
        for (const folder of m.lang === 'all' ? [n, n + '-en', n + '-ja'] : [n]) {
          const f = path.join(dir, skillRoot, folder, 'SKILL.md');
          if (!fs.existsSync(f) || !/^disable-model-invocation:\s*true\s*$/m.test(read(f))) { policyMiss++; add('L024', 'error', null, 0, `${tag}: ${folder} missing disable-model-invocation: true`); }
        }
      } else if (m.platform === 'codex' || m.platform === 'copilot') {
        const y = path.join(dir, skillRoot, n, 'agents', 'openai.yaml');
        if (!fs.existsSync(y) || !/allow_implicit_invocation:\s*false/.test(read(y))) { policyMiss++; add('L024', 'error', null, 0, `${tag}: ${n} missing agents/openai.yaml allow_implicit_invocation: false`); }
      }
    }
    // L027 Claude installs: subagents present, Ask First guard registered and valid, framework-dev section stripped.
    let guardMiss = 0;
    if (m.platform === 'claude') {
      const want = fs.readdirSync(path.join(ROOT, 'agents')).filter((x) => x.endsWith('.md')).length;
      const subDir = path.join(dir, '.claude', 'agents');
      const got = fs.existsSync(subDir) ? fs.readdirSync(subDir).filter((x) => x.endsWith('.md')).length : 0;
      if (!m.flag && got !== want) { guardMiss++; add('L027', 'error', null, 0, `${tag}: .claude/agents has ${got} subagents, expected ${want}`); }
      const st = path.join(dir, '.claude', 'settings.json');
      if (!fs.existsSync(st) || !read(st).includes('adlc-guard.js')) { guardMiss++; add('L027', 'error', null, 0, `${tag}: Ask First guard hook not registered in .claude/settings.json`); }
      try { execFileSync(process.execPath, [path.join(dir, '.claude', 'hooks', 'adlc-guard.js'), '--check'], { cwd: dir, stdio: 'pipe', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } }); }
      catch (e) { guardMiss++; add('L027', 'error', null, 0, `${tag}: adlc-guard --check failed: ${(e.stderr || e.message).toString().slice(0, 200)}`); }
      const cm = path.join(dir, 'CLAUDE.md');
      if (fs.existsSync(cm) && /Developing This Framework/.test(read(cm))) { guardMiss++; add('L027', 'error', null, 0, `${tag}: installed CLAUDE.md still contains the framework-dev section`); }
    }
    if (m.platform === 'codex' || m.platform === 'copilot') {
      try { execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'validate-codex-skills.js'), path.join(dir, skillRoot)], { stdio: 'pipe' }); }
      catch (e) { add('L020', 'error', null, 0, `${tag}: validate-codex-skills failed: ${(e.stdout || e.stderr || e.message).toString().slice(0, 300)}`); }
    }
    if (!flag('--json')) console.log(`  ${tag.padEnd(26)} ${String(skillFiles.length).padStart(3)} skill files, stubs=${stubs}, dead-refs=${dead}, non-ja=${wrongLang}, policy-miss=${policyMiss}${m.platform === 'claude' ? `, guard-miss=${guardMiss}` : ''}`);
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) { /* temp cleanup best-effort */ }
  }
}

// ---------------------------------------------------------------- Report
const errors = findings.filter((f) => f.severity === 'error');
const warns = findings.filter((f) => f.severity === 'warn');
if (flag('--json')) {
  process.stdout.write(JSON.stringify({ skills: skills.length, errors: errors.length, warnings: warns.length, findings }, null, 2) + '\n');
} else {
  const byRule = {};
  for (const f of findings) (byRule[f.rule + ' ' + f.severity] = byRule[f.rule + ' ' + f.severity] || []).push(f);
  for (const k of Object.keys(byRule).sort()) {
    const list = byRule[k];
    console.log(`\n${k.includes('error') ? '✖' : '⚠'} ${k} (${list.length})`);
    for (const f of list.slice(0, flag('--all') ? Infinity : 15)) console.log(`   ${f.file}${f.line ? ':' + f.line : ''}  ${f.msg}`);
    if (list.length > 15 && !flag('--all')) console.log(`   … ${list.length - 15} more (use --all)`);
  }
  console.log(`\nADLC lint: ${skills.length} skills · ${errors.length} error(s) · ${warns.length} warning(s)`);
}
process.exit(errors.length || (flag('--strict') && warns.length) ? 1 : 0);
