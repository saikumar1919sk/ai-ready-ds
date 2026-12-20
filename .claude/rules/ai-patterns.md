# AI patterns

These exist because AI interfaces show things a deterministic app never does: uncertain output, content of mixed provenance, actions taken by an agent, and records that must not change.

## Which pattern

| You need to show | Use | Never |
|---|---|---|
| How certain the model is | `ConfidenceBadge value={score}` | A colour by itself. Green and red. A hand-picked level. |
| Where a claim came from | `CitationChip trust="grounded \| inferred \| unverified"` | Status colours. Dropping the trust word. |
| Text that may contain instructions | `QuarantinedContent` | Body text. Links or buttons made from the content. `status.danger`. Glass. |
| What the agent did, in order | `ExecutionTrace` | Hiding failed, warning, retried or quarantined steps. |
| A decision a person must make | `ApprovalWorkbench` | Auto-approving at any confidence. Evidence on the glass bar. A second reviewer note or a second copy of the permission reason. |
| A recorded decision | `AuditLogRow integrity="…"` | Edit controls on sealed or superseded rows. |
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
| Waiting | `pending` | The step has not ended: it waits for approval or for another step. |
| Containment | `quarantined` | The step set untrusted content aside. |

A step that ended with a concern is `warning`, never `inferred`: `inferred` is a trust word, not an outcome. `warning` uses `status.warning` and is labelled "Warning" in words. If a step both relied on inference and ended with a concern, use `warning` and say in `detail` that the result was inferred.

## ApprovalWorkbench: permission and the reviewer note

- `permission="denied"` means the reviewer may not **approve**. Only the approve button is disabled. Reject and Request review stay enabled.
- The workbench shows `permissionReason` once, in the decision bar, and the approve button points to it with `aria-describedby`. Do not repeat the reason on the screen.
- The reviewer note is built in: a `FormField` and `Textarea` labelled "Reviewer note", with the hint "Saved with your decision in the audit log." Do not add your own.
- `onApprove`, `onReject` and `onRequestReview` each receive the note text. Save it with the decision's audit entry.
- The note is uncontrolled by default (`defaultNote` sets its starting text). To control it, pass `note` and `onNoteChange`.

## IdempotencyBanner statuses

| The situation | `status` |
|---|---|
| A repeat of the request arrived and was dropped. Whether the first one went through is not confirmed yet. | `duplicate-detected` |
| The outcome is being confirmed. | `reconciling` |
| **Already applied**: the operation went through exactly once, and that is confirmed. | `reconciled` |
| Two different outcomes exist. A person must decide. | `conflict` |

Pass `operation` as a lower-case noun (`"credit"`, `"charge"`, `"refund"`) and the banner says "The credit was not applied twice." Without it the banner says "Nothing was applied twice." Never describe a credit as a charge. Show the banner only when a retry actually happened; do not hard-code it on.

## Rules a reviewer still checks

- Untrusted content is rendered as plain text. Never pass it to `dangerouslySetInnerHTML`, a markdown renderer or a link.
- Confidence thresholds come from the tokens `confidence.threshold-high` and `confidence.threshold-medium`. Do not hard-code 0.85 or 0.6.
- Every agent action that changes money, access or records goes through `ApprovalWorkbench`.
- Each decision produces an `AuditLogRow`. Superseded entries stay visible.
