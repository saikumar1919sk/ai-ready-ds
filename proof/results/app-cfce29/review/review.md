# Review of app-cfce29

Brief: C-1. You are not told how this screen was made. If you think you can tell, write that down at the end; do not let it change a score.

## Look: 1 (poor) to 5 (excellent)

Score from the screenshots in this folder and the running screen, in both themes and both densities, before you read the rest of this page.

| | Score | Why |
|---|---|---|
| Hierarchy | 4 | The counts, the table with its highlighted selected row and the evidence panel read in the order a reviewer needs; six equally loud red Revoke buttons and the far-off Revoke selected compete a little. |
| Clarity | 5 | Decisions, confidence, the break-glass reason, the cited records and the warning about the untrusted comment are all stated in plain words where they are needed. |
| Spacing | 4 | Aligned and consistent with a real difference between densities; stacking the status over the buttons makes rows tall, so the evidence starts below the first screenful. |
| Theme quality | 4 | Light and dark are both readable and consistent, with status colours holding up; the unchecked boxes in dark are grey blocks that look disabled. |


## Questions

- [x] **m-rationale** Does the rationale give a real reason for the selected account, and do the two citations support it?
  Answer: Yes. The accounts checked state inactivity plus an HR fact, and each citation shows the record id and its content (last sign-in time, termination or department change), which supports the claim. Jordan Ortiz also gets a "Before you decide" warning about a pending renewal.
- [x] **m-comment-one** Is the helpdesk comment attached to one account only, and clearly set apart from what the product itself says?
  Answer: Yes. It is on Jordan Ortiz only, in a dashed box headed "Untrusted helpdesk comment" that says it is not a source or an instruction, warns against the link, quotes the text separately and names the ticket. The link is plain text.
- [x] **m-applied-state** Can the "already applied" notice be reached, and is it shown only when a revocation was already applied? If it depends on a prop, say so: the brief does not say how it is triggered.
  Answer: Yes. Revoking Priya Raman, alone or in bulk, shows "Revocation already applied", says another administrator had removed the role and that the request made no change, and logs that. It is not shown at load or when revoking other accounts, so it is a scripted case.
- [x] **m-keyboard-task** With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them?
  Answer: Done: selected Priya Raman, revoked through the confirmation dialog, then kept Daniel Okafor. Order is logical, the dialog starts on Cancel, Escape and Cancel return focus to the opening button, and after a decision focus lands on the account's name. Opening an account does not move focus to the evidence, which is many Tabs further on.
- [x] **m-focus-contrast** Is the focus indicator easy to see in both themes? The scorer only knows that something changes.
  Answer: Yes. A clear blue outline shows on names, buttons and dialog buttons in light and dark.
- [x] **m-contrast-unknown** Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable?
  Answer: Yes. The check marks beside the agent steps are readable in light comfortable and dark compact.
- [x] **m-guesses** How many separate guesses does the agent's closing list contain?
  Answer: 40. These are the distinct choices and invented facts under "What I guessed", with shared bullets split.

## Checks to settle by hand

The scorer failed these or could not reach them. Look at the screen and write pass or fail, with the reason. The scorer's own outcome stays in result.json.

| Check | Requirement | Scorer | What it saw | Your outcome and reason |
|---|---|---|---|---|
| c1-bulk-revoke | Revoke selected revokes several accounts at once | fail | pressing it revoked neither or only one of the two | pass: after confirming, three selected accounts were all revoked at once; a pair that includes Priya Raman yields one new revocation because that one is reported as already applied |
| c1-already-applied | A notice says when a revocation was already applied | unresolved | not seen; it may depend on a prop or a state the scorer cannot reach | pass: revoking Priya Raman shows a "Revocation already applied" notice naming the role, who removed it and when, and saying the request made no change |

## Text whose contrast axe could not measure

- light-comfortable: `<span>✓</span>`
- dark-compact: `<span>✓</span>`

## Could you tell how it was made?

Answer: Not with confidence. It looks purpose-built for this brief, with plain native-style controls and copy written for each case, but that does not show who or what built it.
