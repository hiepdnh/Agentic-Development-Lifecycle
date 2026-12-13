---
name: pm-kickoff
description: >
  新規グリーンフィールドプロジェクト立ち上げ: 技術スタック選定、フォルダ構造作成、CLAUDE.md カスタマイズ、文書構造と Sprint 0 チェックリスト初期化。
  トリガー: 「新規プロジェクト開始」「kickoff project」「グリーンフィールドプロジェクト」「プロジェクトを最初から設定」「JP 顧客向け新規プロジェクト」「新規フレームワーク初期化」
  「start new project」「new greenfield project」、または /pm-kickoff と入力時。
metadata:
  adlc-invocation: explicit
---

# Skill: /pm-kickoff
**ロール**: PM / Tech Lead / Bridge Engineer
**目的**: グリーンフィールドプロジェクトを立ち上げる — アイデアから、ドキュメントとチームが Sprint 1 に向けて準備できた構造化されたプロジェクトまで。

---

## プロジェクトコンテキスト

グリーンフィールドプロジェクトはブラウンフィールドと以下の点で異なる:
- `ba-reverse` は不要 — 読み込むべき既存コードベースがない
- 技術スタックの決定を最初に行う必要がある — 下流のすべてに影響する
- JP 顧客は通常、コーディング開始前に 基本設計書 を期待する
- Sprint 0 = 環境構築 + アーキテクチャ決定 + 初期ドキュメント

---

## 実施ガイド

### ステップ 1 — ゲート: プロジェクト情報の収集

`AskUserQuestion` tool を使用:

- **プロジェクト種別**: Web アプリ / モバイルアプリ / API / マイクロサービス / ライブラリ / その他
- **顧客**: JP 受託 / 社内 / その他
- **スケジュール**: 最初の期限（形式 YYYY-MM-DD JST）
- **チーム規模**: 開発者 / QA / BE の人数

**確認待ち。**

### ステップ 2 — 要件を分析し技術スタックを提案

ステップ 1 の入力とプロジェクトコンテキストに基づき、以下を提案:

```
## 技術スタック提案: [プロジェクト名]

### 案 A: [スタック名] — [主なトレードオフ]
| レイヤー | 技術 | 理由 |
|----------|------|------|
| Frontend | [...] | [...] |
| Backend | [...] | [...] |
| Database | [...] | [...] |
| Cache | [...] | [...] |
| CI/CD | [...] | [...] |
| Hosting | [...] | [...] |

**最適な条件**: [...]
**トレードオフ**: [...]

### 案 B: [スタック名] — [主なトレードオフ]
[同様]

### 案 C: [スタック名] — [主なトレードオフ]
[同様]
```

**技術スタックの確認待ち。**

### ステップ 3 — ゲート: アーキテクチャ決定

技術スタック選定後、初期のアーキテクチャ決定を確認:

```
## 確認が必要なアーキテクチャ決定

| # | 決定事項 | 案 A | 案 B | 推奨 |
|---|----------|------|------|------|
| 1 | 認証方式 | JWT stateless | Session-based | JWT（スケールしやすい） |
| 2 | API スタイル | REST | GraphQL | REST（JP 顧客に馴染みがある） |
| 3 | DB スキーマ | Monolithic | Multi-tenant | [プロジェクトによる] |
| 4 | デプロイ構成 | Monorepo | Multi-repo | Monorepo（小規模チーム） |
| 5 | ロギング | Structured JSON | Plain text | Structured JSON |

各決定は後で ADR に記録します。
```

**確認待ち。**

### ステップ 4 — プロジェクト構造の作成

以下のファイルを作成（Write tool を使用）:

#### 4a. プロジェクト固有の `CLAUDE.md` を更新 / 作成

CLAUDE.md に「Project Context」セクションを追加:

```markdown
## Project Context

**Project name**: [Name]
**Client**: [JP client name]
**Bridge Engineer**: [Name]
**PM**: [Name]
**Repo**: [URL]
**Staging**: [URL]
**Production**: [URL]

### Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| [...] | [...] | [...] |

### Conventions for this project

- [Naming convention]
- [Branch naming: feature/TASK-XXX-slug]
- [Commit message format]
- [Code review policy]

### ENV Variables (required)

| Variable | Purpose | Source |
|----------|---------|--------|
| DATABASE_URL | DB connection | 1Password / team lead |
| [...] | [...] | [...] |
```

