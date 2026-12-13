---
name: dev-autopilot
description: >
  自律実行用の coding harness を使い、baseline、反復実装、検証、独立レビュー、
  controlled escalation を実行する。"autopilot"、"自律でタスクを実行"、"タスクを最後まで自律実行"、
  "agent loop"、"autonomous agent loop"、または /dev-autopilot で起動する。
metadata:
  adlc-invocation: explicit
---

# Skill: /dev-autopilot
**ロール**: Autonomous Developer
**目的**: リスク分類済みタスク向けの opt-in 自律レーン — initializer、インクリメンタル実装ループ、独立した 2 名の evaluator、証跡ベースのハンドオフ。`/dev-implement` のようなファイルごとの確認ゲートはない。

---

## 重要

これは **opt-in** レーンであり、デフォルトの手動レーン
`/dev-analyze` → `/dev-implement` → `/dev-review` → `/dev-pr` を置き換えるものではない。フレームワーク内の
他の全スキルは各ステップ後のハードストップを維持する。autopilot はユーザーが明示的に自律実行を許可した
タスクにのみ適用する。`docs/agent-harness.ja.md` を読み、タスク全体を通じて operating contract として従うこと。

---

## 実行ガイド

### Step 0 — リスクと自律権限のゲート

`docs/risk-classifier.ja.md` でタスクを分類する: 入力種別、該当する R-01..R-11 項目、
tiny/normal/high-risk のレーン。Hard Trigger に該当する場合 → `assets/ask-first-gates.ja.md` の
`⚠️ Ask First Gate` 形式を使い、続行前に停止してシニアの確認を得る。

**Rule of Two (R-11) — 実行拒否条件**: タスクが次の 3 条件をすべて満たす場合 — (a) ループが信頼できない入力（チーム外の人による Issue / コメント、顧客ファイル、Web、サードパーティ製ツールの出力）を読み込む、(b) 環境にシークレット / PII / 機微なシステムが存在する、(c) envelope が外部への作用（ネットワーク、push / PR、API 呼び出し、メッセージ送信）を許可している — **autopilot は実行してはならない**。条件を 1 つ除去する案（サンドボックス `templates/settings.sandbox.json`、読み取り専用トークン、push / PR 権限の剥奪）を提示するか、手動レーン `/dev-analyze` に切り替える。シニアの承認で R-11 を解除することはできない。

何かを実行する前に、`AskUserQuestion` を 1 回使って次を確認する: Task ID、目的/AC、ベースブランチまたは
worktree、許可するコマンド、反復予算（iteration budget、デフォルト 3）、PR 作成権限。**high-risk の承認は
Step 3 の必須 evaluator ループを免除しない。**

**ファイル編集前に確認待ち。**

---

### Step 1 — Initializer と永続 state

1. `docs/tasks/[TASK-ID]/analysis.md` が既に存在すれば読む（tiny レーンではスキップ可 — その場合は計画を
   直接 state に記録する）。
2. 目的を検証可能な AC に正規化する。
3. `docs/agent-harness.ja.md` のテンプレートを使って `docs/tasks/[TASK-ID]/agent-state.md` を作成する。
4. 意味のある最小の baseline（リポジトリ既存の build/test）を実行し、コマンド + 結果を記録する —
   **コードに触れる前に**。before/after のシグナルなしに、既存の失敗をこのタスクのせいにしないこと。

原因不明の baseline 失敗や要件の矛盾 → `agent-state.md` に `status: blocked` を設定し、
`AskUserQuestion` でエスカレーションする。

---

### Step 2 — インクリメンタル実装ループ

各イテレーションで:

1. 未完了の AC のうち最小のものを選び、一貫した 1 つの増分を作る — `/dev-implement` と同じ規律:
   先走らない、範囲外のリファクタリングをしない、定義された AC を超える機能を追加しない。
2. まず狭い決定的なチェック（関連する単体テスト）を実行し、増分が完成したら広いチェックを実行する。
3. コマンド、要約した出力、次の仮説を `agent-state.md` に記録する — **Decisions**（何をなぜ決めたか）、
   **Next steps**（具体的な次のアクション）、**Open questions**（未解決事項）の各欄に。
4. 同じブロッカーが本質的に異なる 2 つの仮説で失敗した場合、または反復予算を使い切った場合 →
   エスカレーションする。

データを失う可能性のあるマイグレーション → 必ず停止して確認し、無人で作成しない。機微な変更
（`assets/ask-first-gates.ja.md`）→ 直ちに停止し、決して単独で判断しない。

---

### Step 3 — 独立 evaluator ループ（2 名の blind evaluator + anti-sycophancy チェック）

完成した増分ごとに、互いにブラインドな read-only evaluator を **2 名** 生成する — 一方の verdict を
もう一方のプロンプトに絶対に貼り付けないこと:

