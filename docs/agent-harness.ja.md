# Agent Harness 契約

ユーザーが `/dev-autopilot` で自律実行を明示的に許可した場合のみ使用します。長時間タスクをセッション間で
再開可能にし、検証可能な証拠がそろった場合だけ完了とします。

## 必須成果物

コード変更前に `docs/tasks/[TASK-ID]/agent-state.md` を作成し、status、iteration budget、目的と受入条件、
risk lane、許可範囲、baseline、検証証拠、reviewer verdict、未解決リスクを記録します。さらに、新しい
agent/human がログを読み返さずに即座に状況を把握できるよう、3 つの handoff フィールドを明記します:
**Decisions**（何を決めたか・理由）、**Next steps**（「実装を続ける」ではない具体的な次の一手）、
**Open questions**（未解決で resume を妨げる疑問）。

## Initializer

1. リポジトリ指示と git/worktree 状態を確認します。
2. `docs/risk-classifier.ja.md` でリスク分類し、機微変更には `assets/ask-first-gates.ja.md` を使用します。
3. 目的を検証可能な受入条件へ変換します。normal/high-risk では、既に `analysis.md`（`/dev-analyze` 由来）
   があれば実装前に作成/更新します。
4. 最小限で意味のある baseline を実行して記録します。before/after の証拠なしに既存失敗をタスク原因と
   判断しません。

## 自律ループ

1. 未完了の最小 AC を選び、一つの一貫した increment を実装します。
2. 狭い deterministic check から実行し、その後に広い check を行います。
3. コマンド、結果要約、次の仮説を `agent-state.md` に記録します。
4. 互いに blind な read-only evaluator を2名実行します: `agents/autopilot-reviewer.md` と
   `agents/autopilot-adversary.md`。両方が `pass` の場合、それを本当の pass として扱う前にもう1回
   devil's-advocate 的再チェックを実行します（`.claude/skills/dev-autopilot/SKILL.ja.md` 参照）。
5. verdict を処理します。`pass`（unanimous の場合は anti-sycophancy check 通過後）は続行/完了、どちらか
   の evaluator の `changes_required` は budget 内で修正と再評価、どちらかの `escalate` は証拠と必要な
   最小判断を提示して停止します。

失敗は feedback です。pass を作るために test を弱めたり AC を変更してはいけません。

## Guardrails

- High-risk と Ask First trigger は実装前の確認が必須で、承認後も security/architecture review を省略できません。
- 同じ blocker に対する異なる二つの仮説が失敗した場合、baseline failure を説明できない場合、要件競合、または iteration budget 到達時に escalation します。
- Evaluator は read-only で、自身の finding を waive できません。
- 別途許可なしに push、merge、release、production 変更を行いません。
- **Rule of Two (R-11)**: タスクが 3 条件すべて — 信頼できない入力、シークレット / PII、外部への作用 — を満たす場合、autopilot は自律実行を拒否します。条件を 1 つ除去する（例: `templates/settings.sandbox.json` によるサンドボックス化、読み取り専用トークン、push / PR の無効化）か、手動レーンに切り替える必要があります。承認では解除できません。
- `agent-state.md`、`analysis.md`、`verification.md`、`review-log-R[N].md` を handoff context とします。
- Evaluator（`autopilot-reviewer`、`autopilot-adversary`）を含む全 12 agent は `.claude/agents/` に `tools: Read, Grep, Glob` 付きの native subagent としてインストールされます。read-only はプロンプトだけでなく tools allowlist で強制されます。

### Ask First guard hook

プロンプトは助言にすぎません。guard hook は Ask First ゲートを決定的にします。`.claude/hooks/adlc-guard.js`（ソース: `bin/hooks/adlc-guard.js`）は Claude Code の `PreToolUse` hook で、ツール呼び出しが機微なパスを編集する、または影響の大きいコマンドを実行する場合に `permissionDecision: "ask"` を返すため、必ず人間の確認が必要になります。手動レーン、`/dev-autopilot`、subagent 内のすべてに適用されます。Ask First #1、#4、#6、#11、#12（`assets/ask-first-gates.ja.md`）を強制します。

