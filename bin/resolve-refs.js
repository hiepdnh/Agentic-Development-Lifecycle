// Post-install reference resolver.
//
// Skills reference framework files by repo path (templates/adr.en.md, assets/ask-first-gates.md,
// docs/agent-harness.md, ...). After a single-language install those paths can dangle because:
//   (a) the installer renames `<x>.<lang>.md` → `<x>.md` for the chosen --lang, or
//   (b) the referenced file was never installed (filtered out by --lang, --lite, or not in any copy step).
//
// resolveInstalledRefs() walks the installed files and, for each dangling reference:
//   1. if the installer renamed it (suffix == installed lang) and `<x>.md` exists → rewrite the reference;
//   2. else if the file exists in the framework source → copy it into the target ("vendor");
//   3. else leave it (scripts/eval/lint.js --install reports it as L022).
// Idempotent: running it again changes nothing. Only rewrites path text, never other content.

const fs = require('fs');
const path = require('path');

const PATH_RE = /(^|[\s`'"(\[|])((?:templates|agents|assets|docs)\/[A-Za-z0-9_\-./]+\.(?:md|html))/g;
const PLACEHOLDER = /[\[\]<>{}*]|XXX|TASK-|\.\.\//;
// Locations skills WRITE to at runtime — never vendor/rewrite these.
const OUTPUT_PREFIXES = ['docs/tasks/', 'docs/baseline/', 'docs/screens/', 'docs/api/', 'docs/decisions/', 'docs/handover/', 'docs/releases/', 'docs/maintenance/', 'docs/dashboard'];
const OUTPUT_FILES = new Set(['docs/improvement-backlog.md', 'docs/validation-matrix.md']);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  if (fs.statSync(dir).isFile()) { if (/\.(md|mdc)$/.test(dir)) out.push(dir); return out; }
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(md|mdc)$/.test(e.name)) out.push(p);
  }
  return out;
}

/**
 * @param {object} o
 * @param {string} o.src    framework source root
 * @param {string} o.dst    target project root
 * @param {string[]} o.roots target-relative dirs whose files should be scanned (e.g. '.claude/skills', 'agents')
 * @param {string} o.lang   installed language: vi | en | ja | all
 * @returns {{rewritten:number, vendored:number, unresolved:string[]}}
 */
function resolveInstalledRefs({ src, dst, roots, lang }) {
  const stats = { rewritten: 0, vendored: 0, unresolved: [] };
  const vendor = (ref) => {
    const from = path.join(src, ref);
    if (!fs.existsSync(from) || !fs.statSync(from).isFile()) return false;
    const to = path.join(dst, ref);
    if (!fs.existsSync(to)) {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
      stats.vendored++;
    }
    return true;
  };

  // Vendored files can themselves reference other files — iterate until no new files appear.
  const scanned = new Set();
  let queue = roots.flatMap((r) => walk(path.join(dst, r)));
  while (queue.length) {
    const next = [];
    for (const file of queue) {
      if (scanned.has(file)) continue;
      scanned.add(file);
      const text = fs.readFileSync(file, 'utf8');
      let changed = false;
      const updated = text.replace(PATH_RE, (whole, pre, ref) => {
        const clean = ref.replace(/[.,:;)]+$/, '');
        const tail = ref.slice(clean.length);
        if (PLACEHOLDER.test(clean) || OUTPUT_FILES.has(clean) || OUTPUT_PREFIXES.some((p) => clean.startsWith(p))) return whole;
        if (fs.existsSync(path.join(dst, clean))) return whole;
        // (1) renamed by --lang: only strip the suffix of the language that was installed
        const m = clean.match(/^(.*)\.(en|ja)\.(md|html)$/);
        if (m && m[2] === lang && fs.existsSync(path.join(dst, `${m[1]}.${m[3]}`))) {
          changed = true; stats.rewritten++;
          return `${pre}${m[1]}.${m[3]}${tail}`;
        }
        // (2) vendor from framework source
        if (vendor(clean)) { next.push(path.join(dst, clean)); return whole; }
        stats.unresolved.push(`${path.relative(dst, file).replace(/\\/g, '/')} → ${clean}`);
        return whole;
      });
      if (changed) fs.writeFileSync(file, updated);
    }
    queue = next;
  }
  return stats;
}

module.exports = { resolveInstalledRefs };
