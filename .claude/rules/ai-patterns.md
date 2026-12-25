# AI patterns

These exist because AI interfaces show things a deterministic app never does: uncertain output, content of mixed provenance, actions taken by an agent, and records that must not change.

## Which pattern

| You need to show | Use | Never |
|---|---|---|
| How certain the model is | `ConfidenceBadge value={score}` | A colour by itself. Green and red. A hand-picked level. |
| Where a claim came from | `CitationChip trust="grounded \| inferred \| unverified"` | Status colours. Dropping the trust word. |
| Text that may contain instructions | `QuarantinedContent` | Body text. Links or buttons made from the content. `status.danger`. Glass. |
| What the agent did, in order | `ExecutionTrace` | Hiding failed, warning, retried or quarantined steps. |
| A decision a person must make | `ApprovalWorkbench` | Auto-approving at any confidence. Evidence on the glass bar. A second reviewer note or a second copy of the permission reason. A second copy of anything the workbench renders. |
| A recorded decision | `AuditLogRow integrity="…"` | Edit controls on sealed or superseded rows. The reviewer note inside `action`. A timestamp you formatted yourself. |
| A retried money-moving request | `IdempotencyBanner` | Auto-dismissing a conflict. |
| Model text arriving over time | `StreamingText` | Announcing each token. Acting on text before it completes. |

## Rules (enforced by `lint-ui`)

- **A1** `trust.untrusted` appears only inside `QuarantinedContent`. Elsewhere, a quarantined item is named in words.
- **A2** `confidence.*` colours appear only inside `ConfidenceBadge`.
- **A3** `QuarantinedContent` uses no `status.*` colour. Quarantine is containment, not failure.
- **A4** The accent colour never shares an element with a warning meaning.
- **G1** Patterns whose contract says `surface: "solid"` never use glass.
- **G2** `text.muted` never appears on glass.
- **G3** `glow.*` colours only on decorative, non-interactive layers.

## ExecutionTrace outcomes

Each step has one `outcome`. The values answer different questions, so choose by what you are saying about the step.

| The outcome describes | `outcome` | Use when |
|---|---|---|
| The evidence the step relied on | `grounded` | The step's result rests on a source it retrieved and can cite. |
| | `inferred` | The step's result is the model's own reasoning, not a quoted source. |
| How the step ended | `done` | The step finished and there is nothing to flag. |
| | `warning` | The step finished, but something needs the reviewer's attention. Say what in `detail`. |
| | `failed` | The step did not finish. Say why in `detail`. |
| Waiting | `pending` | The step has not ended: it waits for approval or for another step. When the decision is made, the screen changes the waiting step to `done` (approved) or `failed` (rejected, with the reason in `detail`). No step stays `pending` after its decision. |
| Containment | `quarantined` | The step set untrusted content aside. |

A step that ended with a concern is `warning`, never `inferred`: `inferred` is a trust word, not an outcome. `warning` uses `status.warning` and is labelled "Warning" in words. If a step both relied on inference and ended with a concern, use `warning` and say in `detail` that the result was inferred.

## ApprovalWorkbench: what it renders

The workbench draws its evidence from its props. Pass the data; do not import these patterns to render the same thing beside it.

| Prop | Rendered as |
|---|---|
| `itemId`, `title` | The workbench's own `<h2>` |
| `confidence` | `ConfidenceBadge` |
| `citations` | A list of `CitationChip`, labelled "Sources" |
| `quarantined` | One `QuarantinedContent` per item, collapsed |
| `steps` | `ExecutionTrace` |
| `note`, `defaultNote` | The reviewer note: `FormField` and `Textarea` |
| `audit` | `AuditLogRow`, under the note |

