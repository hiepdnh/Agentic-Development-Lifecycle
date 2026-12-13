---
name: dev:review
description: >
  実装後の総合コードレビュー: コード品質 + アーキテクチャ + パフォーマンス + セキュリティを 1 回で。/arch:review + /sec:review の個別実行を置換。
  トリガー: 「コードレビュー」「マージ前レビュー」「コード問題ないか」「実装をレビュー」「コードチェック」、
  "review code"、"code review"、"review implementation"、または /dev:review と入力時。
---

# /dev:review
**ロール**: Developer / Tech Lead  
**目的**: `dev:implement` 後の総合レビュー — コード品質、アーキテクチャ、パフォーマンス、セキュリティ — を 1 回の実行で行う。結果は `/dev:pr` 実行前の Approve / Request Changes の判定となる。

---

## 実行ガイド

### Step 1 — コンテキスト収集（サブエージェント）

**生成前にベースブランチを決定:**

次の順で確認:
1. ユーザーがコマンドでベースブランチを指定（例: `/dev:review develop`）
2. `git remote show origin` を読んでデフォルトブランチを検出
3. それでも不明な場合 → 続行前に `question` ツールでベースブランチを質問

`agents/review-reader.md` に従い `review-reader` エージェントを生成し、以下を入力する:

task(
  description: "review-reader: parse diff into code/arch/security signals",
  prompt: "Parse this git diff and return structured signals per agents/review-reader.md spec.\n\nGIT DIFF:\n[git diff <BASE_BRANCH>..HEAD]\n\nBASE_BRANCH: <決定したブランチ名>\n\nANALYSIS PATH:\ndocs/tasks/[TASK-ID]/analysis.md\n\nVERIFICATION PATH:\ndocs/tasks/[TASK-ID]/verification.md",
  subagent_type: "explorer"
)

エージェントは `code_signals`、`arch_signals`、`security_signals`、`review_priority`、`intent_alignment` を含む JSON を返す。この結果を Step 3 の入力として使う。

**エージェント失敗時のフォールバック**（タイムアウト、差分が大きすぎる、生成エラー）: サブエージェントをスキップし、`agents/review-reader.md` の 7 つの grep パターンを差分に直接手動で実行し、生の grep 結果で Step 3 に進む。

TASK-ID がない場合 → `git diff HEAD~1` を使う（単発コミット向け、フィーチャーブランチには適用しない）。analysis.md が存在しない場合 → 生成前に開発者に変更内容の簡単な説明を求める。

---

### Step 2 — ゲート: スコープ確認

`question` ツールを使用:

question({
  questions: [{
    question: "どのレンズに重点を置いてレビューしますか？",
    header: "Focus",
    options: [
      { label: "総合", description: "コード + アーキテクチャ + パフォーマンス + セキュリティ" },
      { label: "コードのみ", description: "コード品質のみ" },
      { label: "セキュリティ重点", description: "セキュリティレビューを優先" },
    ]
  }, {
    question: "考慮すべき制約はありますか？",
    header: "Constraints",
    options: [
      { label: "なし", description: "通常のレビュー" },
      { label: "締め切りが厳しい", description: "blocking の問題のみフラグ" },
    ]
  }]
})

**確認待ち。**

---

### Step 3 — 4 つのレンズでレビュー

同じ差分に対して 4 つのレンズ全てを並行して実行する:

#### Lens 1 — コード品質

| チェックポイント | 確認内容 |
|------------------|----------|
| ロジックの正しさ | 明らかなバグ、off-by-one、null pointer、競合状態（race condition） |
| 命名 | 不明瞭な変数/関数名、紛らわしい略語、コードベースとの不一致 |
| テストカバレッジ | 重要な正常系、エッジケース、異常系の欠落 |
| 重複 | DRY 違反 — 抽出可能なコピペロジック |
| パフォーマンス | N+1 クエリ、上限のないループ、メモリリーク、ブロッキング I/O |
| エラーハンドリング | 握りつぶされた例外、内部情報を露出するエラーメッセージ |

#### Lens 2 — アーキテクチャ

6 つの観点で評価する:

