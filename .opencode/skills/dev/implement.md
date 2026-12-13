---
name: dev:implement
description: >
  Implement code sau khi phương án đã chọn từ /dev:analyze: xác nhận plan 1 lần, code liền mạch,
  tự chạy test/lint của dự án, chỉ dừng khi blocked hoặc gặp thay đổi nhạy cảm.
  Trigger khi: user nói "bắt đầu implement", "code theo plan đã chọn", "viết code cho task",
  "start implementation", "implement feature", hoặc gõ /dev:implement.
---

# /dev:implement
**Role**: Developer  
**Mục đích**: Implement code theo phương án đã chọn ở `/dev:analyze`. Human duyệt plan **1 lần** ở đầu và báo kết quả test thủ công **1 lần** ở cuối; ở giữa skill tự code, tự chạy test, và chỉ dừng khi có lý do thật.

---

## Quan trọng: Chạy /dev:analyze trước

Skill này yêu cầu `docs/tasks/[TASK-ID]/analysis.md` đã tồn tại.
Nếu chưa có → chạy `/dev:analyze` trước. (Task **tiny** không cần skill này — `/dev:analyze` patch trực tiếp.)

---

## Cách spawn subagent

Dùng **task tool** của OpenCode để spawn subagent. Mỗi subagent nhận context tối thiểu cần thiết — không pass full conversation history.

---

## Hướng dẫn thực hiện

### Bước 1 — Đọc input

1. `docs/tasks/[TASK-ID]/analysis.md` — phương án đã chọn, danh sách files, quyết định kỹ thuật.
2. `docs/tasks/[TASK-ID]/requirements.md` (nếu có) — Acceptance Criteria.
3. **Project Commands** trong `CLAUDE.md`/`AGENTS.md` của dự án (section `## Project Commands`: test / lint / build).
   - Nếu thiếu section này → hỏi lệnh test/lint trong gate Bước 2 và đề xuất user thêm vào `CLAUDE.md`/`AGENTS.md` để cả team dùng chung.
   - **Không tự đoán lệnh test** khác với lệnh trong `CLAUDE.md`/`AGENTS.md`.

### Bước 2 — Gate: Xác nhận plan (gate duy nhất trước khi code)

Trình bày plan:

```
## Tôi sẽ implement [TASK-ID] theo Phương án [X].

**Files** (theo thứ tự):
1. `[file 1]` — [create/modify/delete] — [lý do]
2. `[file 2]` — [create/modify/delete] — [lý do]

**Thứ tự**: [vì sao — dependencies]
**Branch**: `feature/[TASK-ID]-[slug]`
**Migration**: [yes/no] · **ENV mới**: [list hoặc "none"]
**Kiểm tra tự động**: test `[lệnh test]` · lint `[lệnh lint]`
```

Sau đó dùng `question` tool (1 lần gọi, 2 câu hỏi):

question({
  questions: [{
    question: "Bắt đầu implement [TASK-ID] theo plan trên?",
    header: "Plan",
    options: [
      { label: "Bắt đầu (Recommended)", description: "Code toàn bộ theo thứ tự trên, tự chạy test/lint, chỉ dừng khi blocked" },
      { label: "Điều chỉnh plan", description: "Đổi thứ tự / thêm-bớt file trước khi code" },
    ]
  }, {
    question: "Cách implement?",
    header: "Mode",
    options: [
      { label: "Standard", description: "Code trước, viết/cập nhật test sau — mặc định" },
      { label: "TDD", description: "Viết test failing trước cho business logic, rồi code cho pass — nên dùng khi logic phức tạp" },
    ]
  }]
})

**Chờ confirm.** Không sửa file nào trước khi có confirm này.

### Bước 3 — Implement liền mạch

Code lần lượt theo thứ tự đã duyệt, **không dừng giữa các file**. Sau mỗi file, in 1 dòng tiến độ:

```
✅ [N/Total] `[path]` — [tóm tắt thay đổi 1 dòng]
```

Nếu chọn **TDD**: với mỗi file business logic, viết test trước → chạy lệnh test (phải fail đúng lý do) → code → chạy lại cho pass.

**Chỉ dừng và hỏi (`question` tool, 2–3 phương án) khi:**
- **Blocked** — missing dependency, state không như expected, conflict với code hiện có.
- **Lệch plan** — cần sửa/tạo file ngoài danh sách đã duyệt.
- **Ask First** — gặp thay đổi nhạy cảm trong `assets/ask-first-gates.md` (auth, migration mất data, breaking API, PII, quyền agent…).

