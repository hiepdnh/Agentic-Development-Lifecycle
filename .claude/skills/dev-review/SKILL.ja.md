---
name: dev-review
description: >
  実装後の総合コードレビュー: コード品質 + アーキテクチャ + パフォーマンス + セキュリティを 1 回で。/arch-review + /sec-review の個別実行を置換。
  トリガー: 「コードレビュー」「マージ前レビュー」「コード問題ないか」「実装をレビュー」「コードチェック」、
  "review code"、"code review"、"review implementation"、または /dev-review と入力時。
---

# Skill: /dev-review
**ロール**: Developer / Tech Lead  
**目的**: `dev-implement` 後の総合レビュー — コード品質、アーキテクチャ、パフォーマンス、セキュリティ — を 1 回の実行で行う。結果は `/dev-pr` 実行前の Approve / Request Changes の判定となる。

---

## 実行ガイド

### Step 1 — コンテキスト収集（サブエージェント）

**まず自動チェックを実行** — `CLAUDE.md` の Project Commands（`## Project Commands` セクション）— 記載された test/lint コマンドをそのまま使用し、推測しない。未記載 → ユーザーに 1 回だけ確認し、`CLAUDE.md` への追記を提案。lint + test を実行し、失敗 → 実際の出力を添えて 🔴 Blocking の指摘として記録。

**前ラウンドのレビュー確認（あれば）:**

`docs/tasks/[TASK-ID]/review-log-R*.md` を探す。存在する場合:
- 最新ラウンドの `B-xx`（Blocking）リストをロード
- そのリストを使って、現在の差分で各項目が対応済みか検証
- 明確に報告: `B-01 ✅ 修正済み` / `B-01 ❌ 未修正`

**生成前にベースブランチを決定:**

次の順で確認:
1. ユーザーがコマンドでベースブランチを指定（例: `/dev-review develop`）
2. `git remote show origin` を読んでデフォルトブランチを検出
3. それでも不明な場合 → 続行前に `AskUserQuestion` でベースブランチを質問

`agents/review-reader.md` に従い `review-reader` エージェント（model: haiku）を生成し、以下を入力する:

```
GIT DIFF:
[git diff <BASE_BRANCH>..HEAD]

BASE_BRANCH: <determined branch name>

ANALYSIS PATH:
docs/tasks/[TASK-ID]/analysis.md

VERIFICATION PATH:
docs/tasks/[TASK-ID]/verification.md
```

エージェントは `code_signals`、`arch_signals`、`security_signals`、`review_priority`、`intent_alignment` を含む JSON を返す。この結果を Step 3 の入力として使う。

**エージェント失敗時のフォールバック**（タイムアウト、差分が大きすぎる、生成エラー）: サブエージェントをスキップし、`agents/review-reader.md` の 7 つの grep パターンを差分に直接手動で実行し、生の grep 結果で Step 3 に進む。

TASK-ID がない場合 → `git diff HEAD~1` を使う（単発コミット向け、フィーチャーブランチには適用しない）。analysis.md が存在しない場合 → 生成前に Dev に変更内容の簡単な説明を求める。

---

### Step 2 — ゲート: スコープ確認

`AskUserQuestion` ツールを使用:

- **フォーカス**: 全て（デフォルト） / コードのみ / アーキテクチャのみ / パフォーマンスのみ / セキュリティのみ
- **制約**: 締め切りが厳しい？ 無視してよい既知の技術的負債？ 特定のフレームワーク？

**確認待ち。**

---

### Step 3 — 4 つのレンズでレビュー

同じ差分に対して 4 つのレンズ全てを同時に実行する:

#### Lens 1 — コード品質

| チェックポイント | 確認内容 |
|------------------|----------|
| ロジックの正しさ | 明らかなバグ、off-by-one、null pointer、競合状態（race condition） |
| 命名 | 曖昧な変数/関数名、紛らわしい略語、コードベースとの不一致 |
| テストカバレッジ | 重要な正常系、エッジケース、異常系の欠落 |
| 重複 | DRY 違反 — 抽出可能なコピペロジック |
| パフォーマンス | N+1 クエリ、上限のないループ、メモリリーク、ブロッキング I/O |
| エラーハンドリング | 握りつぶされた例外、内部情報を露出するエラーメッセージ |

#### Lens 2 — アーキテクチャ

6 つの観点で評価する:

| 観点 | 質問 |
|------|------|
| 正しさ | 仕様どおりのロジックか？ |
| スケーラビリティ | 10 倍の負荷に耐えられるか？ ボトルネックはどこか？ |
| 保守性 | 新しい Dev が 6 か月後に理解・修正できるか？ |
| 結合度 | 他モジュールへの依存が多すぎないか？ 循環依存はないか？ |
| テスト容易性 | 過度なモックなしで単体テストできるか？ |
| 設計判断 | コードベースにまだない新しいパターン/アプローチで、ADR が必要なものはあるか？ |

#### Lens 3 — パフォーマンス

| チェックポイント | 確認内容 |
|------------------|----------|
| DB クエリ | N+1 クエリ、インデックス欠落、ループ内のフルテーブルスキャン |
| キャッシュ | 複数回読み込まれるのにキャッシュされないデータ、誤ったキャッシュ無効化 |
| ペイロードサイズ | 全レコードを返すレスポンス、ページネーション欠落 |
| ブロッキング I/O | 非同期コンテキスト内の同期 I/O、ホットパス上のブロッキング呼び出し |
| リソースリーク | DB 接続が閉じられない、ファイルハンドルが解放されない |
| スケーラビリティ | ステートレスサーバー上で動くステートフルなロジック、共有の可変状態 |

