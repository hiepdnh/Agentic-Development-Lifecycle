---
name: arch:review
description: >
  設計判断のレビュー、アーキテクチャ問題の検出、改善提案。
  トリガー: 「設計をレビュー」「アーキテクチャを確認」「architecture review」「技術判断をレビュー」「設計に問題ないか」「review design」、または /arch:review と入力時。
---

# /arch:review
**ロール**: Tech Lead / Architect  
**目的**: 設計判断（パターン、DB スキーマ、API 契約など）をレビューし、アーキテクチャ上の問題を検出して改善を提案する。

---

## 実施手順

### ステップ 1 — 入力の受け取り

入力は以下のいずれか:
- レビュー対象の設計判断の説明
- コードスニペット / 図
- PR リンク
- 仕様書

### ステップ 2 — ゲート: レビュー範囲の確認

question({
  questions: [{
    question: "レビューの重点はどの観点ですか?",
    header: "Focus",
    options: [
      { label: "スケーラビリティ", description: "設計の拡張性を確認" },
      { label: "セキュリティ", description: "セキュリティ脆弱性を検出" },
      { label: "保守性", description: "コードが保守しやすいか" },
      { label: "パフォーマンス", description: "ボトルネックを探す" },
      { label: "すべて", description: "全観点を総合的にレビュー" },
    ]
  }, {
    question: "関連する ADR はありますか?",
    header: "ADR",
    options: [
      { label: "あり", description: "ADR が存在する。読み込みます" },
      { label: "なし", description: "この設計に関する ADR はない" },
    ]
  }]
})

**確認待ち。**

### ステップ 3 — 分析とレビュー

以下の観点で評価する:

**1. 正確性 (Correctness)** — ロジックは正しいか?
**2. スケーラビリティ (Scalability)** — 負荷増加に耐えられるか?
**3. 保守性 (Maintainability)** — 将来のチームメンバーが理解・修正できるか?
**4. セキュリティ (Security)** — 攻撃対象領域 (attack surface) はあるか?
**5. パフォーマンス (Performance)** — ボトルネックはどこか?
**6. 結合度 (Coupling)** — 他モジュールへの依存が強すぎないか?
**7. テスト容易性 (Testability)** — テストしやすいか?

### ステップ 4 — 結果の提示

```
## アーキテクチャレビュー: [名称]

### 🟢 良い点
- [良い点 1]
- [良い点 2]

### 🔴 重大な問題（マージ前に必ず修正）
| ID | 問題 | 影響 | 修正案 |
|----|------|------|--------|
| | | | |

### 🟡 改善推奨（ブロッキングではない）
| ID | 問題 | 提案 |
|----|------|------|
| | | |

### 💡 長期的な提案
- [後で検討すべき改善]

### 確認したい質問

| # | 質問 | 選択肢 |
|---|------|--------|
| 1 | [根拠が明確でない設計判断] | _(記入)_ |
| 2 | [文書化されていないトレードオフ] | _(記入)_ |
```

### ステップ 5 — ゲート: ディスカッション

question({
  questions: [{
    question: "レビュー後 — 提案は現在のスケジュール内で実施可能ですか?",
    header: "Discussion",
    options: [
      { label: "対応する", description: "提案は実施可能。実装する" },
      { label: "実施不可", description: "現在のスケジュールでは実施できない" },
      { label: "要議論", description: "判断前にさらに議論が必要" },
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
