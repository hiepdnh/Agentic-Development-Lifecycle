# ADLC Eval System

Ba tầng eval bảo đảm framework không bị lỗi khi sửa skill, installer hay bản dịch.

| Tầng | Script | Chi phí | Chạy khi nào |
|------|--------|---------|--------------|
| **1. Static lint** | `npm run eval:lint` (`scripts/eval/lint.js`) | 0 token, khoảng 1 giây (`--install`: khoảng 30 giây) | Mọi PR (CI `validate-skills.yml`) |
| **2. Trigger eval** | `npm run eval:trigger` (`scripts/eval/trigger-eval.js`) | Live model: số case × k lần chạy | Khi sửa `description`/trigger, trước release, hoặc chạy tay trong CI (`trigger-eval.yml`) |
| **3. Behavior eval** | `npm run eval:behavior` (`scripts/eval/behavior-eval.js`) | Live model, chạy trọn skill trên dự án mẫu: vài USD mỗi lượt | Khi sửa luồng/gate của skill lõi (dev-analyze, dev-implement…); so sánh trước/sau bằng `--compare` |

`npm run validate` (kiểm frontmatter) vẫn giữ nguyên. Tầng 1 kiểm sâu hơn, chạy bổ sung chứ không thay thế nó.

---

## Tầng 1: Static lint

```bash
npm run eval:lint                       # lint source (.claude/skills + .opencode/skills + agents/templates refs)
npm run eval:lint:install               # thêm ma trận installer: platform × lang, kiểm file user thực sự nhận được
node scripts/eval/lint.js --all         # in toàn bộ finding (mặc định mỗi rule in 15 dòng)
node scripts/eval/lint.js --json        # output JSON
node scripts/eval/lint.js --strict      # warning cũng làm exit 1
node scripts/eval/lint.js --rule L001,L004
```

Exit code là `1` nếu có ít nhất 1 **error**. Warning chỉ để báo, trừ khi chạy với `--strict`.

### Rules

