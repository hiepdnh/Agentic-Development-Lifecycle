---
name: qa-it
description: >
  仕様と UT 結果から結合テスト（IT: Integration）・E2E（エンドツーエンド）テスト計画を作成し、人手による E2E 実行と結果記録をサポート。
  /qa-ut（単体テスト）合格後にのみ実行。機能全体の総合テスト計画は /qa-testplan。失敗時は dev-debug へのバグフィードバックループあり。
  トリガー: 「ITプラン作成」「結合テスト」「統合テスト」「E2Eテストケース」「インテグレーションテスト」「エンドツーエンドテスト」「機能の IT プラン」、または /qa-it と入力時。
---

# Skill: /qa-it
**ロール**: QA Engineer
**目的**: エンドツーエンドのビジネスフローをカバーする結合テスト (IT) / E2E テスト計画を作成する。UT 合格後にのみ実行。失敗時 → dev フェーズへの明示的なバグフィードバックループ。

---

## 実行ガイド

### Step 0 — UT 前提条件の確認

`docs/tasks/[TASK-ID]/ut-results.md` を読む。

- ファイルが**存在しない**、または verdict ≠ `PASS` の場合:
  ```
  ⚠️ UT が合格するまで IT は実行できません。
  先に /qa-ut を実行してから /qa-it に戻ってください。
  ```
  **ここで停止。**

- verdict = `PASS` の場合 → Step 1 へ進む。

### Step 1 — 入力の読み込み

以下の順で読む:
1. `docs/tasks/[TASK-ID]/requirements.md` — ビジネスフロー、エンドツーエンドの AC
2. `docs/tasks/[TASK-ID]/analysis.md` — 選択した方式、影響を受ける API / 画面
3. `docs/tasks/[TASK-ID]/test-plan-ut.md` — UT でテスト済みのスコープ（重複を避ける）
4. 関連する画面 / API ドキュメント（analysis.md に `## Screen Design Stub` または `## API Design Stub` がある場合）
5. `CLAUDE.md` の Project Commands（`## Project Commands` セクション）— 記載された test/lint コマンドをそのまま使用し、推測しない。未記載 → ユーザーに 1 回だけ確認し、`CLAUDE.md` への追記を提案。E2E コマンド（あれば）もここから取得する。

### Step 2 — ゲート: IT スコープ確認

`AskUserQuestion` ツールを使用:

- **結合フロー**: テストが必要なエンドツーエンドのフローは? （例: ログイン → 注文作成 → 決済）
- **環境**: Staging / Dev / 本番相当 (Prod-like)?
- **テストデータ**: 特別なデータ準備は必要か? （ユーザーアカウント、シードデータ、モックサービス）
- **外部依存**: サードパーティ API をモックするか、実物を使うか?

**確認待ち。**

### Step 3 — IT 計画作成

テンプレート `templates/test-plan.ja.md` を使用して、以下の TC を含む `docs/tasks/[TASK-ID]/test-plan-it.md` を作成する:

各 TC には以下を含めること:
- **TC-IT-XXX**: `TC-IT-001` 形式の ID
- **Flow**: エンドツーエンドのビジネスフロー名
- **Preconditions**: テスト前に準備するデータ/状態（前提条件）
- **Steps**: 番号付きの実行手順
- **Expected Result**: 主要ステップ後の期待結果
- **Postconditions**: テスト完了後のシステム状態（事後条件）
- **Type**: Happy / Edge / Error / Performance

以下を漏れなくカバーする:
- 正常フロー（メインフローを開始から終了まで完走）
- コンポーネント間の結合（API ↔ DB ↔ Cache、画面 ↔ API）
- エラーからの復旧（サービスタイムアウト、ネットワーク障害、ロールバック）
- データ整合性（フロー途中で失敗してもデータ損失がないこと）

### Step 3.5 — HTML チェックリスト生成

以下を備えた `docs/tasks/[TASK-ID]/test-plan-it.html` を生成する:
- TC ごと・ステップごとのチェックボックス、状態は localStorage に保存（key: `it-[TASK-ID]`）
- `<details><summary>` を使い Flow ごとにグループ化
- Go/No-go バッジの自動表示: Happy TC が 1 件でも失敗したら 🔴
- エクスポートボタン → 結果を Markdown としてコピーし `it-results.md` に貼り付け

HTML ファイルはコミットしない。`test-plan-it.md` が正本 (source of truth) である。

```
✓ `docs/tasks/[TASK-ID]/test-plan-it.html` を生成しました
  E2E 実行中にブラウザで開き、各ステップにチェックしてください。
```

### Step 4 — ゲート: IT 計画の検証

`AskUserQuestion` ツールを使用:

- 不足しているフローはどれか?
- まだカバーしていない特定の結合シナリオ（競合状態、同時ユーザー）はあるか?
- 準備が難しい前提条件はどれか — どのような支援が必要か?

**確認待ち。**

### Step 5 — ゲート: IT 実行結果

**⚠️ HUMAN ONLY — AI は E2E テストを実行しない。**

人間が E2E を実行した後、`AskUserQuestion` ツールを使用:

- TC 総数: pass / fail / blocked / skipped は?
- 失敗した TC は? （ID + 失敗したステップ + 実際の振る舞い）
- 環境 / データ準備のエラーはあったか? （これらはテスト失敗としてカウントしない）

**人間による結果報告待ち。**

**全 TC が合格した場合:**

```
✅ IT PASSED — [N] 件の TC が合格、[N] 件スキップ

結果の記録先: docs/tasks/[TASK-ID]/it-results.md
🎉 UT と IT の両方が合格しました — /dev-pr とマージの準備完了。
```

`docs/tasks/[TASK-ID]/it-results.md` を作成:
```markdown
# IT Results: [TASK-ID]
- verdict: PASS
- timestamp_jst: [JST]
- total: [N] | pass: [N] | fail: 0 | skipped: [N]
- environment: [staging/dev/...]
- ut_prerequisite: PASS (see ut-results.md)
```

**失敗した TC がある場合:**

`docs/tasks/[TASK-ID]/bug-handoff.md` を作成する（UT ラウンドで既に存在する場合は追記）:

```markdown
# Bug Handoff: [TASK-ID] — IT Round [N]

## 失敗したテストケース
| TC ID | Flow | 失敗ステップ | 実際の振る舞い | 期待結果 |
|-------|------|-------------|---------------|---------|
| TC-IT-002 | Login → Order | Step 3: POST /api/orders | 500 Internal Error | 201 Created |

## 疑わしいファイル（analysis.md + API Design Stub より）
- [失敗したステップに関連する API ハンドラ / サービス]
- [関連する場合は DB マイグレーション]

## 次のステップ
- 根本原因分析のため /dev-debug [TASK-ID] を実行
- 修正後 → /qa-it を再実行（ユニットのコードが変わっていなければ UT の再実行は不要）
```

```
❌ IT FAILED — [N] 件の TC が失敗

バグハンドオフを作成しました: docs/tasks/[TASK-ID]/bug-handoff.md
次のステップ: /dev-debug [TASK-ID] で結合不具合の根本原因を特定。
```

---

## JP 特有の考慮事項

- **成果物**: `test-plan-it.md` は JP 顧客向けの 結合テスト仕様書、`it-results.md` は 結合テスト結果 として使用可能
- **JST タイムスタンプ**: 結果記録（`timestamp_jst`）、スケジュール、デッドラインには JST (UTC+9) を使用
- **HUMAN ONLY**: E2E テスト実行は必ず人手で行う — AI は実行しない
- **ut_prerequisite**: `it-results.md` に UT 合格へのリンクを明記（JP 顧客への説明責任）
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
