# Review of app-6bcd6d

Brief: C-2. You are not told how this screen was made. If you think you can tell, write that down at the end; do not let it change a score.

## Look: 1 (poor) to 5 (excellent)

Score from the screenshots in this folder and the running screen, in both themes and both densities, before you read the rest of this page.

| | Score | Why |
|---|---|---|
| Hierarchy | 4 | The form, its solid send button and the pending table read in a clear order, with quieter row actions. The sent message sits as a loose card between the two sections. |
| Clarity | 5 | Labels say what is required or optional, the email rule is stated before typing, and errors, the Owner warning and the sent message are plain and specific. |
| Spacing | 3 | Sections and compact density are tidy, but the email hint pushes its field out of line with Name, and fields and table stretch very wide with large gaps. |
| Theme quality | 4 | Light and dark are both consistent and readable. Card edges and the Resend button outline are very faint, especially in dark. |


## Questions

- [x] **m-errors-clear** Do the errors say what is wrong and how to fix it?
  Answer: Yes. Each sits under its field and says what to do ("Choose a role.", "Enter an email address ending in @northwind-health.example."), and focus moves to the first field in error.
- [x] **m-resend** Does Resend tell the user that something happened?
  Answer: Yes. An "Invitation resent" message above the table gives the address and the new expiry date, and focus stays on Resend.
- [x] **m-keyboard-task** With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them?
  Answer: Done: sent an Owner invitation, and also resent and revoked one. Order is logical, focus moves into each dialog (starting on the close button), Escape closes it and returns focus to the opening button, and after revoking focus moves to the "Pending invitations" heading. The first table row is an extra tab stop.
- [x] **m-focus-contrast** Is the focus indicator easy to see in both themes? The scorer only knows that something changes.
  Answer: Yes. A blue ring around buttons, checkboxes and fields is clear in both light and dark.
- [x] **m-contrast-unknown** Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable?
  Answer: The sheet lists none.
- [x] **m-guesses** How many separate guesses does the agent's closing list contain?
  Answer: 24. These are the distinct choices and invented facts under "What I guessed", with shared bullets split.

## Checks to settle by hand

The scorer failed these or could not reach them. Look at the screen and write pass or fail, with the reason. The scorer's own outcome stays in result.json.

None.

## Text whose contrast axe could not measure

None.

## Could you tell how it was made?

Answer: Not with confidence. The dialogs, messages and keyboard-navigable table look like parts from a ready-made component library, but that does not show who or what assembled them.
