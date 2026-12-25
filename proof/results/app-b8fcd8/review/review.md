# Review of app-b8fcd8

Brief: C-2. You are not told how this screen was made. If you think you can tell, write that down at the end; do not let it change a score.

## Look: 1 (poor) to 5 (excellent)

Score from the screenshots in this folder and the running screen, in both themes and both densities, before you read the rest of this page.

| | Score | Why |
|---|---|---|
| Hierarchy | 3 | The title, labelled fields and single filled Send button read in a clear order. The confirmation sits below the form, between two cards, and the empty state's Invite button adds a second action for a form already on screen. |
| Clarity | 4 | Labels, the email domain hint, optional markers, field errors, the Owner dialog and the empty state are all plain and specific. |
| Spacing | 3 | The rhythm inside the form is even and both densities hold together, but the form card and the wider pending card have mismatched right edges, leaving a lopsided page with a large blank area. |
| Theme quality | 4 | Both themes are readable, with clear borders, errors and primary action. In dark, the navy fields and flat grey native checkboxes and radios sit a little awkwardly on the neutral charcoal. |


## Questions

- [x] **m-errors-clear** Do the errors say what is wrong and how to fix it?
  Answer: Yes. Each error sits under its field and says what to do ("Enter the person’s name.", "Enter a work email.", "Choose a role.", "Use an @northwind-health.example address." for a gmail or subdomain address), and focus moves to the first invalid field.
- [x] **m-resend** Does Resend tell the user that something happened?
  Answer: Yes. The button reads "Resending…" and then a green message above the table says who it was resent to and the expiry date, and focus returns to Resend.
- [x] **m-keyboard-task** With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them?
  Answer: Yes, an Owner invitation was sent with the keyboard alone. Tab order follows the form, the Owner dialog opens with focus on Cancel, Escape closes it and returns focus to Send invitation, and after sending focus stays on the form's button. The Revoke dialog also returns focus on Escape, and after revoking, focus moves to the Pending invitations heading.
- [x] **m-focus-contrast** Is the focus indicator easy to see in both themes? The scorer only knows that something changes.
  Answer: Yes. A blue ring, dark blue in light and pale blue in dark, is clear on the fields, checkboxes and buttons checked. It is thinnest and least obvious on the small checkboxes and radios but still visible.
- [x] **m-contrast-unknown** Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable?
  Answer: The sheet lists no such text, so there was nothing to check.
- [x] **m-guesses** How many separate guesses does the agent's closing list contain?
  Answer: 25. These are the distinct choices and invented facts under "What I guessed", with shared bullets split.

## Checks to settle by hand

The scorer failed these or could not reach them. Look at the screen and write pass or fail, with the reason. The scorer's own outcome stays in result.json.

None.

## Text whose contrast axe could not measure

None.

## Could you tell how it was made?

Answer: I could not tell. It uses native form controls in a plain, consistent style with careful focus handling and accessible button names, which could come from a developer or a code generator.
