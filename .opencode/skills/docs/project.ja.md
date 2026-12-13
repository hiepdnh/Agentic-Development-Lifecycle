---
name: docs:project
description: >
  プロジェクトレベル文書の同期: README、ワークフローガイド、インストールガイド、install スクリプト、AGENTS.md。/docs:update（タスク後のベースライン画面/API）とは異なり、プロジェクトレベル文書用。
  トリガー: 「README を更新」「インストールガイドを更新」「ワークフローガイドを修正」「install script を更新」「AGENTS.md を更新」「プロジェクト文書を同期」、または /docs:project と入力時。
---

# /docs:project
**ロール**: Developer / Tech Lead / DevOps
**目的**: プロジェクトレベルの全文書（README、ガイド、install スクリプト、AGENTS.md）をコードベースの実際の状態に同期する。

---

## /docs:update との違い

| スキル | 使用タイミング | トリガー |
|-------|-------------|---------|
| `/docs:update` | タスク検証後のベースライン画面 + API 文書 | 各タスクのマージ後 |
| `/docs:project` | README、ワークフロー、インストール、AGENTS.md | プロジェクトに大きな変更があった時 |

---

## 実行ガイド

### Step 1 — スコープの決定

現在の状態を把握するため、以下のファイルを読む:
- `README.md`（存在する場合は `README.vi.md` も）
- `AGENTS.md`
- `docs/workflows/*.md`
- `bin/install.js`、`setup.sh`、`setup.ps1`（存在する場合）
- `package.json`（scripts、version、dependencies）
- `pubspec.yaml`（Flutter プロジェクトの場合）

`question` ツールで質問する:

question({
  questions: [{
    question: "どの部分を更新しますか？",
    header: "Update Type",
    options: [
      { label: "README", description: "紹介内容、クイックスタート、バッジ" },
      { label: "Workflow guides", description: "docs/workflows/*.md（スプリントライフサイクル、ロールガイド）" },
      { label: "Install scripts", description: "bin/install.js、setup.sh、setup.ps1" },
      { label: "AGENTS.md", description: "スキルコマンド、ディレクトリ構成、プロジェクトコンテキスト" },
      { label: "All", description: "全体をスキャンし、古くなった箇所を提案" },
    ]
  }, {
    question: "変更はどこから来ていますか？",
    header: "Source of Change",
    options: [
      { label: "新規コード/機能", description: "新しいコード/機能がマージされた" },
      { label: "新規スキル", description: "新しいスキルコマンドが追加された" },
      { label: "プロセス変更", description: "チーム/プロセスの変更" },
      { label: "オンボーディング", description: "新規開発者のオンボーディング（全体レビューが必要）" },
    ]
  }]
})

**確認待ち。**

---

### Step 2 — 監査: 古くなった内容の発見

スコープ内の各ファイルについて、現在の内容と実態を比較する:

**README 監査チェックリスト:**
- [ ] バージョン番号 / バッジは正しいか？
- [ ] クイックスタート手順はまだ動作するか？（各コマンドをテスト）
- [ ] 前提条件リストに新しいツールの記載漏れはないか？
- [ ] スクリーンショット/デモは古くないか？
- [ ] 文書へのリンクは有効か？

**AGENTS.md 監査チェックリスト:**
- [ ] スキルコマンド表に 22 以上の全スキルが含まれているか？
- [ ] ディレクトリ構成は `ls .opencode/skills/` と一致しているか？
- [ ] `agents/` のサブエージェント表は正しいか？
- [ ] Project Context のプロジェクト名 / リポジトリ URL の更新が必要か？

**ワークフローガイド監査チェックリスト:**
- [ ] `docs/workflows/sprint-lifecycle.md` — プロセスはまだ正確か？
- [ ] `docs/workflows/role-guide.md` — 未追加の新しいロールはないか？
- [ ] ワークフローが名前変更されたスキルコマンドを参照していないか？

**install スクリプト監査チェックリスト:**
- [ ] `bin/install.js` — ファイルリストに新しいスキルがすべて含まれているか？
- [ ] `setup.sh` / `setup.ps1` — 依存関係のバージョンは正しいか？
- [ ] `package.json` の scripts は正しいインストールワークフローを反映しているか？
- [ ] README の `npx` コマンドは動作するか？

---

### Step 3 — 変更の提案

更新が必要な各ファイルについて、以下のフォーマットで提示する:

```
## 📄 [ファイル名]

**発見された問題:**
- [古い / 誤り / 不足している内容の説明]

**変更案:**

--- 現在 ---
[削除/変更する内容]

--- 提案 ---
[新しい内容]

**理由:** [変更が必要な理由の簡潔な説明]
```

新しいセクションが必要な場合（修正ではない場合）: 新しい内容全体を提示し、挿入位置を提案する。

**各ファイルについて、適用前に確認待ち。**

---

### Step 4 — ゲート: 各変更のレビュー

question({
  questions: [{
    question: "提案内容は正確かつ完全ですか？",
    header: "Content",
    options: [
      { label: "正確", description: "更新内容は正しい" },
      { label: "修正が必要", description: "内容が正確でなく、編集が必要" },
      { label: "漏れあり", description: "見落とされた内容がある" },
    ]
  }]
})

**ファイル書き込み前に確認待ち。**

---

### Step 5 — 適用と検証

ユーザーの確認後、各変更を適用する:

1. **ファイル編集** — Edit ツールを使用し、必要な場合を除きファイル全体を書き直さない
2. **リンク検証** — 編集後に内部リンク（相対パス）を確認
3. **install スクリプト検証** — `bin/install.js` を変更した場合、`FILES_TO_COPY` リストを確認:
   ```bash
   node bin/install.js --dry-run 2>/dev/null || echo "dry-run not supported, review manually"
   ```
4. **README クイックスタート確認** — クイックスタートのコマンドを変更した場合、構文が正しいか検証

---

### Step 6 — コミット作成

全ファイルの更新と検証が完了した後:

```bash
git add README.md AGENTS.md docs/workflows/ bin/install.js setup.sh setup.ps1
git status
```

規約に沿ったコミットメッセージを提案する:

```
docs: sync project docs with [feature/change name]

- README: [summary of changes]
- AGENTS.md: [summary of changes]  
- docs/workflows/: [summary of changes]
- bin/install.js: [summary of changes]
```

**コミット前にユーザーに確認する** — 自動コミットしない。

---

### Step 7 — チームへの通知（任意）

変更がオンボーディングフロー（install スクリプト、README クイックスタート）に影響する場合、以下を提案する:

- チームに再インストールを通知する GitLab/GitHub issue を作成
- 関連する Slack/Teams チャンネルに投稿
- `npx` インストールの破壊的変更の場合: `package.json` のバージョンを上げる

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
- **ワークフローガイドの日本語版**: `docs/workflows/sprint-lifecycle.ja.md`、`docs/workflows/role-guide.ja.md` も VN 版と同期しているか確認

---

## 基本原則

- **自動コミットしない** — 必ず差分を提示し、確認を待つ
- **書き直さず編集する** — 正しい内容は残し、誤りのみ修正
- **編集後に検証する** — 特に install スクリプトとリンク
- **読者を意識する** — エンドユーザー向け README と AI 向け AGENTS.md は異なる
- **社内文書はベトナム語** — JP 顧客がいる場合、README はバイリンガルにしてもよい