| 観点 | 質問 |
|------|------|
| 正しさ | ロジックは仕様と一致しているか？ |
| スケーラビリティ | 10 倍の負荷増加に耐えられるか？ ボトルネックはどこか？ |
| 保守性 | 新しい開発者が 6 か月後に理解・修正できるか？ |
| 結合度 | 他モジュールへの依存が多すぎないか？ 循環依存はないか？ |
| テスト容易性 | 過度なモックなしで単体テストできるか？ |
| 設計判断 | コードベースにない新しいパターン/アプローチ → ADR が必要か？ |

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
- 権限・ロールチェックの追加または変更
- 公開 API の破壊的変更
- 新たな PII や機微データの保存
- CORS 設定の変更
- 暗号実装の変更
- データを失う可能性のある DB マイグレーション

**Never**（即座に Critical としてフラグ）:
- 独自暗号（標準ライブラリを使うこと）
- コード内のハードコードされた認証情報
- SSL 検証の無効化
- ユーザー入力を伴う `eval()`
- ユーザーへのスタックトレース露出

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
- [時間ができたら実施できるアーキテクチャ改善]

### ✅ サマリー

| レンズ | 結果 |
|--------|------|
| コード品質 | ✅ OK / 🔴 [N] blocking / 🟡 [N] non-blocking |
| アーキテクチャ | ✅ OK / 🔴 [N] blocking — ADR 作成要否: [要 / 不要] |
| パフォーマンス | ✅ OK / 🔴 [N] critical / 🟡 [N] medium / ℹ️ [N] low |
| セキュリティ（Always） | ✅ OK / 🔴 [N] 件 |
| セキュリティ（Ask First） | ✅ なし / ⚠️ [N] 件の確認が必要 |
| 依存関係（CVE） | ✅ OK / 🔴 [N] 件の critical アラート |
```

---

### Step 5 — ゲート: 判定

`question` ツールを使用:

question({
  questions: [{
    question: "レビュー後の判定は？",
    header: "Verdict",
    options: [
      { label: "Approve", description: "blocking の問題なし、/dev:pr へ進む" },
      { label: "Approve + minors", description: "non-blocking の問題あり、マージ前に開発者が修正" },
      { label: "Request Changes", description: "blocking の問題あり、修正後に再レビュー" },
    ]
  }, {
    question: "新しい設計判断について ADR は必要ですか？",
    header: "ADR?",
    options: [
      { label: "不要", description: "重要な新パターンなし" },
      { label: "ADR 必要", description: "/arch:adr を作成" },
    ]
  }]
})

**確認待ち。**

---

### Step 6 — 結論 + レビューログ保存

テンプレート `templates/review-log.ja.md` を使って `docs/tasks/[TASK-ID]/review-log-R[N].md` を書き出す — **verdict に関係なく必ずこのファイルを書く**（Approve / Approve with minor fixes / Request Changes）。`/dev:pr` はこのファイルの最新ラウンドを読んでレビュー実施済みかを判定する。Request Changes 時のみ書き出すと、`/dev:pr` は「未レビュー」と「承認済み」を区別できない。

- Meta を記入（task_id、round、verdict: `approve` | `approve-with-fixes` | `request-changes`、JST タイムスタンプ、base_branch）
- **Approve / Approve with minor fixes**: Blocking 表は空のまま。該当すれば Non-blocking を記入
- **Request Changes**: Blocking 表に `B-xx` 形式の ID で記入 — 問題 1 件につき 1 行、file:line + 具体的な修正

**Approve / Approve with minor fixes の場合:**
```
レビュー完了。Verdict: [Approve / Approve with minor fixes]

[non-blocking 項目のリスト（あれば） — マージ前に開発者が判断]

レビューログ書き出し済み: `docs/tasks/[TASK-ID]/review-log-R[N].md`
次のステップ: /dev:pr
```

**Request Changes の場合:**
```
レビュー完了。Verdict: Request Changes

マージ前に必ず修正:
1. [Blocking 問題 1 — file:line — 具体的な修正]
2. [Blocking 問題 2 — file:line — 具体的な修正]

レビューログ書き出し済み: `docs/tasks/[TASK-ID]/review-log-R[N].md`
修正完了後、/dev:review を再実行してください。
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用（レビューログのタイムスタンプも JST）
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
