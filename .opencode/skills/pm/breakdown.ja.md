---
name: pm:breakdown
description: >
  Epic/ユーザーストーリーを見積もり付き具体タスクに分解、標準 GitHub/GitLab Issues を作成。
  トリガー: 「Epic を分解」「ストーリーからタスク作成」「機能を分解」「GitHub Issues を作成」「GitLab Issues を作成」「スプリントプランニング」「タスク見積もり」、または /pm:breakdown と入力時。
---

# /pm:breakdown
**ロール**: プロジェクトマネージャー
**目的**: Epic/ユーザーストーリーを具体的なタスクに分解し、標準テンプレートで GitHub/GitLab Issues を作成する。

---

## 実施ガイド

### ステップ 1 — 入力の読み込み

受け付けるもの: Epic の説明、ユーザーストーリー、または PM からの直接の依頼。
`docs/tasks/[TASK-ID]/requirements.md` があれば読む。

### ステップ 2 — ゲート: 分解前の明確化

```
question({
  questions: [{
    question: "Issue にはどのプラットフォームを使用しますか?",
    header: "Platform",
    options: [
      { label: "GitHub (gh CLI)", description: "gh issue create を使用" },
      { label: "GitLab (glab CLI)", description: "glab issue create を使用" },
      { label: "Generate markdown only", description: "Issue を自動作成しない" },
    ]
  }, {
    question: "このスプリントの開発者数とキャパシティ（人日またはストーリーポイント）は?",
    header: "Capacity",
    options: [
      { label: "入力する", description: "開発者数とキャパシティを入力" },
    ]
  }, {
    question: "特定のマイルストーン / 期限はありますか?",
    header: "Milestone",
    options: [
      { label: "あり", description: "特定のマイルストーン / 期限がある" },
      { label: "なし", description: "マイルストーンはまだない" },
    ]
  }, {
    question: "チームはどのラベル規約を使用していますか?（例: backend, flutter, P0, testing）",
    header: "Labels",
    options: [
      { label: "入力する", description: "ラベルのリストを入力" },
    ]
  }]
})
```

**確認待ち。**

### ステップ 3 — タスク分解案の提示（2〜3 案）

```
## 分解案が [N] 通りあります:

### 案 A: [名称] — [主なメリット]
[見積もり付きタスクリスト]
- メリット: [...]
- デメリット: [...]

### 案 B: [名称] — [主なメリット]
[見積もり付きタスクリスト]
- メリット: [...]
- デメリット: [...]

**推奨**: [理由] のため、案 [X] を推奨します。
どの案にしますか? または組み合わせますか?
```

### ステップ 4 — GitHub Issue フォーマットの作成

PM の確認後、テンプレート `templates/github-issue.ja.md` を使用して Issue 内容を作成。

すべてのフィールドを記入:
- **TASK-ID** と分解結果のタスク名
- **種別**: Feature / Bug / Tech Debt / Refactor
- **優先度**: High / Medium / Low（ステップ 3 で決定）
- **見積もり**: 確定した見積もりから
- **スプリント**: 現在の Sprint N
- **受け入れ基準**: タスクの requirements.md から
- **技術メモ**: 開発者向けの重要な技術メモ
- **ラベル**: ステップ 2 で選択したチーム規約に従う

### ステップ 5 — 作成前の最終ゲート

```
question({
  questions: [{
    question: "準備した [N] 件の Issue — 優先度や見積もりの調整が必要なものは?",
    header: "Review",
    options: [
      { label: "すべて OK", description: "調整不要" },
      { label: "調整が必要", description: "一部の Issue で優先度 / 見積もりの変更が必要" },
    ]
  }, {
    question: "依存関係: 互いに依存する Issue はありますか?",
    header: "Deps",
    options: [
      { label: "なし", description: "依存関係なし" },
      { label: "あり", description: "Issue 間に依存関係がある" },
    ]
  }, {
    question: "Issue を作成してよろしいですか?",
    header: "Confirm",
    options: [
      { label: "すべて作成", description: "すべての Issue を作成" },
      { label: "個別に選択", description: "Issue を 1 件ずつ作成" },
    ]
  }]
})
```

**確認待ち。**

---

### ステップ 6 — プラットフォーム上で Issue を作成

#### GitLab を使用する場合（`glab` CLI）

`glab` が認証済みか確認:
```bash
glab auth status
```

テンプレートを使用して Issue を 1 件ずつ作成（バッチではなく順次実行）:
```bash
glab issue create \
  --title "[TASK-ID] Task name" \
  --description "$(cat <<'EOF'
## Description
[Task description]

## Links
- Spec: docs/tasks/[TASK-ID]/requirements.md

## Acceptance Criteria
- [ ] AC-001: ...
- [ ] AC-002: ...

## Definition of Done
- [ ] Code complete + unit tests pass
- [ ] Code review approved
- [ ] Demo to BA/PM
EOF
)" \
  --label "P0,backend,flutter" \
  --assignee "username" \
  --milestone "Sprint N"
```

Issue の作成に成功するたびに、確認のため Issue URL を出力:
```
✅ Issue を作成しました: https://gitlab.com/[org]/[repo]/-/issues/[number]
```

`glab` が未インストールまたは未認証の場合は、手順を案内:
```bash
# Install glab
brew install glab          # macOS
# or: https://gitlab.com/gitlab-org/cli#installation

# Auth
glab auth login
```

#### GitHub を使用する場合（`gh` CLI または MCP）

`gh issue create` を使用:
```bash
gh issue create \
  --title "[TASK-ID] Task name" \
  --body "$(cat issue-body.md)" \
  --label "P0,backend" \
  --assignee "username" \
  --milestone "Sprint N"
```

セッションで利用可能なら GitHub MCP tool `mcp__github__issue_write` を使用してもよい。

#### markdown のみの生成を選択した場合

すべての Issue 内容を含むファイル `docs/tasks/sprint-[N]-issues.md` を出力し、手動で貼り付けられるようにする。

---

## 注意

- 各 Issue は自己完結していること: 開発者が追加質問せずにすぐ理解できる内容にする。
- ドキュメントへのリンクは常にリポジトリ内の相対パスを使用する。
- Task ID のフォーマット: `[PROJECT-XXX]` — チームの規約に合わせてカスタマイズ。
- `glab` は GitLab プロジェクトに対して `api` スコープを持つトークンで認証されている必要がある。
- GitLab セルフホストの場合: `GITLAB_HOST` を設定するか、`glab auth login --hostname gitlab.your-company.com` を使用。

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
