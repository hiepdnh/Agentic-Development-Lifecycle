---
name: pm:dashboard
description: >
  スプリントカンバン、タスクヘルス、改善バックログを表示する静的 HTML ダッシュボードを生成。
  トリガー: 「ダッシュボードを作成」「スプリント進捗を見る」「sprint overview」「ダッシュボード表示」「ダッシュボード生成」、または /pm:dashboard と入力時。
---

# /pm:dashboard
**ロール**: プロジェクトマネージャー / 全ロール
**目的**: 既存の `docs/tasks/*/` を読み取り、`docs/dashboard.html`（カンバンビュー + ヘルステーブル + 改善バックログ）を生成する。ブラウザで開くだけ、サーバー不要。

---

## 実施ガイド

### ステップ 1 — ジェネレーターを実行

```bash
node bin/dashboard.js
```

デフォルト出力: `docs/dashboard.html`

カスタムパス:
```bash
node bin/dashboard.js --out /tmp/sprint-review.html
```

### ステップ 2 — ダッシュボードを開く

生成されたファイルをブラウザで開く:
- Windows: `start docs/dashboard.html`
- Mac: `open docs/dashboard.html`
- Linux: `xdg-open docs/dashboard.html`

### ステップ 3 — 結果報告

```
ダッシュボードを作成しました: docs/dashboard.html

内容:
- docs/tasks/ 内のタスク [N] 件
- カンバン: Discovery → Planning → Dev → Review → QA/Done
- スプリントヘルステーブル（ソート / フィルター可能）
- 改善バックログ項目 [N] 件

ブラウザでファイルを開いて確認してください。`node bin/dashboard.js` をいつでも再実行して更新できます。
```

### ステップ 4 — 最終ゲート

```
question({
  questions: [{
    question: "ダッシュボードを作成しました。次に何をしますか?",
    header: "Next step",
    options: [
      { label: "ダッシュボードを開く", description: "ダッシュボードファイルをブラウザで開く" },
      { label: "編集", description: "使用前にダッシュボードを調整する" },
      { label: "完了", description: "ダッシュボードは完成、これ以上の作業は不要" },
    ]
  }]
})
```

**確認待ち。**

---

## 注意事項

- ダッシュボードは **静的スナップショット** — タスク状態が変わったら再実行して更新する必要あり
- ステータスは `docs/tasks/[ID]/` 内のファイルの有無から導出:
  - `requirements.md` のみ → Discovery
  - `+ analysis.md` → Planning
  - `+ verification.md` → Dev / Pending PR
  - `+ pr.md` → In Review
  - `+ test-plan.md` → QA / Done
- リスクレーンは `analysis.md` 内の `Lane: tiny|normal|high-risk` から解析
- `docs/dashboard.html` はコミットしても（有用なスナップショット）、gitignore してもよい（チームの方針次第）
- ダッシュボードのセクション: Stats KPIs · Kanban · Activity timeline (audit + git) · Validation health doughnut · Skill heatmap · Growth counters · Sprint health table · Improvement backlog
- `npm run dashboard:watch` — ファイル変更時に自動再生成。ブラウザは手動でリロード（F5）

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
