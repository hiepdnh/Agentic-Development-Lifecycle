---
name: dev-pr
description: >
  コード変更から標準 PR ディスクリプションを生成、AC カバレッジ検証、タスク文書をリンク。
  トリガー: 「PR を作成」「PR description を書く」「pull request を準備」「PR 説明を作成」、
  "tạo PR"、"create PR"、または /dev-pr と入力時。
---

# Skill: /dev-pr
**ロール**: Developer  
**目的**: コード変更から標準 PR ディスクリプションを生成し、タスク文書にリンクし、ベースラインを更新する。

---

## Ask First Gates（該当する場合は PR 作成前に停止）

> 全リスト + 理由: `assets/ask-first-gates.ja.md`

PR に上記リストの機微な変更が含まれる場合 → Gate 2 で明確にフラグを立て、シニアの確認を待つ。

---

## 実行ガイド

### Step 0 — ゲート: レビュー確認

`docs/tasks/[TASK-ID]/review-log-R[N].md` のうち N が最大のもの（最新ラウンド — `/dev-review` は verdict に関係なく必ずこのファイルを書き出す）を探す。存在すれば `Meta.verdict` を読む:
- `approve` または `approve-with-fixes` → レビュー合格、Step 1 へ進む
- `request-changes` → 停止し、レビューログに未解決の `B-xx` blocking 項目があることをユーザーに伝える — 修正後に `/dev-review` を再実行すること。最新ラウンドの verdict が request-changes の間は PR を作成しない

`review-log-R*.md` ファイルが一つも存在しない場合（`/dev-review` 未実行）→ `AskUserQuestion` を使用:
- **質問**: `/dev-review` は実行・承認済みですか？
- 選択肢: `承認済み — 続行` / `未実施 — 先に /dev-review を実行`

ユーザーが未実施を選んだ場合 → 停止し、先に `/dev-review` を実行するよう案内する。

**確認待ち。**

---

### Step 1 — コンテキストの読み込み

ベースブランチを次の順で決定: ユーザーがコマンドで指定 → `git remote show origin` → ユーザーに質問。

サブエージェントを生成して以下を読む:
- `git diff <BASE_BRANCH>..HEAD` — 変更内容
- `docs/tasks/[TASK-ID]/analysis.md` — 選択された方式
- `docs/tasks/[TASK-ID]/requirements.md` — 検証対象の AC
- `docs/tasks/[TASK-ID]/verification.md` — セルフテスト結果（あれば）

```
Agent(
  subagent_type: "diff-reader",
  description: "Read git diff and map changes to AC coverage",
  prompt: "Read the git diff and spec, return AC coverage per agents/diff-reader.md spec.\n\nGIT DIFF:\n[git diff <BASE_BRANCH>..HEAD]\n\nBASE_BRANCH: <determined branch name>\n\nSPEC PATH: docs/tasks/[TASK-ID]/requirements.md\n\nBASELINE DOCS TO CHECK: [list relevant docs/screens/ and docs/api/ files]",
  model: "haiku"
)
```

サブエージェントの返却内容: 変更概要、変更ファイル、AC カバレッジ、テスト結果（あれば）。

### Step 2 — ゲート: カバレッジ確認

```
## コード変更を読み、以下を確認しました:

**変更ファイル**: [N ファイル]
**AC カバレッジ**:
- ✅ AC-001: [ファイル X でカバー]
- ✅ AC-002: [ファイル Y でカバー]
- ⚠️ AC-003: [カバーされているか不明 — 要確認]

**テスト**:
- 単体テスト: [あり/なし/一部]
- 結合テスト: [あり/なし]

| # | 質問 | 選択肢 |
|---|------|--------|
| 1 | AC-003 — カバーされていますか？ | A: はい — ファイル: ___ / B: 未カバー / C: 対象外 / D: その他: ___ |
| 2 | PR に記載すべき破壊的変更（breaking change）はありますか？ | A: なし / B: あり — 内容: ___ / C: その他: ___ |
| 3 | この PR のレビュアーは誰ですか？ | _(ユーザー名を入力)_ |
```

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

PR にすでにレビュアーからのレビューコメントがある場合（再レビューサイクル）、質問する:

```
## 解決すべきレビューコメントはありますか？

| | 選択 |
|---|------|
| A | はい — pr-resolver エージェントを生成して分析・修正案を提示 |
| B | いいえ — このステップをスキップ |
```

**A を選択した場合**、サブエージェントを生成:

```
Agent(
  subagent_type: "pr-resolver",
  description: "pr-resolver: analyze review comments and propose fixes",
  prompt: "[per agents/pr-resolver.md input contract]\n\nPR NUMBER: [N]\nCOMMENTS: [paste from GitHub/GitLab]\nDIFF CONTEXT: [summarized git diff main..HEAD]",
  model: "sonnet"
)
```

pr-resolver の結果を提示する — blocking コメントを先に、優先度順に並べる。

**修正を実装する前に、各 blocking 項目について確認待ち。**

### Step 4 — 最終ゲート

```
PR ディスクリプションのドラフトを作成しました。

| # | 質問 | 選択肢 |
|---|------|--------|
| 1 | 「Notes for Reviewer」に追記することはありますか？ | A: 不要 / B: 追記: ___ / C: その他: ___ |
| 2 | マージ後に更新が必要な文書はどれですか？ | A: なし / B: 画面文書 — パス: ___ / C: API 文書 — パス: ___ / D: その他: ___ |
| 3 | マージ前にコミットを squash しますか？ | A: はい / B: 不要 / C: その他: ___ |

PR が承認・マージされたら、/docs-update を実行してベースライン文書を更新してください。
```

**確認待ち。**

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