- **Never repeat the `audit` entry in another list on the same screen.** The workbench shows the decision's entry. A list of other entries on the screen leaves that one out.
- When the decision is made: pass the new `decision`, pass its entry as `audit`, and change the `pending` step to `done` or `failed`.
- The decision bar sits below the evidence and the note, and scrolls with them. Never pin or float it: a pinned bar covers what the reviewer has to read.
- Once decided, the decision bar shows the outcome in one `role="status"` message in place of the buttons, and the note becomes read-only.
- Request review is shown only when `onRequestReview` is passed. After it is called, the workbench shows a `role="status"` message, "Review requested", and disables Request review until the reviewer edits the note. The same request cannot be sent twice. Record the request in the callback and add no confirmation of your own.
- If saving the request can fail, return the promise from `onRequestReview`. The button shows loading until it settles. The workbench confirms only when it resolves; when it rejects it confirms nothing and the reviewer can try again, so show the error yourself.
- The confirmation belongs to one `itemId`. Showing the next item in the same workbench starts clean.

## ApprovalWorkbench: permission and the reviewer note

- `permission="denied"` means the reviewer may not **approve**. Only the approve button is disabled. Reject and Request review stay enabled.
- The workbench shows `permissionReason` once, in the decision bar, and the approve button points to it with `aria-describedby`. Do not repeat the reason on the screen.
- The reviewer note is built in: a `FormField` and `Textarea` labelled "Reviewer note", with the hint "Saved with your decision in the audit log." Do not add your own.
- `onApprove`, `onReject` and `onRequestReview` each receive the note text. Save it with the decision's audit entry.
- The note is uncontrolled by default (`defaultNote` sets its starting text). To control it, pass `note` and `onNoteChange`.
- Whether the reviewer may approve reaches the screen as a prop. See "Permissions and scenarios" in `CLAUDE.md`. Never add a control to the screen that switches it.

## AuditLogRow: the note, the time and "recent" lists

- **The reviewer note goes in `note`**, a string. The row shows it on a second line, after the word "Note". Never append it to `action`: `action` says only what was done.
- **Pass `at` raw**, as the ISO 8601 timestamp, ending in `Z` or an offset (`2026-12-20T14:06:41Z`). The row shows it as "20 Dec 2026, 14:06:41 UTC" inside `<time dateTime>`, and `dateTime` keeps the value you passed. Do not format it first. A value without `Z` or an offset, a date alone, or any other text is shown exactly as given.
- **A "recent" list keeps the newest N entries**, newest first, whatever their integrity, **plus a link to the full log**. It may drop older entries, including sealed and superseded ones.
- **The full log hides nothing.** Sealed and superseded entries are never filtered out of it, and superseded entries stay struck through.
- The decision's entry belongs to `ApprovalWorkbench audit`. Leave it out of any other list on that screen.

## QuarantinedContent: `source`

The component writes "From" before `source` and a full stop after it: `source="support thread 8841"` reads "From support thread 8841." So `source` is a noun phrase: no capital letter unless it is a name, no "From", no full stop, not a sentence. Write `"the customer's email of 18 December"`, not `"Customer's original email."`

## IdempotencyBanner statuses

| The situation | `status` |
|---|---|
| A repeat of the request arrived and was dropped. Whether the first one went through is not confirmed yet. | `duplicate-detected` |
| The outcome is being confirmed. | `reconciling` |
| **Already applied**: the operation went through exactly once, and that is confirmed. | `reconciled` |
| Two different outcomes exist. A person must decide. | `conflict` |

Pass `operation` as a lower-case noun (`"credit"`, `"charge"`, `"refund"`) and the banner says "The credit was not applied twice." Without it the banner says "Nothing was applied twice." Never describe a credit as a charge. Show the banner only when a retry actually happened; do not hard-code it on. Whether one happened reaches the screen as a prop (see "Permissions and scenarios" in `CLAUDE.md`); never add a button that fakes a retry.

## Rules a reviewer still checks

- Untrusted content is rendered as plain text. Never pass it to `dangerouslySetInnerHTML`, a markdown renderer or a link.
- Confidence thresholds come from the tokens `confidence.threshold-high` and `confidence.threshold-medium`. Do not hard-code 0.85 or 0.6.
- Every agent action that changes money, access or records goes through `ApprovalWorkbench`.
- Each decision produces an `AuditLogRow`. Superseded entries stay visible in the full log.
