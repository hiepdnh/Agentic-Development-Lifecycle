---
name: dev:autopilot
description: >
  自律実行用の coding harness を使い、baseline、反復実装、検証、独立レビュー、
  controlled escalation を実行する。"autopilot"、"自律でタスクを実行"、"タスクを最後まで自律実行"、
  "agent loop"、"autonomous agent loop"、または /dev:autopilot で起動する。
metadata:
  adlc-invocation: explicit
---

# /dev:autopilot
**ロール**: Autonomous Developer
**目的**: リスク分類済みタスク向けの opt-in 自律レーン — initializer、インクリメンタル実装ループ、独立した 2 名の evaluator、証跡ベースのハンドオフ。`/dev:implement` のようなファイルごとの確認ゲートはない。

---

## 重要

これは **opt-in** レーンであり、デフォルトの手動レーン
`/dev:analyze` → `/dev:implement` → `/dev:review` → `/dev:pr` を置き換えるものではない。他の全スキルは
各ステップ後のハードストップを維持する。autopilot はユーザーが明示的に自律実行を許可したタスクにのみ
適用する。`docs/agent-harness.ja.md` を読み、operating contract として従うこと。

---

## 実行ガイド

### Step 0 — リスクと自律権限のゲート

`docs/risk-classifier.ja.md` で分類する: 入力種別、該当する R-01..R-11、tiny/normal/high-risk レーン。
Hard Trigger → `assets/ask-first-gates.ja.md` の形式を使い、停止してシニアの確認を得る。

**Rule of Two (R-11) — 実行拒否条件**: タスクが次の 3 条件をすべて満たす場合 — (a) ループが信頼できない入力（チーム外の人による Issue / コメント、顧客ファイル、Web、サードパーティ製ツールの出力）を読み込む、(b) 環境にシークレット / PII / 機微なシステムが存在する、(c) envelope が外部への作用（ネットワーク、push / PR、API 呼び出し、メッセージ送信）を許可している — **autopilot は実行してはならない**。条件を 1 つ除去する案（サンドボックス `templates/settings.sandbox.json`、読み取り専用トークン、push / PR 権限の剥奪）を提示するか、手動レーン `/dev:analyze` に切り替える。シニアの承認で R-11 を解除することはできない。

`question` ツールを 1 回使って次を確認する: Task ID、目的/AC、ベースブランチまたは worktree、許可する
コマンド、反復予算（デフォルト 3）、PR 作成権限。high-risk の承認は Step 3 の evaluator ループを
免除しない。

**編集前に確認待ち。**

### Step 1 — Initializer と永続 state

`docs/tasks/[TASK-ID]/analysis.md` が存在すれば読む（tiny レーンは計画を直接 state に記録する）。
目的を検証可能な AC に正規化する。`docs/agent-harness.ja.md` に従い `docs/tasks/[TASK-ID]/agent-state.md`
を作成する。意味のある baseline を実行し、コードに触れる前にコマンド + 結果を記録する。

原因不明の baseline 失敗や要件の矛盾 → `status: blocked` にしてエスカレーションする。

### Step 2 — インクリメンタル実装ループ

各イテレーション: 未完了の AC のうち最小のものを選び、一貫した 1 つの増分を作る（先走らない、範囲外の
リファクタリングをしない）。まず狭いチェック、その後に広いチェックを実行。コマンド/出力/次の仮説を
`agent-state.md`（Decisions / Next steps / Open questions）に記録する。同じブロッカーで本質的に異なる
2 つの仮説が失敗した場合、または予算を使い切った場合 → エスカレーションする。

### Step 3 — read-only evaluator ループ（2 名の blind evaluator + anti-sycophancy チェック）

増分ごとに `task(subagent_type: "oracle")` を互いにブラインドな状態で **2 回** 呼び出す（evaluator A の
verdict を evaluator B のプロンプトに絶対に渡さない）:

- Oracle A: `agents/autopilot-reviewer.md` に基づくプロンプト — TASK_ID、AC、RISK_LANE、BASE_BRANCH、
  ITERATION、analysis/state パス、検証証跡、git diff。
- Oracle B（adversarial）: `agents/autopilot-adversary.md` に基づくプロンプト — 同じ入力、A の verdict は
  開示しない。

突き合わせ: いずれかが `changes_required` → blocking として扱い、両方の指摘を記録、修正、再検証し、
両方を再度呼び出す。いずれかが `escalate` → 証跡を添えて停止する。**両方 `pass`** →
`task(subagent_type: "oracle")` を 3 回目として devil's-advocate 再チェックで呼び出す（pass が誤りだと
仮定し、反対の最も強い論拠を示させる）。そこで本当の blocking 問題が見つかれば `changes_required` となり、
何も見つからなければ 3 回の独立チェックを経て `pass` が正当に得られたことになる。どの evaluator も
blocking 指摘を免除できない。全ての verdict を `agent-state.md` に記録する。

### Step 4 — 証跡ベースのハンドオフ

`templates/verification.ja.md` から `docs/tasks/[TASK-ID]/verification.md` を作成し、全 AC を証跡または
明示的な制約事項に対応付ける。`signOffStatus: Pass` にできるのは、evaluator ループが anti-sycophancy
チェックを通過して `pass` を返した後のみ。

`templates/review-log.ja.md` から `docs/tasks/[TASK-ID]/review-log-R1.md` を書き出し、`verdict: approve`
（または `approve-with-fixes`）と `reviewer: AI (autopilot dual-evaluator)` を記入する — これにより
`/dev:review` を別途実行せず、通過済みとして `/dev:pr` に進める。

```
Autopilot 完了 — [TASK-ID]。イテレーション: [N]/[budget]。変更ファイル: [N]。
成果物: agent-state.md、verification.md、review-log-R1.md。

ここで停止します。別途権限がない限り、push、merge、/dev:pr の自動実行はしません。
```

**push / merge / `/dev:pr` 実行前に人間の権限付与待ち。**

## JP 特有の考慮事項

- **JST タイムゾーン**: イテレーションのタイムスタンプ、baseline 記録には JST (UTC+9) を使用
- **リスク分類**: Step 0 で必ず `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加

## ルール

失敗はフィードバックであり、pass のためにテスト/AC を弱めない。同じブロッカーで異なる 2 つの仮説が失敗、
原因不明の baseline 失敗、要件の矛盾、予算の枯渇のいずれかでエスカレーションする。high-risk/Ask First は
必ず確認が必要。承認があってもセキュリティ/アーキテクチャレビューや evaluator の verdict は免除されない。
evaluator は read-only であり、自身の指摘を免除しない。別途権限なしに push/merge/リリースをしない。R-11（Rule of Two）= YES の場合は実行しない。条件を 1 つ除去した後にのみ続行する。
