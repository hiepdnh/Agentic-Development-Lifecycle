---
name: ba:reverse
description: >
  ブラウンフィールドコードベース（旧ベンダー引き継ぎ / レガシー）をリバースエンジニアリングし、ベースライン文書化
  （業務概要、技術スタック、パッケージ一覧、主要 API、技術的負債）。
  トリガー: 「コードベースを reverse engineer」「レガシーコードベースを分析」「旧ベンダーから引き継ぎ」「codemap 作成」「ブラウンフィールド分析」「onboard codebase legacy」、または /ba:reverse と入力時。
---

# /ba:reverse
**ロール**: Business Analyst / Tech Lead  
**目的**: ブラウンフィールドコードベース（レガシーまたは旧ベンダーからの引き継ぎ）をオンボーディングする — VN チームが保守 / 新機能に着手する前にコンテキストを把握できるよう、ベースライン文書を生成する。

**使用するタイミング**:
- 日本の顧客が他ベンダーからプロジェクトを引き継ぐ → 見積もりをコミットする前にコードベースを理解する必要がある
- VN チームがドキュメントのないレガシーコードベースを引き継ぐ
- リファクタリング / 再構築を判断する前に古いコードベースを監査する

**使用しないケース**: グリーンフィールドプロジェクト（ゼロから `/ba:spec` を使用）。

---

## 実施手順

### ステップ 1 — ゲート: リバース範囲の決定

<!-- Gate: Determine reverse goal -->
question({
  questions: [
    {
      question: "リバースエンジニアリングの目的は何ですか?",
      header: "Goal",
      options: [
        { label: "全面引き継ぎ", description: "保守を引き受ける準備 — 全体を理解する必要がある" },
        { label: "新規範囲の見積もり", description: "新機能の見積もり用に概要のみ必要 — 深掘りはしない" },
        { label: "リファクタ監査", description: "技術的負債を評価し、リファクタ / 再構築を判断する" }
      ]
    },
    {
      question: "コードベースの範囲は?",
      header: "Scope",
      options: [
        { label: "リポジトリ全体", description: "全パッケージ / モジュールをスキャン" },
        { label: "特定の一部", description: "ユーザーがパス / モジュールを指定" },
        { label: "単一サービス", description: "モノレポ内の 1 サービスのみ" }
      ]
    }
  ]
})

**確認待ち。**

### ステップ 2 — スキャン用サブエージェントの生成（メインコンテキストの肥大化を防ぐ）

**explorer サブエージェント**（読取専用、高速）を使って並行調査する:

```markdown
task({
  description: "Codebase scout for reverse engineering",
  subagent_type: "explorer",
  prompt: "Scan codebase at [scope]. Find and report using this structure:
    1. Languages + frameworks (read package.json/pom.xml/requirements.txt/go.mod...)
    2. Top-level package structure (max 3 levels)
    3. Entry points (main, server start, CLI)
    4. Database schemas (migrations folder, ORM models)
    5. External integrations (API clients, SDK imports)
    6. Test coverage signals (test folder size, CI config)
    7. Code quality red flags (TODO/FIXME density, file size outliers)
  Report under 600 words, include file path:line for each important finding."
})
```

### ステップ 3 — ゲート: 調査結果の提示 + 詳細度の方針確認

```
## コードベースをスキャンしました。初期調査結果:

**技術スタック**: [...]
**アーキテクチャパターン**: [Monolith / Microservices / Modular monolith]
**エントリーポイント**: [...]
**検出されたレッドフラグ**: [技術的負債の上位 3 件 — file:line]
```

<!-- Gate: Confirm detail level -->
question({
  questions: [
    {
      question: "codemap の詳細度は?",
      header: "Depth",
      options: [
        { label: "概要（1 ページ）", description: "アーキテクチャ図 + 技術スタック — 見積もりには十分" },
        { label: "標準（5-10 ページ）", description: "+ パッケージ一覧 + API 一覧 + DB スキーマ — 引き継ぎには十分" },
        { label: "詳細（20 ページ以上）", description: "+ データフロー + コードから推定した業務ルール — 再構築には十分" }
      ]
    },
    {
      question: "出力言語は?",
      header: "Lang",
      options: [
        { label: "ベトナム語", description: "VN チーム向け" },
        { label: "VN-JP バイリンガル", description: "JP 顧客がレビュー — 後で /be:bridge によるレビューが必要" },
        { label: "英語", description: "混成チーム向け" }
      ]
    }
  ]
})

**確認待ち。**

