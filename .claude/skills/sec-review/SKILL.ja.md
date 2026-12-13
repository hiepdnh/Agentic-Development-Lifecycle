---
name: sec-review
description: >
  マージ前の構造化セキュリティレビュー。3 段階: Always / Ask First / Never + OWASP Top 10 チェックリスト。
  トリガー: 「セキュリティレビュー」「セキュリティ確認」「マージ前セキュリティチェック」「OWASP チェック」「セキュリティスキャン」「セキュリティ問題ないか」、または /sec-review と入力時。
---

# Skill: /sec-review
**ロール**: Developer / Tech Lead / Security
**目的**: マージ前の構造化セキュリティレビュー。明確な 3 段階: Always / Ask First / Never。

---

## 3 段階の判断基準

### ✅ ALWAYS DO（常に実施 — 確認不要）
- パスワードは bcrypt/argon2 でハッシュ化（MD5/SHA1 は使わない）
- すべてのユーザー入力を検証・サニタイズ
- パラメータ化クエリを使用（SQL の文字列連結は禁止）
- すべての外部呼び出しで HTTPS を使用
- 機微データ（パスワード、トークン、個人情報（PII））をログに出力しない
- 依存関係のバージョンを最新に保つ（CVE を確認）

### ⚠️ ASK FIRST（停止し、続行前に人間に確認）

> 完全なリスト + 根拠: `assets/ask-first-gates.ja.md`

- 認証 / 認可ロジックの変更
- 権限 / ロールチェックの追加・変更
- 公開 API の破壊的変更
- データ損失の可能性があるデータベースマイグレーション
- アクセス制御に影響するデータベーススキーマ変更
- 共有インフラまたは設定の変更
- 新しい機微データ（PII、決済情報、健康データ）の保存
- CORS 設定の変更
- 暗号実装の変更
- 新しい外部 API 連携の追加
- Rule of Two (R-11) の 3 条件をすべて満たす Agent / LLM、または MCP サーバー、プラグイン、フック、Agent のツール権限の追加・変更

### ❌ NEVER DO（絶対に行わない）
- 独自の暗号化を実装する（標準ライブラリを使用すること）
- 認証情報をコードにハードコードする
- SSL 検証を無効化する
- 機微なヘッダーを含むリクエスト/レスポンス全体をログに出力する
- ユーザー入力を eval() に渡す
- スタックトレースをユーザーに表示する

---

## 実行ガイド

### Step 1 — 変更のスキャン

コード差分を読むサブエージェントを生成する:

> "Read git diff and look for: authentication logic, authorization checks, data storage, external API calls, input validation, cryptography usage, AI agent/LLM/MCP/prompt/hook config. Return file:line for each finding."

（意味: git diff を読み、認証ロジック、認可チェック、データ保存、外部 API 呼び出し、入力検証、暗号の使用箇所、AI Agent / LLM / MCP / プロンプト / フックの設定を探し、各指摘について file:line を返す。）

### Step 2 — 分類とゲート

各指摘を 3 段階のいずれかに分類する:

```
## セキュリティレビュー: [PR/機能名]

### ⚠️ Ask First — シニアレビューが必要

| 指摘 | ファイル | 問題 / 質問 |
|---------|------|------------------|
| [認証の変更] | [file:line] | [要確認: 新しいロジックはケース X をカバーしているか？] |

**ここで停止 — 続行前に上記についてシニアの確認が必要。**

### 🔴 即時修正が必要な問題

| 重大度 | ファイル | 問題 | 修正 |
|----------|------|-------|-----|
| Critical | [file:line] | [SQL インジェクションのリスク] | [パラメータ化クエリ] |
| High | [file:line] | [...] | [...] |

### 🟡 推奨される改善

| ファイル | 提案 |
|------|-----------|
| [file:line] | [...] |

### ✅ セキュリティチェック OK

- [ ] 入力検証: OK
- [ ] SQL インジェクション: OK
- [ ] 認証ロジック: [レビュー待ち / OK]
- [ ] 機微データのログ出力: OK
- [ ] 依存関係: OK / [X 件の CVE の更新が必要]
```

**Ask First 項目がある場合: シニア確認待ち。**

### Step 3 — 最終ゲート

```
セキュリティレビューが完了しました。

[「Ask First」項目がある場合]:
マージ前にシニアの確認が必要です:

| # | 質問 | 選択肢 |
|---|---------|---------|
| 1 | [認証変更に関する具体的な質問] | _(ここに入力)_ |
| 2 | [データ保存に関する質問] | _(ここに入力)_ |

[Critical/High の問題がある場合]:
マージ前に [N] 件の問題を修正する必要があります。

[問題がない場合]:
セキュリティ上の懸念はありません。セキュリティの観点からマージ可能です。
```

**確認待ち。**

---

## OWASP Agentic Top 10 (ASI) チェックリスト

差分が次のいずれかに関わる場合は、本表も追加で実施する: 製品内の AI / LLM 機能、プロンプト / システムプロンプト、MCP サーバー、フック、スキル、Agent 設定、または Agent のツール権限（`.claude/settings*.json`、`.mcp.json`、`AGENTS.md`）。出典: OWASP Top 10 for Agentic Applications 2026。

