# Requirements: TASK-001 — Đánh dấu todo hoàn thành

## Mô tả
Người dùng cần đánh dấu một todo là đã hoàn thành.

## Acceptance Criteria
- AC-001: `completeTodo(id)` đặt `done: true` cho todo có `id` tương ứng và trả về todo đó.
- AC-002: `completeTodo(id)` ném lỗi `todo not found` nếu không có todo với `id` đó.
- AC-003: Todo mới tạo bằng `addTodo` có `done: false`; `listTodos()` trả về cả trường `done`.

## Risk
Lane: normal (R-09: area chưa có test cho tính năng mới)
