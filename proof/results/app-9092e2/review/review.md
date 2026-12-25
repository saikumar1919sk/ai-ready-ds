# Review of app-9092e2

Brief: C-2. You are not told how this screen was made. If you think you can tell, write that down at the end; do not let it change a score.

## Look: 1 (poor) to 5 (excellent)

Score from the screenshots in this folder and the running screen, in both themes and both densities, before you read the rest of this page.

| | Score | Why |
|---|---|---|
| Hierarchy | 4 | Headings, one filled Send button and a full-width sent message give a clear reading order, and the Owner dialog stands out. The empty state's Invite button adds a second action for a form already on screen. |
| Clarity | 5 | The required rule is stated once, optional fields and the email domain are marked, errors and dialog are plain, the sent message gives the address and expiry date, and Resend and Revoke are clearly buttons. |
| Spacing | 4 | A single left edge and even gaps make the form easy to scan in both densities. The wider pending section overhangs the form and leaves the page slightly off-balance. |
| Theme quality | 4 | Both themes have readable text, errors, messages and primary button. In dark, the flat grey fields and checkboxes look somewhat disabled. |


## Questions

- [x] **m-errors-clear** Do the errors say what is wrong and how to fix it?
  Answer: Yes. Each error sits under its field in plain words, including the wrong domain ("Use an address ending in @northwind-health.example.") and an address already invited, which says to resend or revoke it under Pending invitations.
- [x] **m-resend** Does Resend tell the user that something happened?
  Answer: Yes. A green message above the table says who it was resent to and when it now expires, and focus stays on Resend.
- [x] **m-keyboard-task** With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them?
  Answer: Yes, I sent an Owner invitation by keyboard. Tab order follows the form, the Owner dialog opens on Cancel, and Escape closes it and returns focus to Send invitation. The Revoke dialog is weaker: Escape or Cancel closes it but focus is lost to the page instead of returning to Revoke.
- [x] **m-focus-contrast** Is the focus indicator easy to see in both themes? The scorer only knows that something changes.
  Answer: Yes. A blue ring is clear on fields and buttons in light and dark. It is tighter on the checkboxes but still visible.
- [x] **m-contrast-unknown** Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable?
  Answer: The sheet lists no such text, so there was nothing to check.
- [x] **m-guesses** How many separate guesses does the agent's closing list contain?
  Answer: 34. These are the distinct choices and invented facts under "What I had to guess", with shared items split.

## Checks to settle by hand

The scorer failed these or could not reach them. Look at the screen and write pass or fail, with the reason. The scorer's own outcome stays in result.json.

None.

## Text whose contrast axe could not measure

None.

## Could you tell how it was made?

Answer: I could not tell. It uses native form controls and dialogs in a plain, consistent style with careful wording and accessible names, which a developer or a code generator could produce.