Không tự quyết định trong 3 trường hợp trên.

### Bước 4 — Tự kiểm tra (không cần human)

1. Chạy **lint** và **test** bằng đúng lệnh trong Project Commands. Lưu lại output thực tế (lệnh + số pass/fail).
2. Nếu fail do code vừa viết → tự sửa và chạy lại (tối đa 2 vòng). Vẫn fail → dừng, báo lỗi + 2–3 hướng xử lý (`question` tool).
3. Tự rà checklist, ghi kết quả kèm bằng chứng (file:line hoặc "N/A"):
   - Không hardcode values (URL, credentials, magic numbers)
   - Error cases được handle
   - Input validated tại system boundary (API endpoint / form)
   - Không log sensitive data (password, token, PII)
   - DB migration reversible (nếu có)

### Bước 5 — Verification: test thủ công + ghi kết quả

Spawn subagent đọc diff (CHỈ đọc, không sửa):

task(
  description: "Analyze git diff for verification",
  prompt: "Đọc `git diff` của branch hiện tại. Trả về:\n1. **Impact summary**: module bị ảnh hưởng, edge cases\n2. **AC coverage**: map mỗi AC → file:line cover nó\n3. **Manual test steps**: 0–5 bước test THỦ CÔNG chỉ cho những gì test tự động chưa cover (action + expected result). Nếu test tự động đã cover đủ AC, trả về 0 bước.\nCHỈ đọc, không sửa gì.",
  subagent_type: "explorer"
)

Trình bày:

```
## Verification — [TASK-ID]

**Test tự động**: `[lệnh]` → [N pass / M fail] · Lint: [pass/fail]
**Checklist**: [5 mục, mỗi mục ✅ + bằng chứng hoặc N/A]

**AC coverage**:
- ✅ AC-001: [file:line + test cover]
- ⚠️ AC-002: [cần verify thủ công]

**Test thủ công cần làm** (nếu có):
| # | Action | Expected Result |
|---|--------|----------------|
| T-01 | [...] | [...] |
```

- **Có bước test thủ công** → **Chờ human báo kết quả** (PASS / FAIL / SKIP từng bước).
- **Không có bước thủ công** (test tự động cover đủ AC) → không cần chờ, đi tiếp Bước 6.

### Bước 6 — Ghi verification.md và dừng

Tạo `docs/tasks/[TASK-ID]/verification.md` theo `templates/verification.md`:
- **Frontmatter**: `taskId`, `verifiedBy`, `signOffStatus` (Pass nếu test tự động + thủ công đều pass, ngược lại Fail)
- **Automated Tests**: paste **output thực tế** từ Bước 4 (lệnh + số pass/fail + coverage nếu có)
- **Bảng AC**: method test + kết quả
- **Manual Test Steps**: T-01…T-N với kết quả human báo (hoặc "Không cần — test tự động cover đủ AC")
- **Issues Found**: các FAIL + severity
- **Sign-off**: checklist Bước 4; ngày = hôm nay JST

```
## Implementation hoàn tất ✓ — [TASK-ID]

`docs/tasks/[TASK-ID]/verification.md` đã được lưu.

**DỪNG TẠI ĐÂY.** Bước tiếp theo:
1. `/dev:review` — review code + kiến trúc + security (thay cho /arch:review + /sec:review riêng lẻ)
2. `/dev:pr` — tạo PR (tự đọc verification.md)
```

**Không tự động chạy `/dev:review` hay `/dev:pr`.**

### Harness Delta Check

Trước khi kết thúc, tự hỏi: gate nào không rõ phải đoán? template thiếu field? vấn đề lặp lại từ task trước?
Nếu có → thêm entry vào `docs/improvement-backlog.md` (không cần confirm):
```
| IB-XXX | dev:implement / [TASK-ID] | [mô tả friction] | [proposed fix] | open |
```

---

## Quy tắc

- Implement theo đúng thứ tự và phạm vi plan đã duyệt — không refactor hay thêm feature ngoài AC
- Lệnh test/lint lấy từ Project Commands trong `CLAUDE.md`/`AGENTS.md` — không tự chế lệnh khác
- Migration có thể mất data → luôn dừng hỏi trước khi tạo
- Thay đổi nhạy cảm → dừng theo `assets/ask-first-gates.md`
- Phát hiện bug không liên quan → ghi lại, tạo issue riêng, không fix trong task này
