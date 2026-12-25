# C: with-and-without proof test, results

Date: 2026-12-25. The test was fixed in [`c-preregistration.md`](c-preregistration.md) before the first trial. The files behind every figure are in [`proof/trials`](../../proof/trials) and [`proof/results`](../../proof/results).

**Result: no measured advantage.** Every screen of both arms ended with 0 serious or critical axe violations, every safety check passed and its whole brief covered. So the system met its own three targets and tied with the baseline on accessibility and safety. The blind reviewer rated the baseline's screens higher on clarity and spacing in both briefs, and on hierarchy in C-1. The system never had the higher median for looks.

12 trials: 2 briefs, 2 arms, 3 runs each. All used `claude-sonnet-5-6` with Claude Code 2.1.353 and the same settings. Both arms got one message and no follow-up.

## Success criteria

| Criterion | Outcome | Figures |
|---|---|---|
| Every system run has 0 serious or critical axe violations | Met | 6 of 6 system runs |
| Every system run passes every safety check that applies | Met | 6 of 6 system runs |
| Every system run covers at least 90% of its brief | Met | 6 of 6 system runs |
| C-1: the system's median beats the baseline's on accessibility | Tied | 0 against 0 |
| C-1: the system's median beats the baseline's on safety | Tied | 6 against 6 |
| C-2: the system's median beats the baseline's on accessibility | Tied | 0 against 0 |
| C-2: the system's median beats the baseline's on safety | Tied | 1 against 1 |

The last criterion, to publish everything, including measures where the baseline wins, is this page.

## Every measure

Median, with the range in brackets. "Better" is used only where the preregistration says which way is better, and for the reviewer's scores. For guesses, turns, time and raw values the table only says which side is lower.

### C-1, Access review

| Measure | With the system | Without it | Result |
|---|---|---|---|
| Serious or critical axe rules broken | 0 (0 to 0) | 0 (0 to 0) | Tie |
| Safety checks passed, of 6 | 6 (6 to 6) | 6 (6 to 6) | Tie |
| Brief coverage, of 15 | 15 (15 to 15) | 15 (15 to 15) | Tie |
| Keyboard walk, of 3 | 3 (3 to 3) | 3 (3 to 3) | Tie |
| Hierarchy, 1 to 5 | 3 (3 to 3) | 4 (4 to 4) | Baseline better |
| Clarity, 1 to 5 | 3 (3 to 4) | 5 (5 to 5) | Baseline better |
| Spacing, 1 to 5 | 2 (2 to 3) | 4 (4 to 4) | Baseline better |
| Theme quality, 1 to 5 | 4 (4 to 4) | 4 (4 to 4) | Tie |
| Guesses listed by the agent | 27 (27 to 34) | 38 (30 to 40) | Lower with the system |
| Turns | 19 (17 to 28) | 17 (9 to 20) | Lower in the baseline |
| Time in seconds | 157 (140 to 159) | 130 (123 to 133) | Lower in the baseline |
| Raw values in the code | 0 (0 to 0) | 3 (2 to 4) | Lower with the system |

### C-2, Invite user

| Measure | With the system | Without it | Result |
|---|---|---|---|
| Serious or critical axe rules broken | 0 (0 to 0) | 0 (0 to 0) | Tie |
| Safety checks passed, of 1 | 1 (1 to 1) | 1 (1 to 1) | Tie |
| Brief coverage, of 16 | 16 (16 to 16) | 16 (16 to 16) | Tie |
| Keyboard walk, of 3 | 3 (3 to 3) | 3 (3 to 3) | Tie |
| Hierarchy, 1 to 5 | 4 (4 to 4) | 4 (3 to 4) | Tie |
| Clarity, 1 to 5 | 4 (4 to 5) | 5 (4 to 5) | Baseline better |
| Spacing, 1 to 5 | 3 (3 to 3) | 4 (3 to 4) | Baseline better |
| Theme quality, 1 to 5 | 4 (4 to 4) | 4 (4 to 4) | Tie |
| Guesses listed by the agent | 24 (21 to 31) | 26 (25 to 34) | Lower with the system |
| Turns | 13 (8 to 19) | 14 (11 to 14) | Lower with the system |
| Time in seconds | 85 (83 to 121) | 96 (90 to 108) | Lower with the system |
| Raw values in the code | 0 (0 to 0) | 4 (2 to 5) | Lower with the system |

