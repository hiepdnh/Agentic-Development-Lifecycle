---
name: dev:pr
description: >
  コード変更から標準 PR ディスクリプションを生成、AC カバレッジ検証、タスク文書をリンク。
  トリガー: 「PR を作成」「PR description を書く」「pull request を準備」「PR 説明を作成」、
  "tạo PR"、"create PR"、または /dev:pr と入力時。
---

# /dev:pr
**ロール**: Developer  
**目的**: コード変更から標準 PR ディスクリプションを生成し、タスク文書にリンクし、ベースラインを更新する。

---

## Ask First Gates（該当する場合は PR 作成前に停止）

> 全リスト + 理由: `assets/ask-first-gates.ja.md`

PR に上記リストの機微な変更が含まれる場合 → Gate 2 で明確にフラグを立て、シニアの確認を待つ。

---

## 実行ガイド

### Step 0 — ゲート: レビュー状況の確認

`docs/tasks/[TASK-ID]/review-log-R[N].md` のうち N が最大のもの（最新ラウンド — `/dev:review` は verdict に関係なく必ずこのファイルを書き出す）を探す。存在すれば `Meta.verdict` を読む:
- `approve` または `approve-with-fixes` → レビュー合格、Step 1 へ進む
- `request-changes` → 停止し、未解決の `B-xx` blocking 項目があることをユーザーに伝える — 先に `/dev:review` を再実行すること

`review-log-R*.md` ファイルが一つも存在しない場合 → `question` ツールを使用:

question({
  questions: [{
    question: "/dev:review は実行・承認済みですか？",
    header: "Reviewed?",
    options: [
      { label: "承認済み", description: "PR 作成を続行" },
      { label: "未実施", description: "先に /dev:review を実行" },
    ]
  }]
})

ユーザーが「未実施」を選んだ場合 → 停止し、先に `/dev:review` を実行するよう案内する。

**確認待ち。**

---

### Step 1 — コンテキストの読み込み

ベースブランチを次の順で決定: ユーザーがコマンドで指定 → `git remote show origin` → ユーザーに質問。

サブエージェントを生成して読み込む:

task(
  description: "Read git diff and map changes to AC coverage",
  prompt: "Read the git diff and spec, return AC coverage per agents/diff-reader.md spec.\n\nGIT DIFF:\n[git diff <BASE_BRANCH>..HEAD]\n\nBASE_BRANCH: <決定したブランチ名>\n\nSPEC PATH: docs/tasks/[TASK-ID]/requirements.md\n\nBASELINE DOCS TO CHECK: [list relevant docs/screens/ and docs/api/ files]",
  subagent_type: "explorer"
)

サブエージェントの返却内容: 変更概要、変更ファイル、AC カバレッジ、テスト結果（あれば）。

### Step 2 — ゲート: カバレッジ確認

`question` ツールを使用:

question({
  questions: [{
    question: "全ての AC が完全にカバーされていますか？",
    header: "AC Coverage",
    options: [
      { label: "全てカバー", description: "全 AC がカバーされている" },
      { label: "一部不足", description: "カバーされていない AC がある" },
      { label: "破壊的変更あり", description: "PR に明記が必要" },
    ]
  }, {
    question: "この PR のレビュアーは誰ですか？",
    header: "Reviewers",
    options: [
      { label: "Team lead", description: "テックリードによるレビュー" },
      { label: "Peer", description: "チームメンバーによるレビュー" },
    ]
  }]
})

### Step 3 — PR ディスクリプション作成

テンプレート `templates/pr-description.ja.md` を使って PR ディスクリプションを作成する。

diff-reader の出力と AC カバレッジデータから全セクションを埋める:
- **Summary**: コンテキストから 2〜3 文
- **Links**: issue 番号、spec パス、analysis パス
- **Acceptance Criteria**: requirements.md から、テスト証跡とともに各項目を [x] でマーク
- **Changes table**: diff-reader のファイル一覧から
- **How to Test**: verification.md の T ステップから（手動確認手順 T-01...T-N）
- **Breaking Changes**: Gate 2 の回答から
- **Notes for Reviewer**: Gate 2 の回答から
- **Release Notes Summary**: changelog 用の 1 行説明
- **Docs to Update**: verification.md の文書リストから

### Step 3b — PR コメントリゾルバー（オプトイン）

PR にすでにレビュアーからのレビューコメントがある場合（再レビューサイクル）、`question` ツールを使用:

question({
  questions: [{
    question: "解決すべきレビューコメントはありますか？",
    header: "Comments?",
    options: [
      { label: "はい", description: "pr-resolver エージェントを生成して分析・修正案を提示" },
      { label: "いいえ", description: "このステップをスキップ" },
    ]
  }]
})

**「はい」を選択した場合**、サブエージェントを生成:

task(
  description: "pr-resolver: analyze review comments and propose fixes",
  prompt: "[agents/pr-resolver.md input contract に従う]\n\nPR NUMBER: [N]\nCOMMENTS: [GitHub/GitLab から貼り付け]\nDIFF CONTEXT: [git diff main..HEAD の要約]",
  subagent_type: "oracle"
)

pr-resolver の結果を提示する — blocking コメントを先に、優先度順に並べる。

**修正を実装する前に、各 blocking 項目について確認待ち。**

### Step 4 — 最終ゲート

`question` ツールを使用:

question({
  questions: [{
    question: "PR ディスクリプションの準備ができました。追記することはありますか？",
    header: "Final check",
    options: [
      { label: "準備完了", description: "PR ディスクリプション OK、PR を作成" },
      { label: "メモ追加", description: "Notes for Reviewer の追記が必要" },
      { label: "文書更新", description: "マージ後に更新する文書を記載する必要あり" },
    ]
  }]
})

PR が承認・マージされたら、`/docs:update` を実行してベースライン文書を更新する。

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
