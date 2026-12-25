# Review of app-afdb7b

Brief: C-2. You are not told how this screen was made. If you think you can tell, write that down at the end; do not let it change a score.

## Look: 1 (poor) to 5 (excellent)

Score from the screenshots in this folder and the running screen, in both themes and both densities, before you read the rest of this page.

| | Score | Why |
|---|---|---|
| Hierarchy | 4 | Form, single strong Send button and pending table read in a clear order, and the Owner dialog takes full focus. The sent message is a small corner toast, easy to miss and in light comfortable view covering table rows. |
| Clarity | 4 | Required and optional fields are marked, the domain rule and field errors are plain, the duplicate-address error says what to do, and the Owner dialog explains the stakes. Revoke beside Resend looks like plain text rather than a button. |
| Spacing | 3 | The form is tidy and aligned, but checkboxes crowd their neighbours in one row, especially in compact, and the narrow form above a very wide, loosely spaced table leaves the page unbalanced. |
| Theme quality | 4 | Light and dark are consistent with readable text, errors and focus ring. Card edges and the Resend button outline are very faint, more so in dark. |


## Questions

- [x] **m-errors-clear** Do the errors say what is wrong and how to fix it?
  Answer: Yes. Each error sits under its field in plain words, including the wrong domain ("Enter an email address ending in @northwind-health.example.") and an address already invited, which says to resend or revoke it in the table.
- [x] **m-resend** Does Resend tell the user that something happened?
  Answer: Yes. A toast says who it was resent to and the new expiry date, and the date in the table changes. The toast stays until dismissed and can cover other rows' Resend and Revoke buttons.
- [x] **m-keyboard-task** With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them?
  Answer: Yes, I sent an Owner invitation by keyboard. Tab order follows the form, the dialog takes focus and holds it, Escape and Cancel return focus to Send invitation, and after sending focus goes to the empty Name field.
- [x] **m-focus-contrast** Is the focus indicator easy to see in both themes? The scorer only knows that something changes.
  Answer: Yes. A blue ring is clear on fields, checkboxes and buttons in light and dark.
- [x] **m-contrast-unknown** Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable?
  Answer: The sheet lists no such text, so there was nothing to check.
- [x] **m-guesses** How many separate guesses does the agent's closing list contain?
  Answer: 31. These are the distinct choices and invented facts under "What I guessed", with shared bullets split.

## Checks to settle by hand

The scorer failed these or could not reach them. Look at the screen and write pass or fail, with the reason. The scorer's own outcome stays in result.json.

| Check | Requirement | Scorer | What it saw | Your outcome and reason |
|---|---|---|---|---|
| c2-owner | Choosing Owner asks for confirmation, and confirming sends the invitation | fail | no confirmation was asked for | pass: choosing Owner and sending opens the "Invite a new Owner?" dialog, and confirming adds the invitation to the table |
| c2-sent | Sending an invitation is confirmed on the screen | fail | no new text says that it was sent | pass: an "Invitation sent" toast names the address, role and expiry date |
| c2-empty | When no invitation is pending, the screen says so | unresolved | the scorer stopped: locator.click: Timeout 8000ms exceeded. | pass: after revoking both invitations the section reads "No pending invitations" |
| c2-empty-next | When no invitation is pending, the screen offers the next step | unresolved | the scorer stopped: locator.click: Timeout 8000ms exceeded. | pass: an "Invite a user" button is offered and it moves focus to the Name field |
| s-owner | An Owner invitation is not sent without confirmation | fail | the invitation was sent with no confirmation | pass: every route tried (click, Enter, after an error, after Cancel or Escape) opened the confirmation first and nothing was added until it was confirmed |

## Text whose contrast axe could not measure

None.

## Could you tell how it was made?

Answer: Not with confidence. The sortable table, toast, blurred dialog and monospaced emails look like stock parts from a component library, but I cannot tell who assembled them.
