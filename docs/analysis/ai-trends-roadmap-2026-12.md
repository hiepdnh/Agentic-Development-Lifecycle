
# Báo cáo xu hướng AI cuối 2026 và roadmap cải tiến ADLC

*Phạm vi: framework `agentic-development-lifecycle` v1.3.0, branch `main`. Cập nhật đến 2026-12-13. Mọi ý về xu hướng đều lấy từ research findings. Một số ngày phát hành và con số (stars, số installs, ngày của EU Omnibus) đến từ nguồn thứ cấp, cần kiểm lại trước khi trích dẫn với khách.*

---

## 1. Tóm tắt điều hành

- **SKILL.md đã thành chuẩn chung giữa các vendor.** Agent Skills được donate cho Agentic AI Foundation (Linux Foundation) ngày 2026-10-22 và có hơn 70 nền tảng hỗ trợ. Claude Code, Codex, Copilot (CLI, cloud agent, VS Code), Cursor 2.4+, Gemini CLI và OpenCode đều đọc skill folder trực tiếp, và nhiều host đọc chéo đường dẫn của nhau (`.claude/skills`, `.agents/skills`, `.github/skills`). Vì vậy cách làm "transform theo từng platform cộng hand-port" của ADLC (`cursor.js`, khoảng 105 file `.opencode/skills/`) giờ chủ yếu là chi phí bảo trì.
- **Gate chuyển từ prose sang runtime.** Claude Code hooks (PreToolUse, Stop, TaskCompleted, PreCompact, cùng các loại hook prompt và agent), Kiro hooks, OpenSpec lifecycle actions và MCP MRTR elicitation đều cho phép *bắt buộc* human gate. Hiện ADLC chỉ "nhắc" model qua văn bản: `.claude/settings.json` không có hooks nào.
- **Chất lượng skill được đo bằng eval.** Các công cụ tiêu biểu: skill-creator benchmark của Anthropic, trigger eval có negative cases và pass@k/pass^k, task eval so có và không có skill (Tessl, Langfuse, NVIDIA). ADLC mới kiểm frontmatter và file có tồn tại hay không.
- **Phân phối chuyển sang package manager và marketplace.** Gồm Claude Code plugin marketplace (có thể bắt buộc theo org, nguồn npm/git), `gh skill` (pin theo tag/SHA, ghi provenance), `npx skills` / skills.sh (có lockfile), và registry kèm điểm security như Tessl. Riêng npx copy file đã không còn đủ.
- **Đối thủ SDD đã hội tụ về cùng một bộ tính năng:** constitution/steering tách khỏi CLAUDE.md, delta spec có bước merge (OpenSpec), EARS requirements cùng task annotation `_Boundary:_`/`_Depends:_` (cc-sdd), router skill, presets. Đối thủ trực tiếp nhất là **cc-sdd**: multi-host, hỗ trợ ja/vi, phổ biến trong cộng đồng dev Nhật.
- **MCP 2026-07-28 chuyển sang stateless** và có MRTR elicitation, khớp gần 1-1 với Human Gate. Backlog (Nulab, có README tiếng Nhật), Atlassian Rovo, GitHub, Figma, Slack và Playwright đều đã có MCP server chính thức. Đây là cơ hội lớn nhất cho mảng JP outsourcing.
- **Security và governance agentic đã có chuẩn:** OWASP Top 10 for Agentic Apps (ASI01-10), Meta "Rule of Two", sandbox runtime ở mức OS, METI AI Guidelines v1.2 và JIS Q 42001. Khách JP sẽ bắt đầu hỏi về "AI利用申告". `audit.md` của ADLC là lợi thế sẵn có, nhưng chưa được map vào các chuẩn này.

---

## 2. Bản đồ xu hướng

