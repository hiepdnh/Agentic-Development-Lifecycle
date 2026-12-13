# Lối đi chuẩn — mỗi vai trò chỉ cần nhớ vài lệnh

> Trang này là **quy ước chung của team** khi dùng AI. Mỗi vai trò có 1 lối đi chuẩn (3–4 lệnh). Làm đúng lối đi chuẩn là đủ; các skill khác chỉ dùng khi gặp tình huống cụ thể.
> Danh mục đầy đủ: `docs/workflows/role-guide.md`. Luồng sprint: `docs/workflows/sprint-lifecycle.md`.

Gọi skill theo 2 cách, kết quả như nhau:
- Gõ lệnh: `/dev-analyze TASK-123`
- Nói tự nhiên: "phân tích issue TASK-123, đề xuất phương án" → AI tự chọn skill

Riêng `/dev-autopilot`, `/install`, `/pm-kickoff` **phải gõ lệnh** (không tự kích hoạt).

---

## 6 quy tắc cho cả team

1. **Phân loại rủi ro trước khi làm** — tiny / normal / high-risk (`docs/risk-classifier.md`). High-risk → hỏi Tech Lead trước.
2. **Không bỏ gate với khách** — spec, 変更依頼, deliverable JP, release luôn qua người duyệt. Gate nội bộ ở task tiny có thể đi nhanh.
3. **Mỗi task 1 folder** `docs/tasks/TASK-XXX/` — AI đọc/ghi ở đây, không dựa vào lịch sử chat.
4. **Ask First** (auth, migration mất data, breaking API, PII, quyền agent…) → dừng, hỏi senior (`assets/ask-first-gates.md`). Hook Ask First guard sẽ tự bật hộp hỏi khi AI định sửa file nhạy cảm (migration, auth, `.env`, CI…) hoặc chạy lệnh tác động lớn — đọc kỹ rồi mới đồng ý.
5. **Điền Project Commands** (test / lint / build / chạy local) trong `CLAUDE.md` ngay khi setup dự án — AI của mọi thành viên chạy đúng các lệnh này để tự kiểm tra, không tự đoán.
6. **Gặp chỗ AI làm khó/sai lặp lại** → ghi 1 dòng vào `docs/improvement-backlog.md` để Tech Lead chỉnh bộ skill.

---

## Luồng bàn giao giữa các vai trò

```
Khách JP ──► BE /be-bridge ──► BA /ba-spec → /ba-user-story ──► PM /pm-breakdown
                                                                     │
        ◄── BE /be-bridge (deliverable) ◄── QA /qa-ut → /qa-it ◄── Dev /dev-analyze → /dev-implement → /dev-review → /dev-pr
```

---

## Developer

| # | Lệnh | Khi nào | Bạn nhận được |
|---|------|---------|---------------|
| 1 | `/dev-analyze` | Nhận issue, trước khi code | `analysis.md` với 2–3 phương án — **chọn 1 rồi mới code** |
| 2 | `/dev-implement` | Đã chọn phương án | Code liền mạch (xác nhận plan 1 lần) + tự chạy test/lint + `verification.md` |
| 3 | `/dev-review` | Code xong, test/lint đã pass | Review code + kiến trúc + security trong 1 lần |
| 4 | `/dev-pr` | Review đạt | PR description chuẩn |

**Khi cần**: `/dev-debug` (bug không rõ nguyên nhân) · task **tiny** (sửa text, config nhỏ, không đổi hành vi) → sửa thẳng + chạy lint/test, bỏ bước 1.
**Ví dụ nói tự nhiên**: "phân tích issue #45" · "bắt đầu implement theo phương án B" · "review code trước merge" · "tạo PR".

## QA

| # | Lệnh | Khi nào | Bạn nhận được |
|---|------|---------|---------------|
| 1 | `/qa-ut` | Có spec / dev bắt đầu code | UT plan (単体テスト仕様書); AI chạy test và điền sẵn pass/fail, bạn xác nhận + chạy TC thủ công |
| 2 | `/qa-it` | Sau khi UT pass | IT/E2E plan + ghi kết quả |
| 3 | `/qa-bug` | Phát hiện lỗi | Bug report chuẩn, đủ để dev fix |
| 4 | `/qa-regression` | Trước release | Checklist go/no-go |

**Khi cần**: `/qa-testplan` (test strategy cho feature lớn).
**Ví dụ**: "tạo unit test plan cho TASK-123" · "viết bug report: login lỗi trên Safari".

## BA

| # | Lệnh | Khi nào | Bạn nhận được |
|---|------|---------|---------------|
| 1 | `/ba-spec` | Có requirement (BE đã dịch/clarify) | `requirements.md` có cấu trúc + câu hỏi làm rõ |
| 2 | `/ba-user-story` | Spec đã chốt | User Stories + Acceptance Criteria |

**Khi cần**: `/pm-ideate` (ý tưởng còn mơ hồ) · `/ba-reverse` (nhận codebase cũ từ vendor khác).

## Bridge Engineer

| # | Lệnh | Khi nào | Bạn nhận được |
|---|------|---------|---------------|
| 1 | `/be-bridge` | Nhận yêu cầu JP **và** trước khi gửi deliverable cho khách | Spec VN + bản JP + `deliverable.html` song ngữ |
| 2 | `/be-changerequest` | Khách đổi spec giữa chừng | 変更依頼書 + impact analysis + approval trail |
| 3 | `/be-glossary` | Gặp thuật ngữ mới / dịch không thống nhất | Glossary JP-VN-EN cập nhật |

**Ví dụ**: "dịch yêu cầu JP này và liệt kê điểm chưa rõ" · "khách yêu cầu thay đổi màn hình đăng ký".

## PM

| # | Lệnh | Khi nào | Bạn nhận được |
|---|------|---------|---------------|
| 1 | `/pm-breakdown` | Có User Stories | Task có estimate + GitHub Issues |
| 2 | `/pm-status` | Báo cáo tuần / cho khách | Status report (HTML kanban khi gửi khách) |
| 3 | `/pm-release` | Trước mỗi release | リリースノート song ngữ |

**Khi cần**: `/pm-maintain` (dự án đã vào bảo trì → 月次保守報告書) · `/pm-handover` (thành viên rời team / kết thúc hợp đồng) · `/pm-kickoff` (dự án mới).

## Tech Lead

| # | Lệnh | Khi nào | Bạn nhận được |
|---|------|---------|---------------|
| 1 | (duyệt) | Dev báo task **high-risk** hoặc **Ask First** | Quyết định cho làm / đổi hướng |
| 2 | `/dev-review` | Review PR của dev | Review code + kiến trúc + security |
| 3 | `/arch-adr` | Có quyết định kỹ thuật cần lưu lại | ADR — trả lời được 「なぜこの設計?」 sau này |

**Khi cần**: `/sec-review` (hotfix cần check bảo mật nhanh) · `/ops-deploy` · `/ops-incident`.

---

## Không cần nhớ

Các skill còn lại (`/sm-*`, `/docs-*`, `/pm-dashboard`, `/pm-ideate`, `/arch-review`, `/dev-autopilot`…) là **tuỳ chọn**. Nói tự nhiên, AI sẽ gợi ý khi phù hợp. Danh mục đầy đủ ở `docs/workflows/role-guide.md`.