> このレンズは**潜在的な問題**をフラグするだけ — 全ての N+1 を即座に修正する必要はない。重大度を分類する: Critical（P1 ユーザーに影響） / Medium（10 倍規模で問題化する） / Low（バックログで OK）。

#### Lens 4 — セキュリティ（OWASP Top 10）

**Always check**（全 PR）:
- 入力検証とサニタイズ
- パラメータ化クエリ（SQL への文字列連結なし）
- 外部呼び出しは HTTPS
- 機微データをログ出力しない（パスワード、トークン、PII）
- 依存関係の CVE（`npm audit` / `pip audit` / `gradle audit`）

**Ask First**（検出したら停止）:
- 認証 / 認可ロジックの変更
- 権限・ロールチェックの追加/変更
- 公開 API の破壊的変更
- 新たな PII や機微データの保存
- CORS 設定の変更
- 暗号実装の変更
- データ損失を起こし得る DB マイグレーション

**Never**（即座に Critical としてフラグ）:
- 独自暗号（標準ライブラリを使うこと）
- コード内のハードコードされた認証情報
- SSL 検証の無効化
- ユーザー入力を伴う `eval()`
- ユーザーへのスタックトレース露出

**review-reader の `security_signals` を使って**結果を埋める:
- `always_check_hits` → 重大度が高ければ **🔴 Blocking** 表に記入
- `ask_first_triggers` → **⚠️ Ask First** 表に記入 — 続行前に停止してシニアに確認
- `never_violations` → 1 件でもあれば即座に **🔴 Critical** としてフラグし、レビューを停止
- `dependency_changes` → マージ後に audit を実行するようメモ

---

### Step 4 — 結果の提示

```
## レビューレポート: [タスク名 / PR]

### 🔴 Blocking — マージ前に必ず修正

| # | レンズ | ファイル | 問題 | 修正案 |
|---|--------|----------|------|--------|
| 1 | Security | auth/login.js:42 | SQL インジェクション | パラメータ化クエリを使用 |
| 2 | Code | user.service.js:87 | ユーザーが存在しない場合の null pointer | null チェックを追加 |

### ⚠️ Ask First — シニアの確認が必要

| # | 問題 | 具体的な質問 |
|---|------|--------------|
| 1 | 認証ロジックの変更 | 新しいフローは期限切れトークンのケースをカバーしているか？ |

### 🟡 Non-blocking — 対応推奨、マージはブロックしない

| # | レンズ | ファイル | 提案 |
|---|--------|----------|------|
| 1 | Code | user.repo.js:23 | 分かりやすさのため変数 `x` → `userId` |
| 2 | Arch | order.service.js | N+1 クエリ — 後でバッチロードを検討 |

### 💡 長期（バックログ）
- [時間があるときに実施できるアーキテクチャ改善]

### ✅ サマリー

| レンズ | 結果 |
|--------|------|
| コード品質 | ✅ OK / 🔴 [N] blocking / 🟡 [N] non-blocking |
| アーキテクチャ | ✅ OK / 🔴 [N] blocking — ADR 必要: [はい / いいえ] |
| パフォーマンス | ✅ OK / 🔴 [N] critical / 🟡 [N] medium / ℹ️ [N] low |
| セキュリティ（Always） | ✅ OK / 🔴 [N] 件 |
| セキュリティ（Ask First） | ✅ なし / ⚠️ [N] 件の確認が必要 |
| 依存関係（CVE） | ✅ OK / 🔴 [N] 件の critical アラート |
```

---

### Step 5 — ゲート: 判定

`AskUserQuestion` ツールを使用:

- **Verdict**:
  - `Approve` — blocking の問題なし、`/dev-pr` へ進む
  - `Approve with minor fixes` — non-blocking の問題あり、マージ前に Dev が修正
  - `Request Changes` — blocking の問題あり、Dev が修正後に `/dev-review` を再実行

- **ADR**: Lens 2 で新しい設計判断を検出した場合 → `/arch-adr` を作成すべきか質問

**確認待ち。**

---

### Step 6 — 結論 + レビューログ保存

テンプレート `templates/review-log.ja.md` を使って `docs/tasks/[TASK-ID]/review-log-R[N].md` を書き出す — **verdict に関係なく必ずこのファイルを書く**（Approve / Approve with minor fixes / Request Changes）。`/dev-pr` はこのファイルの最新ラウンドを読んでレビュー実施済みかを判定する。Request Changes 時のみ書き出すと、`/dev-pr` は「未レビュー」と「承認済み」を区別できない。

- Meta を記入（task_id、round、verdict: `approve` | `approve-with-fixes` | `request-changes`、JST タイムスタンプ、base_branch）
- **Approve / Approve with minor fixes**: Blocking 表は空のまま。レンズで何か見つかれば Non-blocking を記入
- **Request Changes**: Blocking 表に `B-xx` 形式の ID で記入 — 問題 1 件につき 1 行、file:line + 具体的な修正。該当すれば Ask First も記入

**Approve / Approve with minor fixes の場合:**
```
レビュー完了。Verdict: [Approve / Approve with minor fixes]

[non-blocking 項目のリスト（あれば） — マージ前に Dev が判断]

レビューログ書き出し済み: `docs/tasks/[TASK-ID]/review-log-R[N].md`
次のステップ: /dev-pr
```

**Request Changes の場合:**
```
レビュー完了。Verdict: Request Changes

マージ前に必ず修正:
1. [Blocking 問題 1 — file:line — 具体的な修正]
2. [Blocking 問題 2 — file:line — 具体的な修正]

レビューログ書き出し済み: `docs/tasks/[TASK-ID]/review-log-R[N].md`
修正完了後、/dev-review を再実行してください — AI が各 B-xx 項目を自動で検証します。
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用（レビューログのタイムスタンプも JST）
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