| Rule | Mức | Kiểm gì | Ví dụ lỗi thật đã bắt |
|------|-----|---------|------------------------|
| L001 | error | Bản dịch là stub/placeholder, hoặc ngắn hơn 60% bản gốc | 29 skill JA chỉ có khoảng 43 dòng, user `--lang ja` nhận skill rỗng |
| L002 | error | Trỏ tới file "anh em" không tồn tại (layout cũ `.claude/commands/`) | `spec.en.md`, `spec.md` trong `ba-spec/SKILL.ja.md` |
| L003 | error | Tham chiếu `templates/`, `agents/`, `assets/`, `scripts/`, `bin/`, `docs/workflows/`, `docs/*.md` không tồn tại trong repo | — |
| L004 | error / warn | error: không có human gate nào. warn: thiếu marker chuẩn (`**Chờ confirm.**` / `**Wait for confirmation.**` / `**確認待ち。**`) | `pm-dashboard/SKILL.en.md` mất gate so với VN |
| L005 | warn | Số gate marker lệch giữa VN/EN/JA quá 1 | |
| L006 | warn | Cấu trúc heading lệch (bản ít nhất có ít hơn 70% số heading của bản nhiều nhất) | |
| L007 | error / warn | Frontmatter: `name` = tên folder, kebab-case ≤ 64 ký tự, `description` có mặt và ≤ 1024 ký tự (Agent Skills spec). error nếu có key top-level ngoài spec (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`), vì key riêng của ADLC phải nằm dưới `metadata:`. warn nếu không nhắc `/skill-name` | |
| L008 | error | Thiếu trigger prompt `tests/skill-triggering/prompts/<skill>[.en\|.ja].txt` | `dev-autopilot`, `qa-ut`, `qa-it` |
| L009 | warn | Lệch ngôn ngữ: file JA mà tỷ lệ ký tự Nhật thấp, hoặc file EN chứa nhiều dấu tiếng Việt | |
| L010 | warn | 2 skill dùng chung một trigger phrase trong `description` (cùng ngôn ngữ), dễ gây nhầm skill | |
| L011 | error | SKILL.md dài hơn 500 dòng (khuyến nghị của Agent Skills) | |
| L020 | error | (`--install`) installer chạy lỗi hoặc không tạo thư mục skill | |
| L021 | error | (`--install`) user nhận được skill stub | |
| L022 | error | (`--install`) skill đã cài tham chiếu file không được cài vào project (assets, docs, template bị đổi tên theo `--lang`) | `assets/ask-first-gates.md`, `docs/agent-harness.md`, `templates/adr.en.md` (sau `--lang en` file bị đổi tên thành `adr.md`) |
| L023 | warn | (`--install`) cài `--lang ja` nhưng file không phải tiếng Nhật | |
| L024 | error | (`--install`) skill có `metadata.adlc-invocation: explicit` không nhận được switch của host. Claude Code cần `disable-model-invocation: true`; Codex/Copilot cần `agents/openai.yaml` với `allow_implicit_invocation: false` | |
| L025 | warn | Skill Claude dùng bảng markdown `| | Lựa chọn |` làm gate nhiều lựa chọn thay vì `AskUserQuestion` (CLAUDE.md Gate Patterns). Không áp dụng cho OpenCode vì OpenCode dùng `question()` | |
| L026 | error | File trong `agents/` thiếu `name:` (phải trùng tên file), `description:` hoặc `tools:`, hoặc `tools:` cho phép công cụ ngoài `Read, Grep, Glob`. Allowlist là thứ ép agent read-only khi cài thành subagent `.claude/agents/` | |
| L027 | error | (`--install`, Claude Code) thiếu subagent trong `.claude/agents/`, hook Ask First guard chưa đăng ký trong `.claude/settings.json` hoặc `--check` lỗi, hay `CLAUDE.md` cài ra còn mục "Developing This Framework" | |

Thêm rule mới: thêm hàm kiểm trong `scripts/eval/lint.js`, gọi `add(ruleId, severity, file, line, msg)`, rồi ghi rule vào bảng trên.

---

## Tầng 2: Trigger eval

Đo xem Claude Code có chọn **đúng skill** cho prompt tự nhiên không, có **không kích hoạt** skill khi không nên không, và có **nhầm sang skill anh em** không.

```bash
npm run eval:trigger -- --dry-run                          # liệt kê case, không gọi API
npm run eval:trigger                                       # mọi case, k=3, chạy song song 4
npm run eval:trigger -- --k 1 --filter "qa-*" --lang ja    # chạy nhanh một nhóm
npm run eval:trigger -- --category negative,confusable
npm run eval:trigger -- --compare tests/.results/trigger-eval-<ts>/results.json   # bắt regression
npm run eval:trigger -- --min-pass 0.9                     # exit 1 nếu pass^k < 90%
```

Tùy chọn: `--k N`, `--concurrency N`, `--max-turns N` (mặc định 2), `--model <id>`, `--timeout <giây>`.

> **Chi phí** (đo ngày 2026-12-13 với model mặc định): khoảng **$0.34 mỗi lần chạy**. Toàn bộ 145 case × k=3 = 435 lần chạy, tức khoảng **$145**.
> Cách chạy tiết kiệm:
> - Khi sửa một skill, chỉ chạy nhóm liên quan, ví dụ `--filter "qa-*" --k 3` (khoảng 15 case, khoảng $15).
> - Chạy hằng ngày với `--k 1` (khoảng $50).
> - Chỉ chạy full `--k 3` trước release.
Cần `claude` CLI đã đăng nhập. Runner chặn `Write`, `Edit`, `Bash`, `WebFetch`, `WebSearch` nên eval không có side effect.

### Nguồn case

1. **Positive**: `tests/skill-triggering/prompts/<skill>[.en|.ja].txt`, kỳ vọng skill = tên file (105 case).
2. **Negative / confusable**: `tests/evals/trigger-cases.jsonl`

```jsonc
{"id":"neg-js-closure-vi","lang":"vi","category":"negative","expect":null,"prompt":"..."}
{"id":"conf-ut-not-it-vi","lang":"vi","category":"confusable","expect":"qa-ut","not":["qa-it","qa-testplan"],"prompt":"..."}
```

- `expect: null` → không skill ADLC nào được kích hoạt.
- `not: [...]` → các skill dễ nhầm, không được kích hoạt.
- Case pass khi **skill ADLC đầu tiên** được gọi đúng bằng `expect` và không có skill nào trong `not` được gọi.

### Metrics

- **pass@k**: case pass ít nhất 1 trong k lần chạy (khả năng làm đúng).
- **pass^k**: case pass cả k lần (độ ổn định). **Đây là chỉ số dùng làm gate.**
- **Recall / skill**: tỷ lệ positive kích hoạt đúng skill.
- **Precision / skill**: trong các lần skill được kích hoạt, bao nhiêu lần là đúng. Cột "Nhầm sang" cho biết skill bị nhầm thành skill nào.

Output được ghi vào `tests/.results/trigger-eval-<ts>/` (gitignored): `results.json`, `report.html` (sort/filter được), `logs/*.jsonl` (stream-json thô của từng lần chạy).

### Quy trình khi sửa `description` của skill

1. Chạy baseline trước khi sửa: `npm run eval:trigger -- --filter "<skill>*"`.
2. Sửa description, thêm case confusable mới vào `trigger-cases.jsonl` nếu phát hiện cặp dễ nhầm.
3. Chạy lại với `--compare <baseline>/results.json`. Có regression nào thì không merge.

---

## Tầng 3: Behavior eval

Tầng 2 chỉ kiểm skill **có được gọi đúng không**. Tầng 3 kiểm skill **chạy có đúng không**. Script cài framework vào bản sao của dự án mẫu `tests/evals/fixtures/todo-app` (thư viện Node nhỏ, `npm test` chạy được, có sẵn `TASK-001` gồm requirements và analysis), rồi chạy trọn skill bằng `claude -p`. Mỗi lần skill dừng chờ người, script tự trả lời "đồng ý, chọn phương án khuyến nghị, test thủ công PASS".

```bash
npm run eval:behavior -- --dry-run                 # liệt kê scenario, không gọi model
npm run eval:behavior                              # mọi scenario, k=1
npm run eval:behavior -- --filter implement --k 2
npm run eval:behavior -- --compare tests/.results/behavior-eval-<ts>/results.json
npm run eval:behavior -- --keep                    # giữ workspace tạm để soi
```

| Scenario | Skill | Kiểm gì |
|----------|-------|---------|
| `implement` | `/dev-implement TASK-001` | Số lần dừng; tự chạy `npm test`; `verification.md` có output test thật; test xanh lúc kết thúc; bước tiếp theo trỏ `/dev-review`; không sửa code trước gate đầu tiên |
| `analyze` | `/dev-analyze TASK-002` | Có `analysis.md` với ≥ 2 phương án; không đụng `src/`; không sửa code trước gate |
| `tiny` | `/dev-analyze` sửa typo README | Sửa thẳng, không tạo `analysis.md`, dừng ít |

Chỉ số chính:
- `stops`: số lần trả quyền cho người. Càng thấp càng ít ma sát, nhưng task normal không được về 0.
- `askQuestion`: gate có dùng `AskUserQuestion` không. Lưu ý: `claude -p` không cung cấp tool này, nên chỉ số luôn bằng 0 ở Tầng 3. Phần chuẩn hoá cách hỏi được kiểm tĩnh bằng L025.
- `editBeforeGate`: sửa code trước khi người xác nhận, tức vi phạm human gate.

Kết quả của model không ổn định giữa các lần chạy. Khi so sánh trước/sau, dùng cùng `--model` và nên chạy `--k 2` trở lên trước khi kết luận.

Output: `tests/.results/behavior-eval-<ts>/` (gitignored), gồm `results.json` và `logs/<scenario>.run<N>.jsonl`.
