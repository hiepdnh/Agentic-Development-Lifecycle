---
name: dev-debug
description: >
  Systematic debugging — tìm root cause trước khi fix. Reproduce → Localize → Reduce → Fix → Guard.
  Trigger khi: user nói "debug lỗi", "tìm nguyên nhân bug", "tại sao bị lỗi",
  "fix bug", "investigate error", "lỗi không biết tại sao", hoặc gõ /dev-debug.
---

# Skill: /dev-debug
**Role**: Developer  
**Mục đích**: Systematic debugging — tìm root cause trước khi fix. Tránh "fix ngẫu nhiên cho đến khi hết lỗi".

---

## Nguyên tắc cốt lõi

**Không bao giờ** touch code trước khi có minimal reproduction.  
Fix sai root cause = tạo thêm bugs.

## Quy trình 5 bước

### Bước 1 — Reproduce

```
## Tôi sẽ giúp debug vấn đề này.

Trước tiên:

| # | Câu hỏi | Lựa chọn |
|---|---------|---------|
| 1 | Mô tả lỗi: gì xảy ra vs gì mong đợi? | _(điền vào)_ |
| 2 | Steps to reproduce | _(điền vào — dù rough cũng được)_ |
| 3 | Lỗi này mới xuất hiện hay luôn có? | A: Mới xuất hiện — sau thay đổi: ___ / B: Luôn có / C: Không chắc / D: Khác: ___ |
| 4 | Error message / stack trace | _(paste vào đây nếu có)_ |
```

**Chờ confirm.**

**Ask First Gate**: Nếu lỗi xảy ra trên production với user thật → báo ngay cho team trước khi debug. Xem thêm `assets/ask-first-gates.md`.

### Bước 2 — Localize

Spawn subagent để đọc code liên quan (read-only), dùng lại `agents/code-scout.md`:

```
Agent(
  description: "Find code related to reported bug",
  prompt: "Tìm code xử lý hành vi mô tả bên dưới. Trả về JSON theo agents/code-scout.md spec — relevant_files (file:line + lý do suspect) và entry_points (entry point đến điểm có thể fail). Chỉ đọc, không sửa gì.\n\nTASK SUMMARY: [mô tả lỗi + steps to reproduce + error message từ Bước 1]\nTECH STACK: [language, framework, folder structure nếu biết]",
  model: "haiku"
)
```

Subagent trả về `relevant_files` (file:line + lý do suspect) và `entry_points` — dùng để trình bày bên dưới.

Trình bày:

```
## Tôi xác định vùng code có thể là nguồn lỗi:

1. [file:line] — [lý do suspect]
2. [file:line] — [lý do suspect]

Hypothesis:
- H1: [Giả thuyết 1 về nguyên nhân]
- H2: [Giả thuyết 2]

Tôi sẽ kiểm tra H1 trước vì [lý do].
Bạn có thêm hypothesis nào dựa trên context bạn biết không?
```

**Chờ confirm.**

### Bước 3 — Reduce

Tạo minimal reproduction — code nhỏ nhất có thể trigger lỗi.

```
## Minimal reproduction:

[Code snippet hoặc steps tối thiểu]

Lỗi có reproduce với code này không?
(Nếu không → vấn đề nằm ở interaction với phần khác, không phải đây)
```

**Chờ confirm.**

**Không tiếp tục nếu chưa có minimal reproduction.**

### Bước 4 — Fix

Chỉ sau khi xác nhận root cause:

```
## Root cause xác định: [Mô tả rõ]

Đề xuất fix:
- Fix A: [Targeted fix] — sửa đúng chỗ, ít side effect
- Fix B: [Broader fix] — sửa cả pattern, nhiều file hơn

Đề xuất Fix A trước (nhỏ hơn, dễ review hơn).

```

Rồi dùng `AskUserQuestion`:

```
AskUserQuestion({
  questions: [{
    question: "Áp dụng fix nào?",
    header: "Fix",
    multiSelect: false,
    options: [
      { label: "Fix A (Recommended)", description: "Thay đổi nhỏ, dễ review, sửa đúng root cause" },
      { label: "Fix B (broader)", description: "Phạm vi rộng hơn — phòng các case tương tự nhưng diff lớn hơn" }
    ]
  }]
})
```

**Chờ confirm.**

**Ask First Gate**: Nếu fix liên quan đến bất kỳ thay đổi nhạy cảm nào (`assets/ask-first-gates.md`) → cần senior review trước khi apply.

### Bước 5 — Guard

Chạy lại toàn bộ test bằng lệnh trong Project Commands của `CLAUDE.md` (không tự đoán lệnh) — test mới tái hiện bug phải pass, test cũ không được vỡ.

Sau khi fix:

**Bắt buộc**: Re-chạy đúng minimal reproduction case đã capture ở Bước 3, xác nhận lỗi gốc không còn reproduce được. Không được coi bug là đã đóng nếu chưa re-verify lại bằng minimal reproduction này.

```
## Fix đã apply.

Tôi cũng sẽ thêm test để prevent regression:
[Mô tả test case]

```

Rồi dùng `AskUserQuestion`:

```
AskUserQuestion({
  questions: [{
    question: "Có edge case nào cần thêm vào regression test không?",
    header: "Edge case",
    multiSelect: false,
    options: [
      { label: "Không, đủ rồi", description: "Dùng test case đã mô tả" },
      { label: "Có, thêm edge case", description: "Tôi sẽ mô tả edge case cần cover" }
    ]
  }]
})
```

**Chờ confirm.**

---

## Red Flags (dừng lại nếu thấy)

- Đang thử fix nhiều thứ cùng lúc mà không hiểu tại sao
- Lỗi "biến mất" nhưng không biết tại sao
- Fix xong nhưng không thể reproduce được trường hợp fail ban đầu
- Stack trace trỏ vào library code — thường là cách dùng sai, không phải bug trong lib
