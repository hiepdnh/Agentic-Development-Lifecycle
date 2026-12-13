# Analysis: TASK-001

## Phương án đã chọn: A — Thêm trường `done` vào object todo

## Files sẽ thay đổi
1. `src/todo.js` — modify — thêm `done: false` khi tạo, thêm hàm `completeTodo(id)`, export hàm mới
2. `test/todo.test.js` — modify — thêm test cho AC-001..AC-003

## Những phương án đã cân nhắc và lý do không chọn
- B — Lưu danh sách id đã hoàn thành riêng: tách state, khó đồng bộ với `listTodos()`.

## Câu hỏi mở còn lại
Không có.
