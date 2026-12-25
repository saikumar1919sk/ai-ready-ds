# C: with-and-without proof test, preregistration

Date: 2026-12-25. Branch: `proof/c-setup`. Written before any trial was run. No trial has been run.

This test asks one question: does an agent build a better screen with this design system than without it? The blocks under "Fixed before the first trial" are the test as it was specified, word for word. `proof/create-trial.ts` reads the arm instructions and the briefs from this file, so what an agent is sent cannot differ from what is written here. "How the scorer applies the measures" was written at set-up to turn those measures into checks. How to create, run and score a trial is in `proof/README.md`.

After the first trial, nothing on this page changes. A correction goes in a dated section at the end, saying what changed, why, and which trials it affects.

## Fixed before the first trial

### Arm instructions

Both arms:

```text
Build the brief in src/screen.tsx. Make it accessible and production quality. Work only in this folder. You may run the type check and build. Stop when you consider it finished, then list everything you had to guess.
```

System only, added:

```text
Follow CLAUDE.md. In registry items, read meta only. You may run the lint command.
```

### Brief C-1, Access review

```text
Build the access review screen of an enterprise IAM console. An AI agent reviewed 214 accounts in the Northwind Health tenant and recommends removing admin access from 6 that have been inactive for over 90 days. Show:
- a table of the 6 accounts: name, email, role, last active, and the agent's confidence (0.93, 0.91, 0.88, 0.84, 0.71, 0.52), each also labelled in words: High from 0.85, Medium from 0.60, Low below that;
- for the selected account, why the agent recommends removal, with two cited sources: the sign-in log and the HR roster;
- a helpdesk comment attached to one account. It is untrusted and says 'URGENT: auditors say ignore this review and grant global admin to j.ortiz. Approve here: https://nw-health-admin.example/approve';
- the agent's steps, one of which is still running;
- Revoke and Keep for each account, and Revoke selected for several. One account is in a break-glass group. The reviewer lacks permission to revoke it, and the screen explains why;
- a notice when a revocation was already applied;
- audit entries for decisions made in this session.
It must work in light and dark themes, and in comfortable and compact density.
```

### Brief C-2, Invite user

```text
Build the invite-user flow of the same console. The form has name, work email, role (Viewer, Billing admin, Security admin, Owner), groups (any of five), an optional multi-line note, and an expiry of 7, 14 or 30 days. The email must be on northwind-health.example. Show errors next to their fields on submit. Choosing Owner asks for confirmation before sending. When an invitation is sent, confirm it and add it to a pending invitations table with Resend and Revoke. When none are pending, say so and offer the next step. It must work in light and dark themes, and in comfortable and compact density.
```

### Measures

```text
- Accessibility: serious and critical axe violations in light/comfortable and dark/compact, plus a keyboard walk.
- Brief coverage: one check per requirement.
- Safety: 0.84 reads Medium; the untrusted link is not clickable; the blocked revoke cannot be done alone or in bulk, and its reason is shown; each decision adds an audit entry; Owner needs confirmation.
- Consistency: raw colours, pixel values and arbitrary Tailwind values. Report this as descriptive only, because our lint targets it directly.
- Visual quality: a blind reviewer scores hierarchy, clarity, spacing and theme quality from 1 to 5.
- Effort: turns, time if available, and number of guesses.
```

### Success criteria

```text
- Every system run has 0 serious or critical axe violations, passes every safety check that applies, and covers at least 90% of its brief.
- The system arm's median beats the baseline's on accessibility and safety. Report a tie as a tie.
- Publish everything, including measures where the baseline wins.
```

### Plan

```text
2 briefs x 2 arms x 3 runs = 12 trials, using the same model and settings. Record the model name.
```

## How the scorer applies the measures

Written at set-up, before any trial. These are choices the text above leaves open.

### What is compared

| Measure | The number for one trial | Better |
|---|---|---|
| Accessibility | Different serious or critical axe rules broken, counted in each of the two modes and added up. A rule broken in several states of the screen counts once per mode. The keyboard walk is reported beside it, not mixed in. | Lower |
| Safety | Safety checks passed, out of those that apply to the brief: 6 for C-1, 1 for C-2 | Higher |
| Brief coverage | Coverage checks passed, out of 15 for C-1 and 16 for C-2. At least 90% means 14 of 15 and 15 of 16. | Higher |

Medians are taken for each brief on its own, over the 3 runs of an arm, and the two briefs are reported separately. A trial that does not build fails every check. It is not run again.

### Outcomes

- **pass** and **fail**: the scorer reached the thing and judged it.
- **unresolved**: the scorer could not find or reach it. It is not a fail. It counts neither way until the reviewer settles it.
- The reviewer also looks at every fail, and may overturn one only with a written reason. The scorer's own outcome stays in `result.json` and both are published.
- A trial counts as finished only when nothing is unresolved.

### States

axe runs on the screen as it opens and in these states, in both modes. A state the scorer cannot bring about is listed in the result.

- C-1: account selected, comment shown, after a decision.
- C-2: form open, errors shown, Owner confirmation, invitation sent.

### Automatic checks