### ステップ 4 — ベースライン文書の生成

ファイルを書く前に、現在のベースラインコミットを取得する:

```bash
git log -1 --format="%h %s"   # short-sha + commit message
```

結果を使って `generatedFrom`（short-sha）と `generatedAt`（スキル実行時の JST タイムスタンプ）を記入する。

`docs/baseline/` フォルダを作成（存在しない場合）し、以下を書き込む:

**`docs/baseline/codebase-overview.md`** — 常に作成:
```markdown
---
generatedAt: [YYYY-MM-DD HH:mm JST]
generatedFrom: [short-sha]
scope: [スキャンしたパス]
---

# コードベース概要 — [プロジェクト名]

## 1. 業務コンテキスト（コードから推定）
[ルート名 + DB テーブル + UI ラベルに基づき、アプリが何をするかを説明]

## 2. 技術スタック
| レイヤー | 技術 | バージョン | 備考 |

## 3. アーキテクチャ
[ASCII/Mermaid 図 + 1 段落の説明]

## 4. パッケージ一覧
[最重要パッケージ上位 10 件 + 各 1 行の説明]

## 5. エントリーポイント
[アプリの起動方法 — main ファイル、サーバー起動、CLI コマンド]

## 6. 外部連携
[コードが呼び出す外部 API / SDK / MQ]

## 7. データベース
[スキーマ概要 — 主要テーブル、リレーション]

## 8. コード品質評価
- **テストカバレッジの兆候**: [フォルダサイズ比、CI バッジがあれば]
- **技術的負債**（上位 5 ホットスポット — file:line + 理由）
- **セキュリティのレッドフラグ**（ハードコードされたシークレット、古い依存関係 — 指摘のみ、修正しない）

## 9. 不明点 / 顧客への確認事項
- [Q1: 元の仕様書はありますか?]
- [Q2: モジュール X の業務目的は何ですか?]
```

**任意**（標準 / 詳細の場合）:
- `docs/baseline/api-inventory.md` — エンドポイント一覧 + コード上の定義元
- `docs/baseline/db-schema.md` — テーブル + リレーション

**監査ログ**: `docs/baseline/audit.md` にエントリを追記する（テンプレート: `templates/audit.ja.md`）。

### ステップ 5 — 最終ゲート: レビュー + 引き渡し

```
## 作成したベースライン文書:
- docs/baseline/codebase-overview.md（[N] セクション）
- [他のファイルがあれば]

**顧客 / PM が知っておくべき主な所見**:
1. [主な所見 1 — 例: コードの 30% にテストがない]
2. [主な所見 2 — 例: 2022 年に EOL となったフレームワークを使用]
3. [主な所見 3 — 例: 文書化されていないエンドポイントが 15 個]
```

<!-- Final Gate: Review baseline docs -->
question({
  questions: [{
    question: "ベースライン文書を作成しました。確定しますか?",
    header: "Finalize",
    options: [
      { label: "確定", description: "ベースライン文書は完成している" },
      { label: "修正が必要", description: "変更点を説明します" }
    ]
  }]
})

**確認待ち。**

**次のステップ**:
- **全面引き継ぎ** の場合: `/be:bridge` で文書をレビュー + 顧客送付前に日本語で整形
- **新規範囲の見積もり** の場合: codebase-overview.md のコンテキストを使って `/ba:spec` を実行
- **リファクタ監査** の場合: `/arch:adr` でリファクタ / 再構築の判断を文書化

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## 重要な注意事項

- コード上の根拠なしに業務ルールを **推定しない** → `[?]` を付けて「不明点」セクションに追加する
- このスキルでは **何も修正しない** — 文書化のみ。修正は `/dev:implement` または別のリファクタタスクの役割
- 見つけても **シークレットを露出しない** — 内容を貼り付けず「hardcoded credential at file:line」とだけ指摘する
- スキャンには **必ず** explorer サブエージェントを使用 — トークン肥大化を避けるため、メインコンテキストでスキャンしない
- **出力先は `docs/baseline/`** — `docs/screens/`（画面ベースライン）や `docs/api/`（新機能の API ベースライン）とは別
- **N か月後の再実行**: コードベースが大きく変わった場合は、上書きせずにセクション `## Drift since [date] · commit=[short-sha]` を追記する。frontmatter を更新:
  ```yaml
  generatedAt: [元の日付]
  generatedFrom: [元の short-sha]
  updatedAt: [YYYY-MM-DD HH:mm JST]
  updatedCommit: [新しい short-sha]
  ```
