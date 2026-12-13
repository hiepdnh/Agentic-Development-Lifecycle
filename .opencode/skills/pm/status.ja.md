---
name: pm:status
description: >
  複数ソースからスプリントステータスを集約、ステークホルダー向け迅速ステータスレポート生成。
  トリガー: 「スプリント報告」「ステータスレポート」「進捗まとめ」「sprint health」「PM 向けアップデート」「顧客向けレポート」、または /pm:status と入力時。
---

# /pm:status
**ロール**: プロジェクトマネージャー (PM)
**目的**: 複数ソースからスプリント/プロジェクトのステータスを集約し、ステークホルダー向けの簡潔なレポートを生成する。

---

## 実施手順

### ステップ 1 — 情報収集

ユーザーに以下の提供を依頼する（または利用可能なコンテキストから読み取る）:
- スプリント内の Issue/タスク一覧とそのステータス
- 既知のブロッカー
- スプリントの残り期間

### ステップ 2 — ゲート: レポート範囲の確認

```
## Sprint [N] のステータスレポートを作成します。

まとめる前に、以下を教えてください:
```

```
question({
  questions: [{
    question: "このレポートの対象者は?",
    header: "Audience",
    options: [
      { label: "チーム内部", description: "チーム内部向けレポート" },
      { label: "ステークホルダー", description: "ステークホルダー向けレポート" },
      { label: "マネジメント", description: "マネジメント向けレポート" },
      { label: "JP 顧客", description: "日本の顧客向けレポート" },
    ]
  }, {
    question: "希望する形式は?",
    header: "Format",
    options: [
      { label: "HTML ダッシュボード", description: "ステークホルダー/JP 顧客に推奨" },
      { label: "Markdown", description: "Slack/Notion に投稿" },
      { label: "プレーンテキスト", description: "簡易サマリ" },
    ]
  }, {
    question: "特に強調したい指標は?",
    header: "Metrics",
    options: [
      { label: "ベロシティ", description: "スプリントベロシティを強調" },
      { label: "バーンレート", description: "バーンレートを強調" },
      { label: "ブロッカー", description: "ブロッカーを強調" },
      { label: "なし", description: "特別な指標は不要" },
    ]
  }]
})
```

**確認待ち。**

### ステップ 3 — ステータスレポートの生成

**形式はゲート 2 で決定**:
- **HTML ダッシュボード**（ステークホルダー / JP 顧客向けのデフォルト）: テンプレート `templates/html-artifact.html` から `docs/reports/sprint-[N]-status.html` を生成
- **Markdown**: チャット内にインライン生成、または `docs/reports/sprint-[N]-status.md` に保存 — 下記の Markdown テンプレートを使用
- **テキスト**: チャット内に 1 画面分のサマリ

#### HTML 形式

テンプレートに注入する内容:
- ヘッダー: Sprint [N] · ベロシティバッジ（X/Y ポイント） · バーンレートピル（ok/warn/err）
- セクション「カンバンビュー」: CSS grid で Done / In Progress / Blocked / To Do の 4 列、各カードが 1 タスク
- リスク & アクション用の `<table data-sortable>`、影響度（Impact）列はピルで表示
- タスク一覧用のフィルター `<input type="search" data-filter="...">`
- `@media print` で JP 顧客へメール転送する際にきれいな A4 印刷を保証

HTML ファイルは commit しない（`docs/tasks/` 内の場合）。`docs/reports/` に保存すれば commit 可能 — プロジェクトの保管ニーズに応じて判断する。

#### Markdown 形式（フォールバック）

```markdown
# Sprint [N] ステータスレポート
**日付**: [日付]
**PM**: [氏名]

## 🟢 概要
[全体状況の 1-2 文サマリ]

## ✅ 完了
| タスク | 担当者 | ストーリーポイント |
|--------|--------|-------------------|
| | | |

## 🔄 進行中
| タスク | 担当者 | 進捗 % | 完了見込み |
|--------|--------|--------|-----------|
| | | | |

## ⛔ ブロック中
| タスク | ブロッカー | 対応が必要な人 | 期限 |
|--------|-----------|---------------|------|
| | | | |

## 📋 未着手
| タスク | 優先度 | スプリントリスク |
|--------|--------|-----------------|
| | | |

## 📊 スプリントヘルス
- **ベロシティ**: [X] ポイント完了 / [Y] ポイント計画
- **バーンレート**: 順調 / リスクあり / 遅延
- **スコープ変更**: [あれば記述]

## 🚨 リスク & アクション
| リスク | 影響度 | 軽減策 | 担当者 |
|--------|--------|--------|--------|
| | | | |

## 📅 重要な日程
- [今後のイベント/デッドライン]
```

### ステップ 4 — 最終ゲート

```
question({
  questions: [{
    question: "ステータスを誤解している Issue はありますか?",
    header: "Accuracy",
    options: [
      { label: "なし", description: "ステータスは正確" },
      { label: "あり", description: "一部 Issue のステータスが誤り — 修正が必要" },
    ]
  }, {
    question: "私が触れていない、把握済みのリスクはありますか?",
    header: "Risks",
    options: [
      { label: "なし", description: "追加のリスクなし" },
      { label: "あり", description: "レポートに追加すべきリスクがある" },
    ]
  }, {
    question: "トーンは対象者に適切ですか?",
    header: "Tone",
    options: [
      { label: "適切", description: "トーンは適切" },
      { label: "よりフォーマルに", description: "よりフォーマルなトーンに調整が必要" },
      { label: "よりカジュアルに", description: "よりカジュアルなトーンに調整が必要" },
    ]
  }]
})
```

**確認待ち。**

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