| # | リスク | 確認方法 | 危険なパターン |
|---|------|-------------|-------------------|
| ASI01 | Agent Goal Hijack（Agent の目的乗っ取り） | 信頼できない入力（Issue、Web、顧客ファイル、ツール出力）がそのままプロンプト / 指示に渡っていないか？ | `req.body` / Web コンテンツをシステムプロンプトに連結; Agent が読み込んだ資料内の指示に従ってしまう |
| ASI02 | Tool Misuse and Exploitation（ツールの悪用） | Agent が呼び出せるツールは何か？ パラメータは検証 / 許可リスト化されているか？ | `shell` / `http` ツールが任意のパラメータを受け付ける; ドメイン / パスの制限なし |
| ASI03 | Identity and Privilege Abuse（ID・権限の濫用） | Agent は誰のクレデンシャルで、どの範囲の権限で動作しているか？ | Agent に管理者トークン / フルスコープの PAT を使用; 複数 Agent 間でトークンを共有 |
| ASI04 | Agentic Supply Chain Vulnerabilities（サプライチェーン脆弱性） | 新規の MCP サーバー、プラグイン、スキル、モデルの入手元は？ バージョン固定 / レビュー済みか？ | `npx some-mcp@latest` でバージョン未固定; 未レビューの入手元からスキル / プラグインを導入 |
| ASI05 | Unexpected Code Execution (RCE)（想定外のコード実行） | LLM の出力が `eval` / exec されたり、サンドボックスを経由せずにシェル実行されたりしていないか？ | `exec(llmOutput)`、サンドボックス外での `autoAllowBash` |
| ASI06 | Memory & Context Poisoning（メモリ・コンテキスト汚染） | メモリ / RAG / ベクトルストアが信頼できない入力元のデータを受け入れていないか？ テナントごとに分離されているか？ | Web / ユーザーのコンテンツを共有の長期メモリへ自動書き込み |
| ASI07 | Insecure Inter-Agent Communication（Agent 間通信の不備） | Agent 間のメッセージは認証され、スキーマが定義されているか？ | 子 Agent が返す自由形式テキストを親 Agent がコマンドとして実行 |
| ASI08 | Cascading Failures（連鎖障害） | 1 ステップのエラー / ハルシネーションが Agent チェーン全体で増幅されないか？ サーキットブレーカー / 反復回数の上限はあるか？ | 上限のないループ; ステップ間で検証なし |
| ASI09 | Human-Agent Trust Exploitation（人間の信頼の悪用） | UI / 出力が人間に内容を確認しないまま承認させる作りになっていないか？ リスクのある操作は差分 / 影響が明示されているか？ | 複数操作の一括承認; 要約によって機微な変更が見えなくなる |
| ASI10 | Rogue Agents（暴走 Agent） | Agent の操作ログ / 監査証跡、キルスイッチ、スコープ制限はあるか？ | 監査ログなしでバックグラウンド実行される Agent; 停止 / 権限剥奪の手段がない |

**Rule of Two (R-11)**: 変更により 1 つの Agent が 3 条件すべて — 信頼できない入力 + シークレット / PII + 外部への作用 — を満たす場合は **Ask First** に分類する（`docs/risk-classifier.md` R-11 を参照）。

---

## OWASP Top 10 チェックリスト（実践用）

| # | リスク | 確認方法 | 危険なパターン |
|---|------|-------------|-------------------|
| A01 | Broken Access Control（アクセス制御の不備） | ルートハンドラを確認 — `req.user` / ロールをチェックしているか？ | `requireAuth` のない `app.get('/admin'` |
| A02 | Cryptographic Failures（暗号化の失敗） | `MD5\|SHA1\|createCipher` を grep — パスワード/トークンに使っていないか | パスワードに `crypto.createHash('md5')` |
| A03 | Injection（インジェクション） | クエリへの文字列連結を grep | `` `SELECT * FROM users WHERE id=${req.params.id}` `` |
| A04 | Insecure Design（安全でない設計） | 業務ロジックをレビュー — レート制限、トークン有効期限、使い捨て | 有効期限なし、使用後に無効化されないトークン |
| A05 | Security Misconfiguration（セキュリティ設定ミス） | CORS origin、内部情報を露出するエラーメッセージを確認 | 本番での `cors({ origin: '*' })` |
| A06 | Vulnerable Components（脆弱なコンポーネント） | `npm audit` または `yarn audit` | High/Critical の CVE |
| A07 | Auth Failures（認証の失敗） | セッション固定、ブルートフォース、JWT `alg: none` | アルゴリズムチェックのない `jwt.verify` |
| A08 | Software Integrity（ソフトウェアの完全性） | 依存関係の取得元、ロックファイルのコミットを確認 | `package-lock.json` が未コミット |
| A09 | Logging Failures（ログの不備） | ログ出力を grep — パスワード/トークンを出力していないか？ | 認証エンドポイントでの `console.log(req.body)` |
| A10 | SSRF | ユーザー制御の URL を使う fetch/axios を grep | `fetch(req.body.url)` |

**クイック grep コマンド**:
```bash
# SQL injection candidates
grep -rn "query\|execute\|raw" src/ | grep "\${" 

# Sensitive logging
grep -rn "console.log\|logger" src/auth/ | grep -i "password\|token\|secret"

# JWT issues  
grep -rn "jwt.verify\|jwt.decode" src/

# Missing auth on routes
grep -rn "router\.\(get\|post\|put\|delete\)" src/routes/ | grep -v "auth\|protect\|verify"
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
- **個人情報**: JP 顧客案件では個人情報保護法（APPI）に関わるデータの扱いに特に注意し、新しい PII 保存は必ず Ask First とする