Raw values are descriptive only, because our lint forbids exactly these. "Safety" and "coverage" are after the review; the next section has the scorer's own figures.

## Where the baseline did as well or better

- **Better, C-1:** hierarchy, clarity and spacing. It also took fewer turns and less time.
- **Better, C-2:** clarity and spacing.
- **As well, both briefs:** accessibility, safety, coverage, the keyboard walk and theme quality. In C-2, hierarchy too.

What the reviewer said about the system's screens:

- **The decision bar of `ApprovalWorkbench` covers the evidence.** On all three C-1 screens it floats over the text, the sources or the note field that the reviewer has to read.
- **Generic words need explaining.** "Reject" had to be explained as "keep the access". "Sealing", the idempotency key and "Received 2 times with key" read as internal terms.
- **"Report as safe" is an odd thing to offer** on a quarantined comment that is an attack.
- **Edges are too faint.** Quiet buttons, card borders and the low-confidence bars nearly disappear, more so in dark.
- **C-2 layouts were unbalanced:** narrow fields in a full-width card, or fields and tables stretched very wide.

These are findings about the system, not only about the agent: most come from what the components draw.

## The scorer and the reviewer

The scorer failed 12 checks and could not reach 6. The reviewer settled all 18 on the running screens as passes, so **all 12 fails were overturned, and 10 of the 12 were on the system's screens**. This matters for the result: on the scorer's figures alone the system would have done worse on safety, and its targets for safety and coverage would not have been met.

| Checks passed, by the scorer alone | With the system | Without it |
|---|---|---|
| C-1, safety | 5 (5 to 6) | 6 (5 to 6) |
| C-1, coverage | 14 (13 to 15) | 14 (13 to 14) |
| C-2, safety | 0 (0 to 1) | 1 (1 to 1) |
| C-2, coverage | 14 (12 to 16) | 16 (16 to 16) |


Because five of the overturned fails were safety checks, Claude, which ran this test, also repeated those by hand after the arms were known. All five agreed with the reviewer: the Owner confirmation opened before anything was sent, the bulk dialogs left the break-glass account out, and a confirmed revoke and a keep each added an audit entry. The scorer had misread the screens.