```
Agent({
  subagent_type: "autopilot-reviewer",
  description: "Evaluate autonomous iteration (Evaluator A)",
  prompt: "Read agents/autopilot-reviewer.md. Evaluate TASK_ID, AC, RISK_LANE, BASE_BRANCH, ITERATION, analysis/state paths, validation evidence, and git diff. Return JSON only.",
  model: "sonnet"
})

Agent({
  subagent_type: "autopilot-adversary",
  description: "Evaluate autonomous iteration (Evaluator B — adversarial)",
  prompt: "Read agents/autopilot-adversary.md. Same TASK_ID, AC, RISK_LANE, BASE_BRANCH, ITERATION, analysis/state paths, validation evidence, and git diff — do NOT reveal Evaluator A's verdict. Return JSON only.",
  model: "sonnet"
})
```

2 つの verdict を突き合わせる:

- **いずれかが `changes_required` を返す** → blocking として扱う。両方の指摘を `agent-state.md` に記録し、
  修正、再検証し、両 evaluator を再度生成する。
- **いずれかが `escalate` を返す** → 証跡と、必要最小限の人間の判断事項を添えて停止する。
- **両方が `pass` を返す** → 全会一致承認のケース — **まだ確定しない**。devil's-advocate の再チェックを
  もう 1 回生成する:

```
Agent({
  subagent_type: "autopilot-reviewer",
  description: "Devil's-advocate re-check on unanimous pass",
  prompt: "Both independent evaluators returned pass for this iteration. Assume that is wrong. Re-read the same evidence and git diff and argue the strongest case for why this should NOT pass. If you find a genuine blocking issue, return verdict: changes_required with the finding. If after genuinely trying you find nothing, return verdict: pass and state explicitly what you tried to break. Return JSON only, same shape as agents/autopilot-reviewer.md.",
  model: "sonnet"
})
```

  - そこで本当の blocking 問題が見つかれば `changes_required` として扱う。
  - 何も見つからなければ `pass` は正当に得られたものとなる（3 回の独立した pass による証跡）— AC を
    完了としてマークし、続行または確定する。

3 名の evaluator は全て read-only であり、オーケストレーターはいずれの blocking 指摘も免除できない。
完全な監査証跡のため、全ての verdict（最終のものだけでなく）を `agent-state.md` に記録する。

---

### Step 4 — 証跡ベースのハンドオフ

`templates/verification.ja.md` から `docs/tasks/[TASK-ID]/verification.md` を作成する: 全 AC を
コマンド出力、再現可能な手動観察、または明示的に記載した制約事項のいずれかに対応付ける。`signOffStatus` を
`Pass` にできるのは、Step 3 の evaluator ループが `pass` を返し、（全会一致の場合は）anti-sycophancy
チェックも通過した後に限る。

`templates/review-log.ja.md` から `docs/tasks/[TASK-ID]/review-log-R1.md` を書き出し、
`verdict: approve`（non-blocking 項目が残る場合は `approve-with-fixes`）と
`reviewer: AI (autopilot dual-evaluator)` を記入する — これにより、`/dev-review` を通過済みの手動レーンの
タスクと同様に、別途 `/dev-review` を実行せずにそのまま `/dev-pr` へ進める。Step 3 の 2 名の独立
evaluator + devil's-advocate チェックがそれと同等であるため。

```
Autopilot 完了 — [TASK-ID]

イテレーション: [N] / [budget]
実行コマンド: [一覧]
変更ファイル: [N ファイル]
残存リスク: [あれば]

成果物:
- docs/tasks/[TASK-ID]/agent-state.md
- docs/tasks/[TASK-ID]/verification.md
- docs/tasks/[TASK-ID]/review-log-R1.md

**ここで停止します。** 別途権限がない限り、push、merge、/dev-pr の自動実行はしません。
```

**push / merge / `/dev-pr` 実行前に人間の権限付与待ち。**

---

## JP 特有の考慮事項

- **JST タイムゾーン**: イテレーションのタイムスタンプ、baseline 記録には JST (UTC+9) を使用
- **リスク分類**: Step 0 で必ず `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用

---

## ルール

- 失敗はフィードバックである — pass を作り出すためにテストを弱めたり AC を書き換えたりしない。
- 同じブロッカーで本質的に異なる 2 つの仮説が失敗した場合、原因不明の baseline 失敗、要件の矛盾、
  反復予算の枯渇のいずれかでエスカレーションする。
- high-risk または Ask First トリガーは、実装前に必ず確認が必要。承認があってもセキュリティ/アーキテクチャ
  レビューや evaluator の verdict は免除されない。
- evaluator は read-only であり、実装を変更したり自身の指摘を免除したりしてはならない。
- 別途権限なしに push、merge、リリース、本番環境の変更をしない。
- R-11（Rule of Two）= YES の場合は実行しない。条件を 1 つ除去した後にのみ続行する。
- `agent-state.md`、`verification.md`、`review-log-R[N].md` がハンドオフのコンテキストである — チャット履歴に
  頼らないこと。
