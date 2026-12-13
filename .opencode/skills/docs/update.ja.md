---
name: docs:update
description: >
  タスク検証 + マージ後にベースライン文書（画面 + API）を更新。各タスクの最終ステップ。
  トリガー: 「文書を更新」「ベースラインを更新」「タスク完了後文書更新」「マージ後文書を同期」「画面文書を更新」「API 文書を更新」、または /docs:update と入力時。
---

# /docs:update
**ロール**: Developer / QA（検証後）
**目的**: タスク検証 + マージ後にベースライン文書（画面 + API）を更新する。これは全タスクの **最終** ステップ。

---

## 重要

ベースライン文書はチームの **信頼できる唯一の情報源（source of truth）**。誤った更新 = 技術的負債。
このスキルは常に人間のレビュー用に変更を提案し、自動で上書きすることはない。

---

## 実行ガイド

### Step 1 — サブエージェント生成: diff-reader

以下を読むサブエージェントを生成する:
- `git diff [base-branch]..HEAD -- docs/` — 文書はすでに変更されているか？
- `git diff [base-branch]..HEAD -- [src/]` — どのコードが変更されたか？
- `docs/tasks/[TASK-ID]/requirements.md` — 元の仕様

```
task(
  description: "Map merged code changes to baseline docs that need updating",
  prompt: "Read git diff and spec, return docs impact per agents/diff-reader.md spec.\n\nGIT DIFF:\n[git diff base-branch..HEAD]\n\nSPEC PATH: docs/tasks/[TASK-ID]/requirements.md\n\nBASELINE DOCS TO CHECK: [list docs/screens/ and docs/api/ files related to this task]",
  subagent_type: "explorer"
)
```

サブエージェントの戻り値: 文書に反映すべき変更のリスト。

### Step 1b — サブエージェント生成: doc-updater

diff-reader の出力を受け取った後、doc-updater を生成して更新案を作成する:

```
task(
  description: "Propose specific content changes for each baseline doc",
  prompt: "Create update proposals per agents/doc-updater.md spec.\n\nDIFF READER OUTPUT:\n[JSON from diff-reader]\n\nCURRENT DOC CONTENT:\n[Current content of each file in docs_update_needed]\n\nCHANGES SUMMARY:\n[changes_summary from diff-reader]",
  subagent_type: "oracle"
)
```

### Step 2 — ゲート: 更新スコープの確認

question({
  questions: [{
    question: "タスクは検証済み・マージ済みです。更新する文書のスコープを確認してください。",
    header: "Scope",
    options: [
      { label: "十分", description: "分析したスコープで網羅されている" },
      { label: "漏れあり", description: "見落とされた文書があり、スコープに追加が必要" },
    ]
  }]
})

**確認待ち。**

### Step 3 — 具体的な更新内容の提案

更新が必要な各ファイルについて、差分を明確に表示する:

```
## 更新案: docs/screens/[feature]/screen.md

### 追加:
[新しい内容]

### 変更:
~~[旧内容]~~ → [新内容]

### 削除:
~~[正確でなくなったため削除する内容]~~
```

**テンプレート参照**:
- 画面文書は `templates/baseline-screen.ja.md` に従う — 変更されたセクションのみ更新
- API 文書は `templates/baseline-api.ja.md` に従う — 変更された項目/挙動のみ更新

### Step 4 — ゲート: 各ファイルのレビュー

question({
  questions: [{
    question: "新しい内容は正確ですか？",
    header: "Accuracy",
    options: [
      { label: "正確", description: "更新内容は正しい" },
      { label: "誤り", description: "内容の修正が必要" },
    ]
  }, {
    question: "他に更新が必要で、私が見落とした情報はありますか？",
    header: "Missing",
    options: [
      { label: "なし", description: "すでに網羅されている" },
      { label: "あり", description: "追加すべき情報がある" },
    ]
  }]
})

**確認待ち。**

### Step 5 — 適用後

文書ファイルを書き込む前に、現在の HEAD コミットを取得する（マージ後であること — 未マージの場合はフィーチャーブランチの HEAD）:

```bash
git log -1 --format="%h %s"   # short-sha + commit message
```

その結果を使って、更新した各文書のメタデータ項目を記入する:
- `**Last updated**: [YYYY-MM-DD HH:mm JST]` — スキル実行時刻
- `**Updated by task**: [TASK-ID]`
- `**Commit**: \`[short-sha]\` — [commit message]`

テンプレート `templates/verification.ja.md` を使って `docs/tasks/[TASK-ID]/verification.md` を更新する。記入内容:
- **Verified by** + **Date** + **Status**
- 検証済み AC の一覧（AC-001、AC-002...）
- 更新した文書の一覧（screen.md、endpoint.md...）
- **Notes**: 将来の保守担当者向けの重要な所見

```
タスク [TASK-ID] は完全に完了しました:
✅ コードマージ済み
✅ ベースライン文書更新済み
✅ 検証記録保存済み

タスク文書一式: docs/tasks/[TASK-ID]/
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリース、`Last updated` には JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用（画面定義書 / API定義書は 基本設計書 に相当）
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## 文書更新の基本原則

- 文書は **現在の挙動** を記述する。履歴ではない
- 古い情報は削除する。コメントアウトしない
- 挙動が大きく変わった場合 → ADR の作成を検討（`/arch:adr`）
- コードと文書が矛盾する場合 → コードが source of truth。コードに合わせて文書を更新する
