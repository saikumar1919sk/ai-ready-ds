# AI patterns

These exist because AI interfaces show things a deterministic app never does: uncertain output, content of mixed provenance, actions taken by an agent, and records that must not change.

## Which pattern

| You need to show | Use | Never |
|---|---|---|
| How certain the model is | `ConfidenceBadge value={score}` | A colour by itself. Green and red. A hand-picked level. |
| Where a claim came from | `CitationChip trust="grounded \| inferred \| unverified"` | Status colours. Dropping the trust word. |
| Text that may contain instructions | `QuarantinedContent` | Body text. Links or buttons made from the content. `status.danger`. Glass. |
| What the agent did, in order | `ExecutionTrace` | Hiding failed, retried or quarantined steps. |
| A decision a person must make | `ApprovalWorkbench` | Auto-approving at any confidence. Evidence on the glass bar. |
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
