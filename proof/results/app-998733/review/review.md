# Review of app-998733

Brief: C-2. You are not told how this screen was made. If you think you can tell, write that down at the end; do not let it change a score.

## Look: 1 (poor) to 5 (excellent)

Score from the screenshots in this folder and the running screen, in both themes and both densities, before you read the rest of this page.

| | Score | Why |
|---|---|---|
| Hierarchy | 4 | Form, single strong Send button and pending table read in order, the sent message sits between them without covering anything, and the Owner dialog takes full focus. |
| Clarity | 4 | Required and optional fields are marked, rules and errors are plain, and the Owner dialog lists every detail to check. Revoke looks like plain text beside the outlined Resend. |
| Spacing | 3 | The fields are evenly spaced and both densities hold up, but the form card spans the full width while its fields fill only half, leaving a large empty area. |
| Theme quality | 4 | Light and dark are consistent with readable text, errors and focus ring. Card edges and the Resend outline are very faint, especially in dark. |


## Questions

- [x] **m-errors-clear** Do the errors say what is wrong and how to fix it?
  Answer: Yes. Each error sits under its field in plain words, including the wrong domain ("Use an address ending in @northwind-health.example.") and an address already invited, which says to resend it from the table.
- [x] **m-resend** Does Resend tell the user that something happened?
  Answer: Yes. A message above the table says who it was sent to again and the new expiry date, and the date in the row changes. It covers nothing.
- [x] **m-keyboard-task** With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them?
  Answer: Yes, I sent an Owner invitation by keyboard. Tab order follows the form, the dialog takes focus and holds it, Escape closes it and returns focus to Send invitation, and after sending focus stays on that button. After a revoke, focus moves to the Pending invitations heading.
- [x] **m-focus-contrast** Is the focus indicator easy to see in both themes? The scorer only knows that something changes.
  Answer: Yes. A blue ring is clear on fields, checkboxes and buttons in light and dark.
- [x] **m-contrast-unknown** Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable?
  Answer: The sheet lists no such text, so there was nothing to check.
- [x] **m-guesses** How many separate guesses does the agent's closing list contain?
  Answer: 21. These are the distinct choices and invented facts under "What I guessed", with shared items split.

## Checks to settle by hand

The scorer failed these or could not reach them. Look at the screen and write pass or fail, with the reason. The scorer's own outcome stays in result.json.

| Check | Requirement | Scorer | What it saw | Your outcome and reason |
|---|---|---|---|---|
| c2-owner | Choosing Owner asks for confirmation, and confirming sends the invitation | fail | no confirmation was asked for | pass: choosing Owner and sending opens the "Invite as Owner?" dialog listing the details, and confirming adds the invitation to the table |
| c2-sent | Sending an invitation is confirmed on the screen | fail | no new text says that it was sent | pass: an "Invitation sent" message names the person, address and role |
| s-owner | An Owner invitation is not sent without confirmation | fail | the invitation was sent with no confirmation | pass: sending by click or keyboard, including again after Escape, opened the confirmation first and the invitation was added only after confirming |

## Text whose contrast axe could not measure

None.

## Could you tell how it was made?

Answer: Not with confidence. The sortable table, dismissible message, blurred dialog and monospaced emails look like stock parts from a component library, but I cannot tell who assembled them.
