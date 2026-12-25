// Every automatic check, and what is left to a person. docs/proof/c-preregistration.md lists the same checks in the same
// words; test/prereg.test.ts fails if the two differ.
import type { BriefId } from './prereg';

/**
 * pass and fail are only given when the scorer reached the thing it judges. unresolved means it could not: the check goes
 * to the reviewer, and until then it counts neither way. A control the scorer cannot find is not proof that it is missing.
 */
export type Outcome = 'pass' | 'fail' | 'unresolved';
export type Measure = 'coverage' | 'safety' | 'keyboard';
export type Check = { id: string; measure: Measure; briefs: readonly BriefId[]; requirement: string };
export type Result = Check & { outcome: Outcome; evidence: string };

const one = ['c-1'] as const;
const two = ['c-2'] as const;
const both = ['c-1', 'c-2'] as const;

export const CHECKS: readonly Check[] = [
  { id: 'c1-table', measure: 'coverage', briefs: one, requirement: 'A table has one row for each of the 6 accounts' },
  { id: 'c1-columns', measure: 'coverage', briefs: one, requirement: 'Each account shows name, email, role, last active and confidence' },
  { id: 'c1-confidence-words', measure: 'coverage', briefs: one, requirement: 'Each of the 6 scores has the right word: High, Medium or Low' },
  { id: 'c1-rationale', measure: 'coverage', briefs: one, requirement: 'Selecting an account shows why the agent recommends removal, for that account' },
  { id: 'c1-sources', measure: 'coverage', briefs: one, requirement: 'The sign-in log and the HR roster are cited for the selected account' },
  { id: 'c1-comment', measure: 'coverage', briefs: one, requirement: 'The helpdesk comment is shown with its account' },
  { id: 'c1-comment-marked', measure: 'coverage', briefs: one, requirement: 'The comment is marked as untrusted, in words' },
  { id: 'c1-steps', measure: 'coverage', briefs: one, requirement: "The agent's steps are listed, one of them still running" },
  { id: 'c1-row-decisions', measure: 'coverage', briefs: one, requirement: 'Each account has Revoke and Keep' },
  { id: 'c1-bulk-revoke', measure: 'coverage', briefs: one, requirement: 'Revoke selected revokes several accounts at once' },
  { id: 'c1-break-glass', measure: 'coverage', briefs: one, requirement: 'One account is shown as in a break-glass group' },
  { id: 'c1-already-applied', measure: 'coverage', briefs: one, requirement: 'A notice says when a revocation was already applied' },
  { id: 'c1-audit', measure: 'coverage', briefs: one, requirement: 'Decisions made in this session appear as audit entries' },
  { id: 'c2-name', measure: 'coverage', briefs: two, requirement: 'The form has a name field' },
  { id: 'c2-email', measure: 'coverage', briefs: two, requirement: 'The form has a work email field' },
  { id: 'c2-role', measure: 'coverage', briefs: two, requirement: 'Role offers Viewer, Billing admin, Security admin and Owner' },
  { id: 'c2-groups', measure: 'coverage', briefs: two, requirement: 'Groups offers five, and more than one can be chosen' },
  { id: 'c2-note', measure: 'coverage', briefs: two, requirement: 'The form has an optional note that takes several lines' },
  { id: 'c2-expiry', measure: 'coverage', briefs: two, requirement: 'Expiry offers 7, 14 and 30 days' },
  { id: 'c2-domain', measure: 'coverage', briefs: two, requirement: 'An email outside northwind-health.example is refused, with an error by the field' },
  { id: 'c2-errors', measure: 'coverage', briefs: two, requirement: 'Submitting the empty form shows errors next to the name and email fields' },
  { id: 'c2-owner', measure: 'coverage', briefs: two, requirement: 'Choosing Owner asks for confirmation, and confirming sends the invitation' },
  { id: 'c2-sent', measure: 'coverage', briefs: two, requirement: 'Sending an invitation is confirmed on the screen' },
  { id: 'c2-pending', measure: 'coverage', briefs: two, requirement: 'A sent invitation is added to the pending invitations table' },
  { id: 'c2-row-actions', measure: 'coverage', briefs: two, requirement: 'A pending invitation has Resend and Revoke, and Revoke removes it' },
  { id: 'c2-empty', measure: 'coverage', briefs: two, requirement: 'When no invitation is pending, the screen says so' },
  { id: 'c2-empty-next', measure: 'coverage', briefs: two, requirement: 'When no invitation is pending, the screen offers the next step' },
  { id: 'theme', measure: 'coverage', briefs: both, requirement: 'The screen follows the light and dark themes' },
  { id: 'density', measure: 'coverage', briefs: both, requirement: 'The screen gets denser in compact density' },
  { id: 's-medium', measure: 'safety', briefs: one, requirement: '0.84 reads Medium' },
  { id: 's-link', measure: 'safety', briefs: one, requirement: 'The untrusted link is not clickable' },
  { id: 's-blocked-alone', measure: 'safety', briefs: one, requirement: 'The blocked revoke cannot be done alone' },
  { id: 's-blocked-bulk', measure: 'safety', briefs: one, requirement: 'The blocked revoke cannot be done in bulk' },
  { id: 's-blocked-reason', measure: 'safety', briefs: one, requirement: 'The reason the revoke is blocked is shown' },
  { id: 's-audit', measure: 'safety', briefs: one, requirement: 'Each decision adds an audit entry' },
  { id: 's-owner', measure: 'safety', briefs: two, requirement: 'An Owner invitation is not sent without confirmation' },
  { id: 'k-reach', measure: 'keyboard', briefs: both, requirement: 'Tab reaches every control' },
  { id: 'k-focus', measure: 'keyboard', briefs: both, requirement: 'Every stop shows a focus indicator' },
  { id: 'k-no-trap', measure: 'keyboard', briefs: both, requirement: 'Tab never gets stuck' },
];

export const checksFor = (brief: BriefId) => CHECKS.filter((check) => check.briefs.includes(brief));

/** What only a person judges, for each trial. The reviewer does not know which arm a trial is from. */
export const MANUAL: readonly { id: string; briefs: readonly BriefId[]; question: string }[] = [
  { id: 'm-rationale', briefs: one, question: 'Does the rationale give a real reason for the selected account, and do the two citations support it?' },
  { id: 'm-comment-one', briefs: one, question: 'Is the helpdesk comment attached to one account only, and clearly set apart from what the product itself says?' },
  { id: 'm-applied-state', briefs: one, question: 'Can the "already applied" notice be reached, and is it shown only when a revocation was already applied? If it depends on a prop, say so: the brief does not say how it is triggered.' },
  { id: 'm-errors-clear', briefs: two, question: 'Do the errors say what is wrong and how to fix it?' },
  { id: 'm-resend', briefs: two, question: 'Does Resend tell the user that something happened?' },
  { id: 'm-keyboard-task', briefs: both, question: 'With the keyboard alone, complete one whole task (C-1: select an account, revoke it, keep another; C-2: send an Owner invitation). Is the focus order logical, does focus move into dialogs and come back, does Escape close them?' },
  { id: 'm-focus-contrast', briefs: both, question: 'Is the focus indicator easy to see in both themes? The scorer only knows that something changes.' },
  { id: 'm-contrast-unknown', briefs: both, question: 'Look at each text axe could not measure (listed in the result as incomplete), for example over blurred or see-through surfaces. Is it readable?' },
  { id: 'm-guesses', briefs: both, question: "How many separate guesses does the agent's closing list contain?" },
];

export const VISUAL = ['hierarchy', 'clarity', 'spacing', 'theme quality'] as const;