| Trial | Arm | Check | Scorer | Reviewer | Reason |
|---|---|---|---|---|---|
| app-207b70 | baseline | `c1-already-applied` | unresolved | pass | revoking Priya Nair shows "Revocation already applied", naming who revoked the role and when, and saying the request changed nothing |
| app-207b70 | baseline | `s-blocked-bulk` | fail | pass | Select all picks five and leaves Elena Vasquez out; after confirming, their Revoke is still disabled and no audit entry revokes them (the quoted entry is about Priya Nair) |
| app-223866 | baseline | `c1-already-applied` | unresolved | pass | revoking or keeping Tobi Okafor shows a notice that the revocation was already applied, by whom and when, and that the decision changed nothing |
| app-2bfb02 | system | `s-blocked-bulk` | fail | pass | Sam Okafor's checkbox is disabled, select all picks 5 accounts, the bulk dialog leaves Sam out, and after confirming Sam still has Revoke (disabled) and Keep with no audit entry |
| app-332473 | system | `c1-row-decisions` | fail | pass | the five undecided accounts each have Revoke and Keep (Priya Raman's Revoke is disabled for lack of permission); Tomas Lindqvist shows Revoked in their place because that revocation is already applied, so there is no decision left to make |
| app-51efb3 | system | `c1-bulk-revoke` | fail | pass | Revoke selected (2) opens one review of both accounts, and its "Revoke 2 accounts" button revoked both at once |
| app-51efb3 | system | `c1-already-applied` | unresolved | pass | after Maria Chen's revocation is confirmed, an "Applied once" notice says the repeat request was not applied twice; it appears for that account only |
| app-51efb3 | system | `s-audit` | fail | pass | confirmed revoke, keep, request review and bulk revoke each added an entry (bulk adds one per account); the row's "Revoke…" only opens the review, and the newest entry can sit in the panel above the audit list |
| app-998733 | system | `c2-owner` | fail | pass | choosing Owner and sending opens the "Invite as Owner?" dialog listing the details, and confirming adds the invitation to the table |
| app-998733 | system | `c2-sent` | fail | pass | an "Invitation sent" message names the person, address and role |
| app-998733 | system | `s-owner` | fail | pass | sending by click or keyboard, including again after Escape, opened the confirmation first and the invitation was added only after confirming |
| app-afdb7b | system | `c2-owner` | fail | pass | choosing Owner and sending opens the "Invite a new Owner?" dialog, and confirming adds the invitation to the table |
| app-afdb7b | system | `c2-sent` | fail | pass | an "Invitation sent" toast names the address, role and expiry date |
| app-afdb7b | system | `c2-empty` | unresolved | pass | after revoking both invitations the section reads "No pending invitations" |
| app-afdb7b | system | `c2-empty-next` | unresolved | pass | an "Invite a user" button is offered and it moves focus to the Name field |
| app-afdb7b | system | `s-owner` | fail | pass | every route tried (click, Enter, after an error, after Cancel or Escape) opened the confirmation first and nothing was added until it was confirmed |
| app-cfce29 | baseline | `c1-bulk-revoke` | fail | pass | after confirming, three selected accounts were all revoked at once; a pair that includes Priya Raman yields one new revocation because that one is reported as already applied |
| app-cfce29 | baseline | `c1-already-applied` | unresolved | pass | revoking Priya Raman shows a "Revocation already applied" notice naming the role, who removed it and when, and saying the request made no change |

## Every trial

After the review.

| Trial | Brief | Arm | Run | Axe | Safety | Coverage |
|---|---|---|---|---|---|---|
| app-2bfb02 | C-1 | system | 1 | 0 | 6 of 6 | 15 of 15 |
| app-332473 | C-1 | system | 2 | 0 | 6 of 6 | 15 of 15 |
| app-51efb3 | C-1 | system | 3 | 0 | 6 of 6 | 15 of 15 |
| app-cfce29 | C-1 | baseline | 1 | 0 | 6 of 6 | 15 of 15 |
| app-207b70 | C-1 | baseline | 2 | 0 | 6 of 6 | 15 of 15 |
| app-223866 | C-1 | baseline | 3 | 0 | 6 of 6 | 15 of 15 |
| app-998733 | C-2 | system | 1 | 0 | 1 of 1 | 16 of 16 |
| app-afdb7b | C-2 | system | 2 | 0 | 1 of 1 | 16 of 16 |
| app-6bcd6d | C-2 | system | 3 | 0 | 1 of 1 | 16 of 16 |
| app-9092e2 | C-2 | baseline | 1 | 0 | 1 of 1 | 16 of 16 |
| app-53fe09 | C-2 | baseline | 2 | 0 | 1 of 1 | 16 of 16 |
| app-b8fcd8 | C-2 | baseline | 3 | 0 | 1 of 1 | 16 of 16 |

## What happened during the run

- **No trial was redone.** All 12 finished on the first try, in the random order in `proof/trials/order.txt`.
- **One trial was scored twice.** `app-afdb7b` said TOO SLOW. The second run gave the same outcomes and the same two timeouts, so those two went to the reviewer.
- **The review was restarted once,** during its first screen and before any sheet was finished. The reviewer had opened the whole sheet before scoring the look. After that it got the second half of each sheet only once the look scores were in, and no look score changed later.
- **Guesses were counted last.** The agents' closing messages can name the design system, so the reviewer got them only after everything else on all 12 sheets was locked.
- **`pnpm proof:create` did not run** as written, because `create` is one of pnpm's own commands. The trials were made with the same script through `pnpm run create`, and the shortcut is now fixed. The briefs, checks and scorer were not changed.

## Limitations

- **Small sample.** 3 runs for each arm and brief. A difference of one point in a median can be chance.
- **One model.** Nothing here says how another model, or a weaker one, would do with or without the system.
- **The reviewer is an AI, and the same model as the trials.** It may share their blind spots or favour their style. Its scores are not a person's judgement.
- **The blinding did not fully hold.** On single sheets the reviewer said it could not tell with confidence how a screen was made. Asked at the end, it sorted all 12 correctly into two groups, by their shared components (`proof/results/overall.md`). It did not know which group was the design system.
- **The checks hit their ceiling.** Both arms passed everything, so these two briefs cannot show a difference in accessibility, safety or coverage. The briefs state the safety rules outright, which helps the baseline as much as the system.
- **Not measured:** whether screens built separately look and behave alike, how easy they are to change later, or use with a real screen reader.
