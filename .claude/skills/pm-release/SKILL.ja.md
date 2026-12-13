---
name: pm-release
description: >
  マージ済み PR + クローズ済み Issue から自動でリリースノートを生成。JP 顧客またはステークホルダーへの各リリース前に使用。
  トリガー: 「リリースノートを作成」「リリースノートを書く」「スプリント changelog」「JP 顧客向けリリースノート」「リリース変更まとめ」
  「generate release notes」「write changelog」、または /pm-release と入力時。
---

# Skill: /pm-release
**ロール**: PM / Bridge Engineer
**目的**: マージ済み PR + クローズ済み Issue からリリースノートを生成 — JP 顧客へ正式な成果物として送付できる品質で作成する。

---

## 実施手順

### ステップ 1 — ゲート: リリース範囲の定義

`AskUserQuestion` tool で確認:

- **バージョン/スプリント**: Release v[X.Y.Z] / Sprint [N] / Hotfix [日付]
- **対象読者**: チーム内部 / 日本の顧客 / マネジメント / 一般公開
- **出力形式**: HTML（JP 送付に推奨） / Markdown（Slack/Notion/commit） / 両方

**確認待ち。**

### ステップ 2 — データ収集

サブエージェントを生成して読み取る:

```
Agent(
  description: "Collect release data from git and task docs",
  prompt: "Read the following and return structured JSON:
  1. git log --oneline --merges [base-tag]..HEAD — list of merged PRs
  2. git tag --sort=-version:refname | head -5 — recent tags
  3. List all docs/tasks/*/requirements.md for tasks completed this sprint
  4. List docs/tasks/*/verification.md for sign-off status

  Return JSON: { mergedPRs: [...], closedTasks: [...], openTasks: [...], tagHistory: [...] }
  Read only, no changes.",
  model: "haiku"
)
```

### ステップ 3 — 変更の分類

PR タイトル + タスク説明から自動分類:

| カテゴリ | ベトナム語 | 日本語 |
|----------|-----------|--------|
| New Feature | Tính năng mới | 新機能 |
| Bug Fix | Sửa lỗi | バグ修正 |
| Improvement | Cải tiến | 改善 |
| Performance | Hiệu năng | パフォーマンス改善 |
| Security | Bảo mật | セキュリティ |
| Breaking Change | Thay đổi không tương thích | 互換性のない変更 |
| Maintenance | Bảo trì nội bộ | メンテナンス |

### ステップ 4 — リリースノートの生成

#### HTML 形式（オプション A — JP 送付用）

テンプレート `templates/html-artifact.html` から `docs/reports/release-[version]-[date].html` を生成:

- ヘッダー: Release [version] · [日付 JST] · バッジ「リリース済み」
- セクション **新機能 / New Features**: ✨ アイコン付きカード、説明は JP + VN
- セクション **バグ修正 / Bug Fixes**: 🐛 アイコン付きカード
- セクション **改善 / Improvements**: ⚡ アイコン付きカード
- セクション **⚠️ 互換性のない変更 / Breaking Changes**: 該当があれば赤色でハイライト
- フッター: リポジトリへのリンク、PR 一覧、BE 連絡先

`@media print`: メール転送や JP 顧客向け PDF 添付用に、きれいな A4 レイアウトにする。

#### Markdown 形式（オプション B — commit/Slack）

テンプレート `templates/release-notes.ja.md` を使って `docs/reports/release-[version]-[date].md` を作成。

ステップ 3 で分類した変更リストから記入:
- **Added（追加）**: 新機能
- **Changed（変更）**: 既存機能の改善
- **Deprecated（非推奨）**: 将来のリリースで削除予定の機能 + 移行パス
- **Removed（削除）**: 削除された機能
- **Fixed（修正）**: Issue 参照付きのバグ修正
- **Security（セキュリティ）**: セキュリティパッチ（該当する場合は CVE）
- **Breaking Changes（互換性のない変更）**: 移行ガイド付き
- **Merged PRs / Closed Issues**: git log データからの完全な一覧表

### ステップ 5 — 最終ゲート

```
## リリースノート v[X.Y.Z] を作成しました。

| # | 質問 | 選択肢 |
|---|------|--------|
| 1 | 漏れている変更はありますか? | A: なし / B: あり — 追加: ___ / C: その他: ___ |
| 2 | 互換性のない変更は十分明確に記述されていますか? | A: 十分明確 / B: 移行ガイドが必要 / C: 互換性のない変更なし / D: その他: ___ |
| 3 | 誰に送付しますか? | A: JP 顧客（BE 経由） / B: チーム内部 Slack / C: 両方 / D: その他: ___ |

JP へ送付する場合の次のステップ:
- 送付前に BE が日本語セクションをレビュー
- リグレッションテスト結果を添付（/qa-regression から）
```

**確認待ち。**

---

## ルール

- 互換性のない変更: 必ず移行ガイドを含める — 「breaking change あり」とだけ書かない
- リリースノートの JP セクション: `templates/jp-vn-en-glossary.md` の用語を使用
- 実装済みの変更依頼（CR）: CR 番号と JP 承認日を明記して列挙
- HTML ファイル: `docs/reports/` に保存（リリース履歴を残すため commit 可）

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