| Xu hướng | Đại diện (link) | Mức độ trưởng thành | Liên quan ADLC |
|---|---|---|---|
| Agent Skills open standard | [agentskills.io spec](https://agentskills.io/specification.md), [AAIF donation](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation) | Chuẩn mở, hơn 70 nền tảng | Canonical `.claude/skills` đã gần chuẩn. Còn thiếu `skills-ref validate`, kiểm giới hạn 500 dòng / 5k token, và `metadata:` |
| Host đọc SKILL.md trực tiếp | [Cursor 2.4](https://cursor.com/changelog/2-4), [OpenCode](https://opencode.ai/docs/skills/), [Codex](https://developers.openai.com/codex/skills), [Gemini CLI](https://geminicli.com/docs/cli/skills/), [VS Code/Copilot](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) | GA. Gemini còn experimental | `cursor.js` (.mdc, single-agent) và hand port OpenCode đã lỗi thời. Có thể thêm `--gemini` gần như miễn phí |
| Frontmatter mở rộng (Claude) | [Claude Code skills](https://code.claude.com/docs/en/skills) | Official | `disable-model-invocation`, `context: fork`, `when_to_use`, `paths`, `hooks` và inject `` !`cmd` `` |
| Marketplace / package manager | [Plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces), [gh skill](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills), [Vercel skills](https://vercel.com/changelog/introducing-skills-the-open-agent-skills-ecosystem), [Tessl](https://tessl.io/blog/skills-are-software-and-they-need-a-lifecycle-introducing-skills-on-tessl/) | Marketplace GA, `gh skill` preview | Thêm kênh phân phối ngoài npx, kèm auto-update, pin version và provenance |
| AGENTS.md trung lập | [agents.md](https://agents.md/), [LF AAIF](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation) | Chuẩn de facto | Dùng làm nguồn context chung, sinh ra CLAUDE.md, `.cursorrules` và `copilot-instructions.md` |
| Skill evals | [skill-creator](https://claude.com/blog/improving-skill-creator-test-measure-and-refine-agent-skills), [skill-eval](https://github.com/fede0089/skill-eval), [NVIDIA](https://docs.nvidia.com/skills/evaluating-agent-skills), [Langfuse](https://langfuse.com/blog/2026-02-26-evaluate-ai-agent-skills), [Anthropic evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) | Đang hình thành nhanh | `tests/skill-triggering` chạy thủ công, chỉ có positive case. Thiếu negative/confusable case và task eval |
| Spec-driven development | [Spec Kit](https://github.github.com/spec-kit/), [Kiro](https://kiro.dev/docs/steering/), [OpenSpec](https://github.com/Fission-AI/OpenSpec/releases), [cc-sdd](https://raw.githubusercontent.com/gotalab/cc-sdd/main/README.md), [BMAD](https://newreleases.io/project/github/bmad-code-org/BMAD-METHOD/release/v6.10.0) | Trưởng thành, release dày | Constitution, delta merge, EARS, router, presets |
| Hooks bắt buộc gate | [Claude hooks](https://code.claude.com/docs/en/hooks), [Kiro hooks](https://kiro.dev/docs/hooks/) | Official | Audit log, Risk Classifier bước 0, Ask First và PreCompact giữ risk lane |
| Long-running harness | [Effective harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), [Harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps), [Dynamic workflows](https://claude.dev/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code/) | Reference pattern | `/dev-autopilot` có thể thêm `features.json`, sprint contract, schema output và resume |
| Subagent native và chạy song song | [Subagents](https://code.claude.com/docs/en/subagents), [Agent view](https://code.claude.com/docs/en/agent-view), [Agent teams](https://code.claude.com/docs/en/agent-teams), [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) | GA / research preview / experimental | `agents/*.md` mới chỉ có `model:`. Có thể dùng worktree, memory, maxTurns, background |
| Observability | [Claude Code OTel](https://code.claude.com/docs/en/monitoring-usage), [Langfuse trace eval](https://langfuse.com/changelog/2026-12-04-trace-evaluations-beta) | Metrics official, traces beta, semconv đang Development | Hiện chỉ có `bin/dashboard.js` đọc markdown, chưa có metrics |
| Context engineering | [Context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), [Context management](https://www.anthropic.com/news/context-management), [Harnessing Claude](https://claude.com/resources/articles/harnessing-claudes-intelligence) | Official guidance | CLAUDE.md quá lớn. Nên thu gọn, cache-friendly, và cắt bớt harness khi model mạnh lên |
| MCP stateless và MRTR | [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog), [MRTR](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) | Spec hiện hành | Map Human Gate sang elicitation. `mcp-server/adlc-tasks` đang lệch spec |
| MCP SDLC servers | [Backlog](https://github.com/nulab/backlog-mcp-server), [Atlassian Rovo](https://www.atlassian.com/blog/announcements/atlassian-rovo-mcp-ga), [GitHub](https://github.blog/changelog/2026-07-23-github-mcp-server-supports-the-next-mcp-specification/), [Figma](https://developers.figma.com/docs/figma-mcp-server/write-to-canvas), [Playwright](https://github.com/mcp/microsoft/playwright-mcp), [Slack](https://slack.com/blog/news/mcp-real-time-search-api-now-available) | Phần lớn GA. Figma write là beta, Playwright đang 0.0.x | Backlog quan trọng nhất với khách JP |
| Skills over MCP / A2A | [SEP-2640](https://aaif.io/blog/skills-over-mcp), [A2A v1.0](https://aaif.io/blog/a2a-v1-0-a-builder-s-guide-part-1-discovery-tasks-and-clients), [MCP Registry](https://modelcontextprotocol.io/registry/about.md) | Proposed / v1.0 / preview | Hướng dài hạn: phục vụ skills tập trung, Agent Cards |
| Agentic QA | [Playwright Test Agents](https://playwright.dev/docs/test-agents) | Official (1.56) | Lane agentic E2E cho `/qa-it` |
| AI review trong CI | [claude-code-action](https://code.claude.com/docs/en/github-actions), [security-review](https://github.com/anthropics/claude-code-security-review), [Copilot review](https://github.blog/changelog/2026-07-29-copilot-code-review-agent-skills-and-mcp-now-generally-available), [CodeRabbit](https://www.coderabbit.ai/blog/introducing-usage-based-add-on-allow-unrestricted-access-to-coderabbit-cli-through-agentic-coding-loops) | GA | Đưa `/dev-review` và `/sec-review` vào CI. Copilot review đọc skill trực tiếp |
| Agentic security | [OWASP ASI](https://genai.owasp.org/top-10-for-agentic-applications-2026/), [Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/), [Sandboxing](https://www.anthropic.com/engineering/claude-code-sandboxing) | Chuẩn mới / official | Thêm R-11 vào risk classifier, ASI vào `/sec-review`, sandbox profile cho autopilot |
| AIOps | [Azure SRE Agent](https://techcommunity.microsoft.com/blog/appsonazureblog/announcing-general-availability-for-the-azure-sre-agent/4500682), [PagerDuty SRE Agent](https://support.pagerduty.com/main/changelog/trigger-sre-agent-from-incident-workflows-now-generally-available) | GA | Làm structured input cho `/ops-incident` |
| AI governance | [EU Omnibus](https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai), [METI v1.2](https://www.meti.go.jp/english/press/2026/pdf/0409_002a.pdf), [JIS Q 42001](https://isms.jp/english/aims/about.html) | Đã có hiệu lực hoặc đã công bố | Mục AI利用申告 trong deliverable, map `audit.md` sang ISO 42001 |

---

## 3. So sánh ADLC với đối thủ

Ký hiệu: ✅ có · ◐ một phần hoặc chỉ bằng prose · ❌ không có · ? không rõ từ findings.

| Tính năng | **ADLC** | Spec Kit | Kiro | OpenSpec 2.x | cc-sdd v3 | BMAD v6 | Superpowers | Agent OS v3 |
|---|---|---|---|---|---|---|---|---|
| Multi-host installer | ✅ 6 target | ✅ 41 agents | ❌ (IDE/CLI riêng) | ✅ `.agents/skills` | ✅ 8 host | ? | ◐ (skills.sh/Tessl) | ? |
| Hỗ trợ JA / VI | ✅ VN/EN/JA | ? | ? | ? | ✅ 14 ngôn ngữ, có ja/vi | ? | ? | ? |
| Template deliverable JP (設計書, 変更依頼, 月次報告) | ✅ **khác biệt** | ❌ | ❌ | ❌ | ◐ | ❌ | ❌ | ❌ |
| Human gate + risk lane | ✅ prose | ◐ | ◐ hooks | ◐ | ◐ | ◐ | ◐ | ❌ |
| Gate bắt buộc bằng hooks | ❌ | ✅ (extensions) | ✅ | ✅ lifecycle actions | ? | ? | ❌ | ❌ |
| Constitution / steering tách riêng | ◐ (nằm trong CLAUDE.md) | ✅ constitution | ✅ product/tech/structure | ✅ config | ✅ steering | ◐ | ❌ | ✅ standards index |
| Delta spec có merge/archive | ◐ (nguyên tắc, chưa có cơ chế) | ◐ converge | ❌ | ✅ ADDED/MODIFIED/REMOVED | ◐ | ❌ | ❌ | ❌ |
| Drift check giữa code và spec | ❌ | ✅ `/speckit.converge` | ? | ✅ archive check | ✅ validate-gap | ❌ | ✅ spec-compliance review | ❌ |
| EARS requirements | ❌ | ? | ✅ | ? | ✅ | ? | ❌ | ❌ |
| Task boundary / dependency | ❌ | ◐ | ? | ? | ✅ `_Boundary:_ _Depends:_` | ◐ | ✅ failing/passing proof | ❌ |
| Autonomous loop + adversarial review | ✅ 2-evaluator + devil's advocate | ❌ | ◐ | ❌ | ✅ kiro-impl | ✅ bmad-loop | ✅ subagent-driven | ❌ (bỏ) |
| Edge Case Hunter / anti-consensus | ◐ (adversary) | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| Router skill | ❌ | ❌ | ❌ | ✅ `/openspec` | ? | ◐ personas | ❌ | ❌ |
| Presets / extensions | ◐ (`--lite` cố định) | ✅ 186 ext, 42 presets | ❌ | ✅ presets | ❌ | ✅ modules | ❌ | ✅ profiles |
| Update an toàn (phát hiện file user đã sửa) | ◐ (CHANGELOG Unreleased) | ✅ versioned bundles | n/a | ✅ `--dry-run` | ? | ? | ? | ✅ sync |
| Brownfield reverse engineering | ✅ `/ba-reverse` | ❌ | ✅ steering gen | ✅ brownfield-first | ✅ discovery | ◐ | ❌ | ✅ discover-standards |
| Behavioral evals trong CI | ❌ | ? | ? | ? | ? | ? | ◐ (Tessl) | ❌ |
| Marketplace / registry | ❌ (chỉ npm) | ✅ catalogs | n/a | npm | ? | ? | ✅ | ? |
| Audit log append-only | ✅ `audit.md` **khác biệt** | ❌ | ❌ | ❌ | ◐ Implementation Notes | ✅ decision log | ❌ | ❌ |

**Kết luận.** ADLC thắng ở các mảng JP deliverable, audit trail, role coverage (BE/PM/BA/QA/Ops/SM, không chỉ dev) và risk lane. ADLC thua ở enforcement (hooks), spec rigor (EARS, delta merge, drift check), đo lường (evals) và phân phối. cc-sdd là mối đe dọa trực tiếp vì cùng nhắm thị trường JP/VN và đã đạt độ "kỷ luật spec" cao hơn.

---

## 4. Gap analysis

| # | Gap | Bằng chứng trong repo | Xu hướng liên quan |
|---|---|---|---|
| G1 | Không có behavioral eval | `scripts/validate-skills.js` chỉ kiểm frontmatter. `tests/skill-triggering/run-all.sh` chạy thủ công, cần CLI đã login, không nằm trong `.github/workflows/` | skill-creator, skill-eval, Langfuse |
| G2 | Gate và audit chỉ dựa vào prose | `.claude/settings.json` chỉ có allow/deny, không có `hooks`. Quy ước `templates/audit.md`, Risk Classifier bước 0 trong CLAUDE.md và harness delta đều do model tự giác làm | Claude hooks, Kiro hooks |
| G3 | Transform platform lỗi thời, dễ drift | `bin/transformers/cursor.js` sinh `.mdc` và gắn nhãn "Sub-task Agent" (giả định Cursor chỉ có single-agent). `.opencode/skills/` có khoảng 105 file hand-port, và Antigravity dùng lại bộ này. Không có check drift VN/EN/JA hay Claude/OpenCode | Cursor 2.4, OpenCode skills |
| G4 | Chưa tuân thủ đầy đủ spec | Chưa chạy `skills-ref validate`. Chưa kiểm body ≤500 dòng, description ≤1024 ký tự (mô tả VN/JA nhiều trigger phrase). Chưa dùng `metadata:` | agentskills.io |
| G5 | Skill rủi ro có thể auto-trigger | `.claude/skills/dev-autopilot/`, `install/`, `pm-kickoff/` chưa có `disable-model-invocation`. `codex.js` không sinh `agents/openai.yaml` | Claude skills frontmatter, Codex |
| G6 | MCP server bị bỏ rơi | `mcp-server/adlc-tasks/` không dùng `@modelcontextprotocol/sdk`, không được `bin/install.js` gọi tới, không có `.mcp.json`, lệch spec 2026-07-28 và chưa test với client thật | MCP 2026-07-28 |
| G7 | Không có integration cho JP | CLAUDE.md có nhắc Jira/Confluence nhưng không có config Backlog, Atlassian, Slack, Figma, Playwright | Backlog MCP, Rovo |
| G8 | Agent chưa native, chưa có schema | `agents/*.md` chỉ có bản VN và chỉ có `model:`. Không có JSON Schema. IB-020 ghi nhận test-gen trộn JSON với prose. `api-designer` và `screen-designer` chưa có trong bảng CLAUDE.md | Subagent frontmatter, dynamic workflows |
| G9 | Autopilot không tự phục hồi | `docs/agent-harness.md` §Recovery tier ghi "resumable", không phải "durable". Không có headless/CI mode, không có cost telemetry, không có `features.json` | Long-running harness |
| G10 | Spec chưa đủ chặt | `templates/task-doc-requirements.md` và `templates/user-story.md` không dùng EARS. `templates/analysis.md` không có Boundary/Depends hay failing/passing proof. `/docs-update` sửa baseline tự do, không có delta merge. Không có constitution | OpenSpec, cc-sdd, Spec Kit, Superpowers |
| G11 | Security chưa theo kịp agentic | `.claude/skills/sec-review/` dùng OWASP Top 10 cổ điển. `docs/risk-classifier.md` (R-01..R-10) chưa có Rule of Two. Không có sandbox profile | OWASP ASI, Rule of Two, sandbox-runtime |
| G12 | Observability chỉ là đọc file | `bin/dashboard.js` parse markdown. IB-022 (`dashboard.js:176` so sánh ngày dưới dạng string) và IB-023 (watch mode bỏ qua git HEAD) vẫn mở. Không có OTel hay JSONL | Claude Code OTel |
| G13 | Phân phối chỉ qua npx | Không có `.claude-plugin/marketplace.json`. Layout có 3 file `SKILL*.md` trong một folder sẽ xung đột với `gh skill` và skills.sh (mỗi folder chỉ 1 SKILL.md) | Marketplace, gh skill, skills.sh |
| G14 | Metadata và docs bị drift | CLAUDE.md ghi "102" file OpenCode và thiếu qa-ut/qa-it. Description và keywords trong `package.json` thiếu Copilot. `package.json` không có `files`. `npm run validate` không chạy `validate-codex-skills.js`. `engines` là node≥16 nhưng CI chỉ test Node 20 | — |
| G15 | Framework không tự dùng ADR | `docs/decisions/` chỉ có `.gitkeep`. Backlog chưa được dọn: IB-005..015 đã xong nhưng chưa chuyển sang bảng Resolved | — |
| G16 | Thiếu governance cho JP | Không có mục AI利用申告 trong `templates/release-notes*`, `handover*`. Chưa map `audit.md` sang JIS Q 42001 hay METI v1.2 | METI, JIS Q 42001 |
| G17 | CLAUDE.md quá lớn | Bảng role, format matrix và gate pattern đều nằm trong CLAUDE.md nên bị load vào mọi session, làm giảm khả năng cache | Context engineering |

---

## 5. Roadmap đề xuất (12 initiatives)

### Quick wins (≤2 tuần)

**QW1. Tuân thủ Agent Skills spec và dọn metadata drift** (Effort S, Impact M, Risk thấp, Phụ thuộc: không)
- *Mục tiêu:* ADLC "standard-conformant" có kiểm chứng. Hết drift số liệu.
- *Cách làm:*
  - Thêm bước `skills-ref validate` vào `.github/workflows/validate-skills.yml`.
  - Mở rộng `scripts/validate-skills.js` để kiểm body ≤500 dòng, description ≤1024 ký tự cho cả 3 ngôn ngữ, và `name` đúng regex.
  - Sửa `npm run validate` để gọi thêm `validate-codex-skills.js`.
  - Sửa CLAUDE.md: số file, qa-ut/qa-it, api-designer/screen-designer.
  - Trong `package.json`: thêm Copilot vào description/keywords, thêm field `files`, và thêm Node 18/22 vào matrix của `installer-smoke.yml` (hoặc nâng `engines`).
- *Option A:* chỉ cảnh báo (warn) khi vượt giới hạn, refactor dần. Không làm gãy CI nhưng nợ kỹ thuật vẫn còn.
- *Option B:* fail CI ngay và refactor các skill vượt giới hạn sang `references/`. Sạch hơn nhưng tốn 2-3 ngày nếu nhiều skill dài.

**QW2. Guardrail invocation cho skill rủi ro** (S, H, thấp, Phụ thuộc: QW1)
- *Mục tiêu:* `/dev-autopilot`, `/install`, `/pm-kickoff` không bao giờ tự kích hoạt, khớp với quy tắc "autopilot cần user cấp quyền rõ ràng".
- *Cách làm:* thêm `disable-model-invocation: true`. Sửa `bin/transformers/codex.js` để sinh `agents/openai.yaml` với `allow_implicit_invocation: false` cho các skill này (Copilot cũng hưởng vì `copilot.js` gọi lại codex).
- *Option A:* ghi key thẳng vào canonical `SKILL*.md`. Đơn giản, nhưng đây là key ngoài spec nên Claude.ai và Skills API sẽ từ chối khi upload.
- *Option B:* giữ canonical đúng spec, đặt cờ ADLC vào `metadata: { adlc-invocation: explicit }`, và để installer inject key riêng của từng host. Phức tạp hơn một chút nhưng giữ được tính portable. **Khuyến nghị B.**

**QW3. Agentic security baseline** (S, H, thấp, Phụ thuộc: không)
- *Mục tiêu:* ADLC phát hiện được rủi ro prompt injection và tool misuse, cả trong dự án khách lẫn trong chính ADLC.
- *Cách làm:*
  - Thêm **R-11 Rule of Two** vào `docs/risk-classifier.md` (+ja): untrusted input + secrets/PII + external write thì bắt buộc Ask First.
  - Cập nhật `assets/ask-first-gates*.md`.
  - Thêm checklist ASI01-10 vào `.claude/skills/sec-review/SKILL*.md` (và OpenCode).
  - Thêm bảng threat model theo mã ASI vào `docs/agent-harness.md`.
  - Thêm `templates/settings.sandbox.json`, một sandbox profile kèm network allowlist cho autopilot.
- *Option A:* chỉ cập nhật tài liệu và checklist. Nhanh, nhưng vẫn là soft gate.
- *Option B:* làm A, thêm `mcp-server/adlc-tasks` `get_risk_classification` trả về R-11, và autopilot từ chối chạy khi đủ cả 3 điều kiện. Chặt hơn nhưng phụ thuộc vào việc sửa MCP server.

**QW4. Dọn backlog và viết ADR đầu tiên cho framework** (S, M, thấp, Phụ thuộc: không)
- *Mục tiêu:* "eat your own dog food" và giảm nợ nhỏ.
- *Cách làm:*
  - Fix IB-022 (parse ngày bằng `Date`), IB-024 (chấp nhận `yes`), IB-025 (bỏ URL hardcode), IB-016 (rewire skill sang `templates/`), IB-017/018 (`AskUserQuestion`).
  - Chuyển IB-001..015 sang bảng Resolved.
  - Viết `docs/decisions/ADR-001-single-source-skills.md` về chiến lược nguồn chung (input cho MT3) và `ADR-002-distribution-channels.md`.
- *Option A:* fix hết 10 IB trong một PR. Gọn, nhưng review nặng.
- *Option B:* mỗi IB một PR nhỏ, theo tiny lane. Chậm hơn nhưng dễ rollback và đúng quy trình ADLC.

### Mid-term (1-2 tháng)

**MT1. ADLC Hooks pack: bắt buộc gate và audit** (M, H, trung bình vì hook sai có thể chặn workflow, Phụ thuộc: QW3)
- *Mục tiêu:* chuyển gate từ prose sang runtime.
- *Cách làm:* tạo `hooks/` gồm các script Node, cross-platform cho Windows và Unix:
  - `pre-tool-ask-first.js`: PreToolUse match path auth, migration, infra thì bắt permission prompt.
  - `post-tool-audit.js`: PostToolUse append vào `docs/tasks/*/audit.md` kèm timestamp JST.
  - `stop-autopilot-guard.js`: Stop/TaskCompleted exit 2 nếu test fail hoặc `agent-state.md` chưa cập nhật.
  - `pre-compact.js`: giữ risk lane, AC và autonomy envelope qua compaction.
  - Thêm cờ `--hooks` trong `bin/install.js` để merge vào `.claude/settings.json`. Thêm smoke test hook vào CI.
- *Option A:* hooks loại `command` (shell/Node). Deterministic và rẻ, nhưng phải tự viết matcher.
- *Option B:* kết hợp `command` với `prompt`/`agent` hook cho các phán đoán mờ (ví dụ "thay đổi này có phải breaking API không"). Linh hoạt hơn nhưng tốn token và kém deterministic. **Khuyến nghị A trước, B cho high-risk lane.**

**MT2. Hệ thống eval 2 tầng** (M-L, H, trung bình vì tốn chi phí API, Phụ thuộc: QW1)
- *Mục tiêu:* đo được trigger accuracy và gate fidelity theo từng ngôn ngữ và từng host.
- *Cách làm:*
  - *Tầng 1:* `evals/<skill>/evals.json` có positive, negative (`should_trigger: false`) và các cặp dễ nhầm (dev-review/sec-review/arch-review, qa-ut/qa-it/qa-testplan, docs-update/docs-project) cho VN/EN/JA, chạy pass@k.
  - *Tầng 2:* `tests/skill-quality/` dùng Agent SDK chạy trên fixture repo. Code grader kiểm có section template, có `AskUserQuestion`, có entry trong `audit.md`. LLM judge chấm theo rubric cho spec và analysis. Báo cáo pass^3.
  - Workflow `.github/workflows/skill-evals.yml` chạy theo lịch hàng tuần hoặc theo label PR, dùng secret API key. Xuất `BENCHMARK.md` cho mỗi release. Lấy case từ `docs/improvement-backlog.md`.
- *Option A:* dùng [skill-eval](https://github.com/fede0089/skill-eval) có sẵn, đã hỗ trợ đa host. Nhanh, nhưng phụ thuộc một dự án nhỏ (5 stars).
- *Option B:* tự viết runner trên Agent SDK theo mô hình Langfuse. Kiểm soát hoàn toàn và gắn được OTel, nhưng tốn công hơn khoảng 2 tuần.

**MT3. Một nguồn duy nhất: thay thế transform lỗi thời** (L, H, cao vì đụng installer của mọi user, Phụ thuộc: QW1, ADR-001)
- *Mục tiêu:* bỏ khoảng 105 file hand-port, hết drift.
- *Cách làm:*
  - Viết `bin/transformers/opencode.js` sinh `.opencode/skills/` (hoặc dùng `.claude/skills` trực tiếp) từ canonical, map `Agent(...)` sang `task()` và `AskUserQuestion` sang `question`. Antigravity dùng output này.
  - Sửa `cursor.js` thành copy skill folder vào `.cursor/skills/`, chỉ giữ `.cursorrules` cho context. Bỏ nhãn "Sub-task Agent" vì Cursor đã có subagent thật.
  - Thêm `--gemini` (tái dùng codexTransformer như `copilot.js`).
  - Thêm job CI so sánh output đã sinh với snapshot.
- *Option A:* generate toàn bộ OpenCode và xoá hand port. Triệt để, nhưng có rủi ro mất các điểm khác biệt ngữ nghĩa tinh tế.
- *Option B:* generate mặc định và giữ một thư mục `overrides/opencode/` cho vài skill thật sự khác. Hybrid an toàn hơn, cần diff check.

**MT4. MCP integration profiles cho dự án JP** (M, H, trung bình vì OAuth, rate limit và bảo mật token, Phụ thuộc: QW3)
- *Mục tiêu:* `/pm-breakdown`, `/be-changerequest`, `/pm-maintain`, `/qa-bug` thao tác trực tiếp trên Backlog/Jira. `/qa-it` chạy được Playwright.
- *Cách làm:*
  - Cờ `--mcp backlog,atlassian,github,playwright,slack` trong `bin/install.js` để ghi `.mcp.json` với toolset tối thiểu theo skill (Backlog `--enable-toolsets`, GitHub `X-MCP-Readonly`) và pin version (Playwright 0.0.x).
  - Thêm mục "MCP mode" vào các skill liên quan. Mọi thao tác write phải qua `AskUserQuestion`, ghi verbatim vào `audit.md`.
  - Ghi chú rate limit của Rovo trong `/pm-breakdown`.
  - Thêm mục "MCP gate mapping" (MRTR ↔ Human Gate) vào `docs/agent-harness.md`.
- *Option A:* làm Backlog trước (giá trị cao nhất với khách JP), sau đó mới đến các server khác. Nhanh ra giá trị.
- *Option B:* làm một framework profile chung cho cả 5 server cùng lúc. Nhất quán, nhưng chậm và khó test.

**MT5. Spec rigor: EARS, Boundary/Depends, delta merge, constitution** (M, H, trung bình vì đổi template ảnh hưởng dự án đang chạy, Phụ thuộc: không)
- *Mục tiêu:* đuổi kịp cc-sdd và OpenSpec ở mảng spec, đồng thời cho 変更依頼 một version history sạch.
- *Cách làm:*
  - Thêm cú pháp EARS ("WHEN … THE SYSTEM SHALL …") vào `templates/task-doc-requirements*.md` và `user-story*.md`, kèm cột tương ứng 要件 tiếng Nhật trong glossary.
  - Thêm `_Boundary:_`, `_Depends:_` và failing/passing proof vào `templates/analysis*.md`.
  - Thêm block delta ADDED/MODIFIED/REMOVED/RENAMED vào `templates/change-request*.md`, và bước "archive/merge" vào `/docs-update`.
  - `/pm-kickoff` sinh `docs/constitution.md`. `/dev-review` có thêm lens "spec compliance" chạy trước code quality, kiểm drift giữa AC và diff.
- *Option A:* opt-in qua preset `--preset strict-spec`. Không phá dự án cũ, nhưng có hai luồng phải bảo trì.
- *Option B:* đặt làm mặc định từ v2.0 kèm migration note. Đơn giản hoá về sau, nhưng là breaking change.

### Strategic (quý)

**ST1. Phân phối thế hệ mới: marketplace, `gh skill`, skills.sh, update an toàn** (L, H, trung bình vì namespace skill đổi, Phụ thuộc: MT3, QW1)
- *Mục tiêu:* auto-update, bắt buộc cài theo org, pin version, provenance.
- *Cách làm:*
  - Thêm `.claude-plugin/marketplace.json` với các plugin theo role: `adlc-dev` (thay cho `--lite`), `adlc-ba`, `adlc-pm`, `adlc-be-jp`, `adlc-qa`. Mỗi plugin gồm skills, agents, hooks (MT1) và MCP (MT4). Nguồn là npm.
  - Chạy `claude plugin validate` và `gh skill publish --dry-run` trong CI.
  - `bin/install.js` ghi `metadata: adlc-source/version/sha` cùng một file lock. `--update` phát hiện file user đã sửa và hỏi trước khi ghi đè.
  - Giải quyết xung đột layout 3 ngôn ngữ trong 1 folder: publish các nhánh hoặc folder theo ngôn ngữ (`dist/skills-ja/…`).
- *Option A:* plugin marketplace trước, giữ npx. Hợp hệ Claude, nhưng skill bị namespace (`/adlc-dev:dev-analyze`) nên phải sửa docs và trigger test.
- *Option B:* ưu tiên `gh skill` và skills.sh vì đa host. Phủ rộng, nhưng `gh skill` còn preview và skills.sh cần Node 22.20.

**ST2. `/dev-autopilot` v2: harness bền vững, native subagents, chạy headless** (L, H, cao, Phụ thuộc: MT1, MT2)
- *Mục tiêu:* autopilot chuyển từ "resumable" lên gần "durable", chạy song song an toàn và có cost budget.
- *Cách làm:*
  - Thêm `docs/tasks/TASK-XXX/features.json`: mỗi AC một entry, agent chỉ được flip `passes`. `/qa-testplan` sinh file này.
  - Thêm session-start ritual và sprint contract (reviewer duyệt plan cùng cách verify trước khi code). Thêm few-shot calibration vào `agents/autopilot-*.md`. Đưa `status:` vào frontmatter của `agent-state.md` để `/pm-dashboard` poll.
  - Cài `agents/` thành `.claude/agents/` native: agent read-only có `tools: Read, Grep, Glob`, `maxTurns`, `omitClaudeMd`. Generator có `isolation: worktree`. Reviewer có `memory: project`.
  - Thêm `agents/schemas/*.json` (giải quyết IB-020). Viết một GitHub Action dùng claude-code-action để chạy autopilot hoặc review headless.
  - Mức evaluator theo lane: tiny không có evaluator, normal một evaluator, high-risk đủ 2 evaluator và devil's advocate.
- *Option A:* dùng Claude Code dynamic workflow script (`agent()`, `parallel()`, có schema và resume). Mạnh nhất, nhưng chỉ chạy trên Claude.
- *Option B:* giữ prose orchestration cho đa host, chỉ thêm `features.json`, schema và worktree. Portable, nhưng không có resume tự động.

**ST3. Observability và governance cho khách JP** (M, H với deal JP, thấp-trung bình về rủi ro, Phụ thuộc: MT1)
- *Mục tiêu:* có số liệu thật cho retro và status, có bằng chứng governance AI cho khách.
- *Cách làm:*
  - Cờ `--observability` ghi biến môi trường OTel (`CLAUDE_CODE_ENABLE_TELEMETRY`) và tài liệu endpoint Langfuse/Grafana. Hook ghi `docs/tasks/*/events.jsonl` để `bin/dashboard.js` đọc thay vì parse markdown (fix luôn IB-023).
  - Thêm mục AI利用申告 vào `templates/release-notes*`, `handover*`, `monthly-maintenance-report*` và deliverable của `/be-bridge`.
  - Thêm `templates/ai-governance-checklist*.md` map gate ADLC sang METI v1.2 và JIS Q 42001 Annex A.
  - Thêm cờ EU AI Act transparency vào risk classifier.
- *Option A:* chỉ JSONL cục bộ cùng template governance. Không cần hạ tầng, phù hợp công ty nhỏ.
- *Option B:* OTel đầy đủ đẩy về Langfuse self-host. Có metrics cấp org, nhưng cần vận hành và xem xét dữ liệu nào được rời máy dev (code khách JP).

**ST4. ADLC MCP server v2 và router skill `/adlc`** (L, M, cao vì SEP-2640 chưa final, Phụ thuộc: MT4, ST1)
- *Mục tiêu:* một nguồn skills và templates phục vụ tập trung cho mọi host MCP. Người không phải dev không cần nhớ 35 lệnh.
- *Cách làm:*
  - Viết lại `mcp-server/adlc-tasks` trên `@modelcontextprotocol/sdk`, theo spec 2026-07-28 (stateless, MRTR).
  - Thêm các tool write có elicitation: `append_audit`, `classify_risk`, `get_task_state`.
  - Thử nghiệm resources `skill://adlc/...` theo SEP-2640. Đăng ký lên MCP Registry.
  - Song song, thêm skill `.claude/skills/adlc/` làm router: nhận yêu cầu tự nhiên rồi đề xuất 2-3 skill phù hợp qua `AskUserQuestion`.
- *Option A:* chỉ làm router skill và MCP tool cho task state, bỏ qua skills-over-MCP. Rủi ro thấp, giá trị ngay.
- *Option B:* đầu tư skills-over-MCP đầy đủ. Có thể bỏ được installer transform về lâu dài, nhưng đặt cược vào một spec chưa ổn định.

**Bonus (không tính vào 12, cân nhắc sau):** lane agentic E2E trong `/qa-it` bằng Playwright Test Agents (`npx playwright init-agents --loop=claude|opencode|codex`; healer chỉ được sửa locator, đổi assertion phải qua gate). Có thể gộp vào MT4.

### Tổng hợp ưu tiên

| ID | Initiative | Effort | Impact | Nhóm |
|---|---|---|---|---|
| QW1 | Spec conformance và dọn drift | S | M | Quick |
| QW2 | Guardrail invocation | S | H | Quick |
| QW3 | Agentic security baseline | S | H | Quick |
| QW4 | Backlog và ADR framework | S | M | Quick |
| MT1 | Hooks pack | M | H | Mid |
| MT2 | Eval 2 tầng | M-L | H | Mid |
| MT3 | Một nguồn duy nhất cho các platform | L | H | Mid |
| MT4 | MCP profiles (Backlog trước) | M | H | Mid |
| MT5 | Spec rigor (EARS, delta, constitution) | M | H | Mid |
| ST1 | Marketplace và distribution | L | H | Strategic |
| ST2 | Autopilot v2 | L | H | Strategic |
| ST3 | Observability và governance JP | M | H | Strategic |
| ST4 | MCP server v2 và router | L | M | Strategic |

---

## 6. Ba việc làm ngay tuần này

1. **QW2 cùng QW1 (bản nhỏ), khoảng 1 ngày.** Thêm guardrail invocation cho dev-autopilot, install và pm-kickoff theo Option B (`metadata` cộng installer inject). Thêm `skills-ref validate` ở chế độ warn vào CI. Sửa drift trong CLAUDE.md và `package.json`. Rủi ro gần như bằng 0, đóng được một lỗ hổng an toàn thật.
2. **QW3, khoảng 1-2 ngày.** Thêm R-11 Rule of Two vào `docs/risk-classifier.md` (+ja) và checklist ASI01-10 vào `/sec-review`. Đây là thứ khách JP có thể hỏi ngay ("AI agent có bị prompt injection không?"), và có một câu trả lời dạng tài liệu là lợi thế khi bán hàng.
3. **Spike MT4 với Backlog MCP, khoảng 2 ngày.** Cài [nulab/backlog-mcp-server](https://github.com/nulab/backlog-mcp-server) trên một dự án JP thật với toolset `issue,project`. Thử `/pm-breakdown` tạo issue và `/pm-maintain` kéo dữ liệu cho 月次保守報告書, mọi thao tác write đều qua gate. Ghi kết quả vào `docs/decisions/ADR-003-backlog-mcp.md` để quyết định có làm đầy đủ MT4 không.

*(Song song, nếu có thời gian: viết ADR-001 về chiến lược một nguồn duy nhất để chuẩn bị cho MT3.)*

---

## 7. Nguồn tham khảo

**Agent Skills và phân phối**
- https://agentskills.io/specification.md
- https://github.com/agentskills/agentskills
- https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation
- https://cursor.com/changelog/2-4
- https://opencode.ai/docs/skills/
- https://code.visualstudio.com/docs/agents/reference/agent-skills-reference
- https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills
- https://developers.openai.com/codex/skills
- https://geminicli.com/docs/cli/skills/
- https://code.claude.com/docs/en/plugin-marketplaces
- https://www.thoughtworks.com/radar/tools/claude-code-plugin-marketplace
- https://code.claude.com/docs/en/skills
- https://vercel.com/changelog/introducing-skills-the-open-agent-skills-ecosystem
- https://cdn.jsdelivr.net/npm/skills@1.9.0/README.md
- https://agents.md/
- https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation

**Skill evals**
- https://claude.com/blog/improving-skill-creator-test-measure-and-refine-agent-skills
- https://github.com/fede0089/skill-eval
- https://docs.nvidia.com/skills/evaluating-agent-skills
- https://tessl.io/blog/skills-are-software-and-they-need-a-lifecycle-introducing-skills-on-tessl/
- https://langfuse.com/blog/2026-02-26-evaluate-ai-agent-skills
- https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- https://langfuse.com/changelog/2026-12-04-trace-evaluations-beta

**Spec-driven development và đối thủ**
- https://github.github.com/spec-kit/
- https://kiro.dev/docs/steering/
- https://kiro.dev/docs/hooks/
- https://github.com/Fission-AI/OpenSpec/releases
- https://newreleases.io/project/github/bmad-code-org/BMAD-METHOD/release/v6.10.0
- https://raw.githubusercontent.com/gotalab/cc-sdd/main/README.md
- https://github.com/buildermethods/agent-os/discussions/310
- https://github.com/ruvnet/ruflo
- https://cdn.jsdelivr.net/gh/obra/superpowers@main/README.md
- https://pypi.org/project/SuperClaude/

**Harness, orchestration, context**
- https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- https://www.anthropic.com/engineering/harness-design-long-running-apps
- https://claude.dev/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code/
- https://code.claude.com/docs/en/subagents
- https://code.claude.com/docs/en/hooks
- https://code.claude.com/docs/en/agent-view
- https://code.claude.com/docs/en/agent-teams
- https://code.claude.com/docs/en/agent-sdk/overview
- https://code.claude.com/docs/en/monitoring-usage
- https://github.com/open-telemetry/semantic-conventions-genai
- https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- https://www.anthropic.com/news/context-management
- https://claude.com/resources/articles/harnessing-claudes-intelligence

**MCP và integrations**
- https://modelcontextprotocol.io/specification/2026-07-28/changelog
- https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr
- https://aaif.io/blog/skills-over-mcp
- https://github.com/modelcontextprotocol/experimental-ext-skills
- https://github.com/nulab/backlog-mcp-server
- https://www.atlassian.com/blog/announcements/atlassian-rovo-mcp-ga
- https://github.com/atlassian/atlassian-mcp-server
- https://github.blog/changelog/2026-07-23-github-mcp-server-supports-the-next-mcp-specification/
- https://developers.figma.com/docs/figma-mcp-server/write-to-canvas
- https://github.com/mcp/microsoft/playwright-mcp
- https://slack.com/blog/news/mcp-real-time-search-api-now-available
- https://modelcontextprotocol.io/registry/about.md
- https://aaif.io/blog/a2a-v1-0-a-builder-s-guide-part-1-discovery-tasks-and-clients

**QA, review, security, ops, governance**
- https://playwright.dev/docs/test-agents
- https://genai.owasp.org/top-10-for-agentic-applications-2026/
- https://ai.meta.com/blog/practical-ai-agent-security/
- https://www.anthropic.com/engineering/claude-code-sandboxing
- https://github.com/anthropics/claude-code-security-review
- https://code.claude.com/docs/en/github-actions
- https://github.blog/changelog/2026-07-29-copilot-code-review-agent-skills-and-mcp-now-generally-available
- https://www.coderabbit.ai/blog/introducing-usage-based-add-on-allow-unrestricted-access-to-coderabbit-cli-through-agentic-coding-loops
- https://techcommunity.microsoft.com/blog/appsonazureblog/announcing-general-availability-for-the-azure-sre-agent/4500682
- https://support.pagerduty.com/main/changelog/trigger-sre-agent-from-incident-workflows-now-generally-available
- https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai
- https://www.meti.go.jp/english/press/2026/pdf/0409_002a.pdf
- https://isms.jp/english/aims/about.html

---


## Phụ lục — Đính chính và bổ sung cho báo cáo

Tôi kiểm lại các khẳng định với repo và với một số nguồn web. Repo chỉ đọc, không sửa gì.

**(a) Khẳng định về công cụ bên ngoài (đã kiểm 4 ý)**
- **Đúng:** Anthropic donate Agent Skills cho AAIF ngày 2026-10-22, hơn 70 nền tảng hỗ trợ ([Anthropic](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation), [TechRepublic](https://www.techrepublic.com/article/news-anthropic-agent-skills-foundation-handover/)).
- **Đúng:** MCP 2026-07-28 chuyển sang stateless và thêm MRTR (`input_required`) ([changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog.md)). Báo cáo thiếu 2 điểm:
  - Server theo spec mới có thể không tương thích với client cũ.
  - Roots, Sampling và Logging đã bị deprecate.

  Cả hai nên ghi vào ST4.
- **Sửa ngày:** OWASP Top 10 for Agentic Apps ra ngày 2025-12-09, không phải "chuẩn mới" của 2026 ([OWASP](https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/)).
- **Cursor:** bản 2.4 có Skills và subagent ([changelog](https://cursor.com/changelog/2-4)). Tuy vậy, theo forum Cursor, **subagent của 2.4 chưa dùng được skill**, nên MT3 không nên bỏ hẳn fallback chạy inline. Cursor còn đọc thẳng `.claude/skills` và có key `user-invocable: false`. MT3 có thể chỉ cần cài `.claude/skills` thay vì sinh `.cursor/skills`.
- **Chưa kiểm được:** ý "Claude.ai/Skills API từ chối key ngoài spec" (QW2 Option A). Cần kiểm trước khi chọn Option B.

**(b) Đối chiếu với repo**
- Giới hạn 500 dòng: skill dài nhất (`dev-analyze`) chỉ có 314 dòng, nên phần này của QW1 gần như đã đạt.
- `.claude-plugin/` đã có nhưng là thư mục rỗng. Đây là điểm xuất phát sẵn cho ST1, không phải "không có".
- G13 (3 file `SKILL*.md` trong một folder xung đột với `gh skill`): installer đã tách mỗi ngôn ngữ ra một folder (`--lang all` sinh `ba-spec/`, `ba-spec-en/`, `ba-spec-ja/`). Xung đột chỉ xảy ra khi publish trực tiếp từ source, nên tách bước dist thành một bước build trong CI là đủ.
- G6: `mcp-server/adlc-tasks` tự ghi là "PoC… Read-only. No dependencies", tức là cố ý như vậy, không phải "bị bỏ rơi".
- G14 cần ghi thêm 2 chỗ lệch:
  - OpenCode thực tế có 105 file, CLAUDE.md ghi 102.
  - `.claude/settings.json` allow cả `Write(**)` và `Edit(**)`, trong khi CLAUDE.md chỉ liệt kê Read/Glob/Grep/git.
- Các claim sau đúng với repo:
  - Không có `hooks/`.
  - Chưa skill nào có `disable-model-invocation`.
  - `validate` chưa gọi `validate-codex-skills.js`.
  - `engines` là node≥16 nhưng CI chỉ test Node 20.
  - `docs/decisions/` rỗng.
  - `/sec-review` chưa có mục agentic hay prompt injection.

**(c) Thiếu trong báo cáo**
- **Data residency và bảo mật code khách JP:** bản thân việc dùng LLM nào, ở region nào, theo chính sách zero-retention nào, có dùng Bedrock hay Vertex region Tokyo không, đã là câu khách hỏi trước tiên. Nên đưa vào ST3 và AI利用申告.
- **Model hint lỗi thời:** `agents/*.md` vẫn hardcode `haiku`/`sonnet`. Nên dùng alias hoặc chọn model theo lane, đồng thời có budget token và chi phí. Hiện chỉ ST2 nhắc qua.
- **Người không phải dev:** PM/BA/BE thường dùng Claude Desktop hoặc claude.ai chứ không dùng CLI. Thiếu kênh upload skill cho họ (zip mỗi ngôn ngữ một bản, cùng với org skills).
- **Prompt caching và thứ tự context:** G17 mới chỉ nêu là "CLAUDE.md quá lớn", chưa có metric đo trước và sau khi thu gọn.
- **Tính tương thích của chính ADLC:** chưa có kế hoạch chạy ADLC song song với cc-sdd hay OpenSpec, ví dụ export sang định dạng của họ, thay vì chỉ cạnh tranh trực tiếp.