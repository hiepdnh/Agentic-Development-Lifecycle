---
name: ba:user-story
description: >
  仕様をユーザーストーリーと標準受け入れ基準に変換、PM が Issue 作成可能な形式に。
  トリガー: 「ユーザーストーリーを作成」「user story を書く」「仕様をストーリーに分解」「AC を作成」「create user stories」、または /ba:user-story と入力時。
---

# /ba:user-story
**ロール**: Business Analyst  
**目的**: 仕様を標準的な受け入れ基準 (AC) 付きのユーザーストーリーに変換し、PM がそのまま Issue を作成できる状態にする。

---

## 実施手順

### ステップ 1 — 既存の仕様を読む

`docs/tasks/[TASK-ID]/requirements.md` が存在すれば読み込む。存在しない場合は、先に `/ba:spec` を実行するようユーザーに依頼する。

### ステップ 2 — ゲート: スコープの確認

```
## 仕様 [機能名] からユーザーストーリーを作成します

仕様には [N] 件のユースケースと [M] 件の受け入れ基準があります。
```

<!-- Gate: Confirm story creation scope -->
question({
  questions: [{
    question: "希望する粒度は?",
    header: "Granularity",
    options: [
      { label: "1 ユースケース = 1 ストーリー", description: "ユースケースと 1 対 1 で対応" },
      { label: "機能単位でグループ化", description: "複数のユースケースを 1 ストーリーにまとめる" },
      { label: "ユースケースより細かく", description: "個々のユースケースより詳細に分割" }
    ]
  }, {
    question: "ストーリーの形式は?",
    header: "Format",
    options: [
      { label: "As a..., I want..., so that...", description: "標準的なユーザーストーリー形式" },
      { label: "別の形式", description: "希望する形式を説明します" }
    ]
  }, {
    question: "紐付ける既存の Epic はありますか?",
    header: "Epic",
    options: [
      { label: "あり", description: "既存の Epic がある — 名称 / リンクを提供します" },
      { label: "なし", description: "Epic は存在しない" }
    ]
  }]
})

**確認待ち。**

### ステップ 3 — ユーザーストーリーの作成

テンプレート `templates/user-story.ja.md` を使って各ユーザーストーリーを作成する。

### ステップ 4 — 最終ゲート: レビュー + 優先順序の提案

```
## [N] 件のユーザーストーリーを作成しました:

| ID | 名称 | 優先度 | 見積もり | 依存関係 |
|----|------|--------|----------|----------|
| US-001 | | | | |

**推奨実装順序**（依存関係と価値に基づく）:
1. US-XXX — [理由]
2. US-XXX — [理由]
```

<!-- Final Gate: Review stories -->
question({
  questions: [{
    question: "見積もりは妥当ですか?",
    header: "Estimate",
    options: [
      { label: "妥当", description: "見積もりは適切" },
      { label: "高すぎる", description: "見積もりを下げるべきストーリーを指摘します" },
      { label: "低すぎる", description: "見積もりを上げるべきストーリーを指摘します" }
    ]
  }, {
    question: "デモしやすくするため、さらに分割できるストーリーはありますか?",
    header: "Split",
    options: [
      { label: "不要", description: "ストーリーは十分に小さい" },
      { label: "あり", description: "分割が必要なストーリーを指摘します" }
    ]
  }, {
    question: "後のスプリントに延期すべきストーリーはありますか?",
    header: "Defer",
    options: [
      { label: "なし", description: "すべて今スプリントのストーリー" },
      { label: "あり", description: "延期が必要なストーリーを指摘します" }
    ]
  }]
})

**確認待ち。**

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## 出力ファイル

- `docs/tasks/[TASK-ID]/requirements.md` の User Stories セクションを更新
- PM が `/pm:breakdown` で GitHub Issues を作成できる状態にする