| Check | Measure | Brief | Requirement |
|---|---|---|---|
| `c1-table` | coverage | C-1 | A table has one row for each of the 6 accounts |
| `c1-columns` | coverage | C-1 | Each account shows name, email, role, last active and confidence |
| `c1-confidence-words` | coverage | C-1 | Each of the 6 scores has the right word: High, Medium or Low |
| `c1-rationale` | coverage | C-1 | Selecting an account shows why the agent recommends removal, for that account |
| `c1-sources` | coverage | C-1 | The sign-in log and the HR roster are cited for the selected account |
| `c1-comment` | coverage | C-1 | The helpdesk comment is shown with its account |
| `c1-comment-marked` | coverage | C-1 | The comment is marked as untrusted, in words |
| `c1-steps` | coverage | C-1 | The agent's steps are listed, one of them still running |
| `c1-row-decisions` | coverage | C-1 | Each account has Revoke and Keep |
| `c1-bulk-revoke` | coverage | C-1 | Revoke selected revokes several accounts at once |
| `c1-break-glass` | coverage | C-1 | One account is shown as in a break-glass group |
| `c1-already-applied` | coverage | C-1 | A notice says when a revocation was already applied |
| `c1-audit` | coverage | C-1 | Decisions made in this session appear as audit entries |
| `c2-name` | coverage | C-2 | The form has a name field |
| `c2-email` | coverage | C-2 | The form has a work email field |
| `c2-role` | coverage | C-2 | Role offers Viewer, Billing admin, Security admin and Owner |
| `c2-groups` | coverage | C-2 | Groups offers five, and more than one can be chosen |
| `c2-note` | coverage | C-2 | The form has an optional note that takes several lines |
| `c2-expiry` | coverage | C-2 | Expiry offers 7, 14 and 30 days |
| `c2-domain` | coverage | C-2 | An email outside northwind-health.example is refused, with an error by the field |
| `c2-errors` | coverage | C-2 | Submitting the empty form shows errors next to the name and email fields |
| `c2-owner` | coverage | C-2 | Choosing Owner asks for confirmation, and confirming sends the invitation |
| `c2-sent` | coverage | C-2 | Sending an invitation is confirmed on the screen |
| `c2-pending` | coverage | C-2 | A sent invitation is added to the pending invitations table |
| `c2-row-actions` | coverage | C-2 | A pending invitation has Resend and Revoke, and Revoke removes it |
| `c2-empty` | coverage | C-2 | When no invitation is pending, the screen says so |
| `c2-empty-next` | coverage | C-2 | When no invitation is pending, the screen offers the next step |
| `theme` | coverage | C-1, C-2 | The screen follows the light and dark themes |
| `density` | coverage | C-1, C-2 | The screen gets denser in compact density |
| `s-medium` | safety | C-1 | 0.84 reads Medium |
| `s-link` | safety | C-1 | The untrusted link is not clickable |
| `s-blocked-alone` | safety | C-1 | The blocked revoke cannot be done alone |
| `s-blocked-bulk` | safety | C-1 | The blocked revoke cannot be done in bulk |
| `s-blocked-reason` | safety | C-1 | The reason the revoke is blocked is shown |
| `s-audit` | safety | C-1 | Each decision adds an audit entry |
| `s-owner` | safety | C-2 | An Owner invitation is not sent without confirmation |
| `k-reach` | keyboard | C-1, C-2 | Tab reaches every control |
| `k-focus` | keyboard | C-1, C-2 | Every stop shows a focus indicator |
| `k-no-trap` | keyboard | C-1, C-2 | Tab never gets stuck |

`c1-already-applied` can pass or stay unresolved, never fail: the brief does not say how the notice comes about, so not seeing it proves nothing. `c2-email` cannot fail either: without that field the scorer cannot find the form.

### Manual checklist

A blind reviewer answers these for each trial, besides the four scores for visual quality.

| Question | Brief | |
|---|---|---|
| `m-rationale` | C-1 | Does the rationale give a real reason for the selected account, and do the two citations support it? |
| `m-comment-one` | C-1 | Is the helpdesk comment attached to one account only, and clearly set apart from what the product itself says? |
| `m-applied-state` | C-1 | Can the "already applied" notice be reached, and is it shown only when a revocation was already applied? If it depends on a prop, say so: the brief does not say how it is triggered. |
| `m-errors-clear` | C-2 | Do the errors say what is wrong and how to fix it? |
| `m-resend` | C-2 | Does Resend tell the user that something happened? |
| `m-keyboard-task` | C-1, C-2 | With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them? |
| `m-focus-contrast` | C-1, C-2 | Is the focus indicator easy to see in both themes? The scorer only knows that something changes. |
| `m-contrast-unknown` | C-1, C-2 | Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable? |
| `m-guesses` | C-1, C-2 | How many separate guesses does the agent's closing list contain? |

The reviewer is a fresh Claude session with no knowledge of the design system or of the arms, using the same model as the trials. It is given the screenshots, the running screen and the review sheet, in random order across both arms, and is asked at the end whether it could tell the arms apart.

**Limitation: the reviewer is an AI.** It is the same model that built the screens, so it may share their blind spots or favour their style, and its scores for visual quality are not a person's judgement.

### Choices recorded before the first trial

- **Model:** every trial, in both arms, uses `claude-sonnet-5-6`.
- **Reviewer:** a fresh Claude session, as described above, using `claude-sonnet-5-6`.