- **ルール**: `.claude/adlc-guard.json` — チームが所有し、差分でレビュー。`paths` = プロジェクトルートからの相対 glob（`{ "glob": "**/migrations/**", "gate": "..." }`）、`commands` = 正規表現（`{ "regex": "\\bterraform\\s+(apply|destroy)\\b", "gate": "..." }`）。ファイルがない場合は hook 内蔵のデフォルトを使用。
- **ルール検証**: `node .claude/hooks/adlc-guard.js --check`
- **セッション単位で無効化**: `ADLC_GUARD=off`
- **Fail-open**: hook 自身の内部エラー（設定破損など）時は何も返さず、チームがリポジトリから締め出されることはありません。ルール編集後は `--check` を実行してください。
- **登録**: インストーラーが `.claude/settings.json` にエントリをマージします。`settings.json` が有効な JSON でない場合はスキップされるため、手動で追加してください:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit|NotebookEdit|Bash|PowerShell",
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/adlc-guard.js\"" }
        ]
      }
    ]
  }
}
```

## Threat model (OWASP Agentic Top 10)

| ASI | ADLC におけるリスク | 既存のコントロール |
|---|---|---|
| ASI01 Agent Goal Hijack | Issue / PR / 顧客ファイルに悪意ある指示が含まれる | Rule of Two (R-11)。目的 / AC は `agent-state.md` に固定し、読み込んだ内容からは取得しない |
| ASI02 Tool Misuse | autopilot が envelope 外のコマンドを実行する | Step 0 で「許可するコマンド」を宣言。settings の permission deny。Ask First guard hook（`.claude/hooks/adlc-guard.js`）が機微なパス / コマンドに `ask` を返す。サンドボックステンプレート |
| ASI03 Identity & Privilege Abuse | Agent が広い権限のトークンを使用する | 信頼できない入力がある場合は読み取り専用トークン。push / PR には別途権限が必要 |
| ASI04 Supply Chain | 未レビューのスキル / MCP / プラグイン | Ask First #12。`/sec-review` の ASI チェックリスト |
| ASI05 Unexpected Code Execution | LLM の出力から生成されたシェルコマンド | `autoAllowBashIfSandboxed: false`。evaluator は read-only |
| ASI06 Memory & Context Poisoning | `agent-state.md` / 監査ログに悪意ある内容が書き込まれる | state はリポジトリ内のファイルで、差分でレビュー。共有メモリは自動ロードしない |
| ASI07 Inter-Agent Communication | evaluator が自由形式の verdict を返す | スキーマに準拠した JSON verdict（`agents/autopilot-*.md`）。2 名の evaluator は互いに blind。`.claude/agents/` の native subagent（`tools: Read, Grep, Glob`） |
| ASI08 Cascading Failures | ループがエラーを増幅する | iteration budget。2 つの仮説が失敗した時点でエスカレーション |
| ASI09 Human-Agent Trust | 人間が内容を確認せずにハンドオフを承認する | 証跡ベースのハンドオフ: AC → コマンド出力。anti-sycophancy の再チェック |
| ASI10 Rogue Agents | Agent がスコープ外で動作し、停止できない | `audit.md` は追記のみ。専用 worktree。権限付与前は push / merge しない |

**サンドボックスプロファイル**: `templates/settings.sandbox.json` は Claude Code のサンドボックス（ネットワーク許可リスト、サンドボックス外コマンドのブロック）を有効化し、`.env` / シークレットの読み取り、`curl` / `wget`、`git push` を deny します。autopilot を実行する worktree の `.claude/settings.local.json` にマージし、`allowedDomains` をプロジェクトに合わせて調整してください。サンドボックスは macOS、Linux、WSL2 で動作します（Windows ネイティブ環境では WSL2 が必要）。サンドボックスはリスクを低減しますが、絶対的なセキュリティ境界ではありません。

## 完了条件

全 AC に証拠または明記した limitation があり、evaluator loop が `pass`、`verification.md` と
`review-log-R[N].md`（`verdict: approve` または `approve-with-fixes`）が記録された場合のみ完了します。

## Recovery tier（現状とロードマップ）

autonomy-tier × recovery-tier タクソノミー（none → retry → resumable → durable）に基づく:

- **現在の recovery tier: `resumable`** — `agent-state.md` はセッション間で読み返せる markdown
  チェックポイントだが、resume は agent/human が再度読み解くことに依存しており、自動 resume を実行する
  仕組みはない。
- **`durable` には未到達** — crash 後に自動復旧する process/daemon が存在せず、iteration 途中で
  セッションが中断された場合は human が `agent-state.md` を開いて手動で続行を指示する必要がある。
- **現在の autonomy tier**: `checkpoint-gated`（各 increment に evaluator が必要、`escalate` では human
  も必要）と `bounded`（宣言済み iteration budget 内で実行）の間 — `/dev-autopilot` の Step 0 は常に
  ファイル変更前の確認を要求するため `headless` ではない。
