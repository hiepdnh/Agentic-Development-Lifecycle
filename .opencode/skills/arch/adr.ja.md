---
name: arch:adr
description: >
  重要なアーキテクチャ判断を文書化するため Architecture Decision Record (ADR) を作成。
  トリガー: 「ADR を作成」「アーキテクチャ判断を文書化」「ADR を書く」「設計判断を記録」「record design decision」、または /arch:adr と入力時。
---

# /arch:adr
**ロール**: Tech Lead / Architect  
**目的**: 重要なアーキテクチャ判断を ADR (Architecture Decision Record) として文書化し、後の「なぜこの設計?」という問い合わせに備える。

---

## 実施手順

### ステップ 1 — ゲート: コンテキスト収集

question({
  questions: [{
    question: "この判断に至った課題 / 背景は何ですか?",
    header: "Context",
    options: [
      { label: "説明します", description: "詳細な背景を提供します" },
    ]
  }, {
    question: "どの選択肢を検討しましたか?",
    header: "Options",
    options: [
      { label: "列挙します", description: "検討した選択肢を提供します" },
    ]
  }]
})

**確認待ち。**

### ステップ 2 — ADR 作成

テンプレート `templates/adr.ja.md` を使ってファイル `docs/decisions/ADR-[NNN]-[slug].md` を作成する。

全セクションを記入する:
- **背景 (Context)**: 判断に至った状況 + 制約
- **決定 (Decision)**: 明確に断定し、曖昧にしない
- **検討した選択肢 (Options Considered)**: 採用案を含め最低 2 案
- **結果 (Consequences)**: ポジティブ + ネガティブ / トレードオフ
- **再検討の条件 (Conditions to Revisit)**: 具体的なトリガー（「必要な時」は不可）

### ステップ 3 — 最終ゲート

question({
  questions: [{
    question: "ADR が完成しました。「ネガティブな結果」は十分に正直に書かれていますか?",
    header: "Review",
    options: [
      { label: "十分", description: "トレードオフは十分に記載されている" },
      { label: "追記が必要", description: "記載されていないネガティブな結果がある" },
    ]
  }, {
    question: "承認前にレビューが必要なメンバーはいますか?",
    header: "Reviewers",
    options: [
      { label: "不要", description: "すぐに承認可能" },
      { label: "レビュー必要", description: "先に他のメンバーのレビューが必要" },
    ]
  }]
})

**確認待ち。**

確認後、ステータスを「Accepted（承認済み）」に更新します。

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