#### 4b. ドキュメント構造の作成

```
docs/
  tasks/          (gitignored in framework source, tracked in project)
  baseline/
    codebase-overview.md  (empty — fill in after sprint 1-2)
  decisions/
    ADR-001.md    (Tech Stack decision)
    ADR-002.md    (Auth strategy)
    ...
  screens/        (fill when design is ready)
  api/            (fill when API spec is ready)
  reports/        (release notes, sprint status)
  handover/       (fill when needed)
  workflows/
    sprint-lifecycle.md  (copy from framework)
    role-guide.md        (copy from framework)
```

`workflows/` には、フレームワークの日本語版（`docs/workflows/sprint-lifecycle.ja.md`、`docs/workflows/role-guide.ja.md`）をコピーしてもよい。

#### 4c. ステップ 3 の決定事項について ADR を作成

確認済みの各決定について、`/arch-adr` を呼び出すか直接作成（テンプレート: `templates/adr.ja.md`）:

```markdown
# ADR-001: [決定事項のタイトル]

**日付**: [YYYY-MM-DD]
**ステータス**: Accepted
**決定者**: [Tech Lead + PM]

## コンテキスト
[この決定が必要になった理由]

## 決定
[どの案を選んだか、その理由]

## 影響
[この決定の結果として次に行うべきこと]
```

### ステップ 5 — Sprint 0 チェックリスト

```
## Sprint 0 チェックリスト: [プロジェクト名]

### 環境構築
- [ ] リポジトリ作成とチームメンバー追加
- [ ] ブランチ保護ルール（main, develop）
- [ ] CI/CD パイプラインが動作（lint + test + build）
- [ ] ステージング環境が稼働
- [ ] ENV 変数を文書化（値ではなく — 正となる入手先）
- [ ] データベーススキーマを初期化

### ドキュメント
- [ ] CLAUDE.md をプロジェクト向けにカスタマイズ
- [ ] 技術スタック決定の ADR を作成
- [ ] JP-VN-EN 用語集にプロジェクト固有の用語を登録
- [ ] 基本設計書 のドラフトを JP へ送付（JP 顧客の場合）

### プロセス
- [ ] GitHub Issues テンプレートの設定
- [ ] スプリントボードの作成
- [ ] チームのオンボーディング資料（README または CLAUDE.md）
- [ ] 連絡先マトリクス（JP 顧客 + BE + VN PM + 開発チーム）

### 技術
- [ ] Lint ルールの設定
- [ ] テストフレームワークの設定（少なくとも 1 つのテストが実行できる）
- [ ] ロギングフォーマットの合意
- [ ] エラーハンドリングパターンの合意
```

### ステップ 6 — 最終ゲート

```
## プロジェクトキックオフ完了: [プロジェクト名]

作成物:
- カスタマイズ済み CLAUDE.md
- 確認済み決定事項の ADR-001 〜 ADR-[N]
- 適切なフォルダを備えた docs/ 構造
- Sprint 0 チェックリスト

| # | 質問 | 選択 |
|---|------|------|
| 1 | 技術スタックに調整は必要か? | A: 不要 / B: 必要 — 調整内容: ___ / C: その他: ___ |
| 2 | コーディング開始前に JP へ送付する 基本設計書 を作成する必要があるか? | A: はい — 次に /be-bridge を実行 / B: 不要 / C: その他: ___ |
| 3 | Sprint 1 はいつ開始するか? | _（日付を入力 YYYY-MM-DD）_ |

次のステップ:
- [ ] チームで CLAUDE.md をウォークスルー
- [ ] JP 顧客の場合: /be-bridge で 基本設計書 を作成
- [ ] Sprint 1: /pm-breakdown で要件からタスクを作成
```

**確認待ち。**

---

## ルール

- 技術スタックの決定には必ず ADR を作成する — 暗黙の決定は不可
- ENV 変数: 実際の値は絶対にコミットしない — 変数名と入手先のみを文書化する
- JP 顧客の場合: Sprint 1 開始前に 基本設計書 を完成させ、JP の承認を得る必要がある
- チーム / 技術に変更があった場合は CLAUDE.md のプロジェクトセクションを更新する

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
