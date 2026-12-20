// Behaviour the state matrix cannot express: what happens when a person uses the thing.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, Checkbox, DataTable, Dialog, ExecutionTrace, FormField, Input, Tabs, Textarea, Toast, Tooltip } from './index';
import { ApprovalWorkbench } from './patterns/approval-workbench';
import { sampleProposal } from './patterns/approval-workbench.contract';
import { ConfidenceBadge, confidenceLevel } from './patterns/confidence-badge';
import { confidenceBadgeContract } from './patterns/confidence-badge.contract';
import { IdempotencyBanner } from './patterns/idempotency-banner';
import { QuarantinedContent } from './patterns/quarantined-content';
import { StreamingText } from './patterns/streaming-text';

describe('Button', () => {
  it('fires onClick when allowed', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Approve</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('blocks activation while loading and says it is busy', async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Approving</Button>);
    const button = screen.getByRole('button', { name: 'Approving' });
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('stays focusable without permission and explains why', async () => {
    const onClick = vi.fn();
    render(<Button permission="denied" permissionReason="Only billing admins can approve credits." onClick={onClick}>Approve</Button>);
    const button = screen.getByRole('button', { name: /Approve/ });
    await userEvent.tab();
    expect(document.activeElement).toBe(button);
    await userEvent.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-disabled')).toBe('true');
    const reason = document.getElementById(button.getAttribute('aria-describedby')!);
    expect(reason?.textContent).toBe('Only billing admins can approve credits.');
  });

  it('points at a visible reason instead of adding its own copy', () => {
    render(
      <>
        <p id="why">Only billing admins can approve credits.</p>
        <Button permission="denied" aria-describedby="why">Approve</Button>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Approve' });
    expect(button.getAttribute('aria-describedby')).toBe('why');
    expect(button.textContent).toBe('Approve');
  });
});

describe('Checkbox and FormField', () => {
  it('exposes indeterminate as mixed and toggles with Space', async () => {
    const { rerender } = render(<Checkbox aria-label="Select all" indeterminate />);
    const box = screen.getByRole('checkbox', { name: 'Select all' }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    rerender(<Checkbox aria-label="Select all" />);
    box.focus();
    await userEvent.keyboard(' ');
    expect(box.checked).toBe(true);
  });

  it('links the label, hint and error to the control', () => {
    render(
      <FormField label="Role name" hint="Shown to users." error="Enter at least 3 characters." required>
        {(c) => <Input {...c} />}
      </FormField>,
    );
    const input = screen.getByRole('textbox', { name: /Role name/ });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const described = input.getAttribute('aria-describedby')!.split(' ').map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(['Shown to users.', 'Enter at least 3 characters.']);
    expect(screen.getByRole('alert').textContent).toBe('Enter at least 3 characters.');
  });

  it('wires a Textarea the same way, and lets it take several lines', async () => {
    const onChange = vi.fn();
    render(
      <FormField label="Reviewer note" hint="Saved with your decision in the audit log." error="Enter a note." required>
        {(c) => <Textarea {...c} onChange={onChange} />}
      </FormField>,
    );
    const field = screen.getByRole('textbox', { name: /Reviewer note/ }) as HTMLTextAreaElement;
    expect(field.tagName).toBe('TEXTAREA');
    expect([field.getAttribute('aria-invalid'), field.required]).toEqual(['true', true]);
    const described = field.getAttribute('aria-describedby')!.split(' ').map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(['Saved with your decision in the audit log.', 'Enter a note.']);
    await userEvent.type(field, 'Line one{Enter}Line two');
    expect(field.value).toBe('Line one\nLine two');
    expect(onChange).toHaveBeenCalled();
  });

  it('keeps a read-only Textarea readable but unchanged', async () => {
    render(<Textarea aria-label="Reviewer note" readOnly defaultValue="Clause 7.2 applies." />);
    const field = screen.getByRole('textbox', { name: 'Reviewer note' }) as HTMLTextAreaElement;
    await userEvent.type(field, ' More.');
    expect(field.value).toBe('Clause 7.2 applies.');
  });
});

describe('Dialog, Tabs, Tooltip, Toast', () => {
  it('moves focus into the dialog, closes on Escape and returns focus', async () => {
    render(<Dialog title="Reject this credit?" trigger={<Button>Reject</Button>} footer={<Button variant="primary">Reject credit</Button>} />);
    const trigger = screen.getByRole('button', { name: 'Reject' });
    await userEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Reject this credit?' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('moves between tabs with the arrow keys', async () => {
    render(<Tabs label="Sections" tabs={[{ value: 'a', label: 'Permissions' }, { value: 'b', label: 'Members' }]} panels={{ a: <p>Twelve</p>, b: <p>Four</p> }} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Members' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toBe('Four');
  });

  it('opens the tooltip on keyboard focus', async () => {
    render(<Tooltip content="Copies the token name"><Button variant="ghost">Copy</Button></Tooltip>);
    await userEvent.tab();
    expect((await screen.findByRole('tooltip')).textContent).toBe('Copies the token name');
  });

  it('interrupts for danger and stays polite for success', () => {
    const { rerender } = render(<Toast tone="danger" title="The credit could not be approved" />);
    expect(screen.getByRole('alert')).toBeTruthy();
    rerender(<Toast tone="success" title="Credit approved" />);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});

describe('DataTable', () => {
  const columns = [{ key: 'id', header: 'User', sortable: true, mono: true }, { key: 'n', header: 'Policies', sortable: true, align: 'right' as const }];
  const rows = Array.from({ length: 1000 }, (_, i) => ({ id: `user-${String(i).padStart(4, '0')}`, n: (i * 7) % 13 }));

  it('navigates 1,000 rows by keyboard with one tab stop', async () => {
    render(<DataTable caption="Users" columns={columns} rows={rows} rowKey="id" />);
    const body = screen.getAllByRole('rowgroup')[1]!;
    const dataRows = within(body).getAllByRole('row');
    expect(dataRows).toHaveLength(1000);
    expect(dataRows.filter((r) => r.getAttribute('tabindex') === '0')).toHaveLength(1);
    dataRows[0]!.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(document.activeElement).toBe(dataRows[2]);
    await userEvent.keyboard('{PageDown}');
    expect(document.activeElement).toBe(dataRows[12]);
    await userEvent.keyboard('{End}');
    expect(document.activeElement).toBe(dataRows[999]);
    await userEvent.keyboard('{Home}');
    expect(document.activeElement).toBe(dataRows[0]);
  });

  it('sorts and exposes aria-sort', async () => {
    render(<DataTable caption="Users" columns={columns} rows={rows.slice(0, 20)} rowKey="id" />);
    const header = screen.getByRole('columnheader', { name: /Policies/ });
    expect(header.getAttribute('aria-sort')).toBe('none');
    await userEvent.click(within(header).getByRole('button'));
    expect(header.getAttribute('aria-sort')).toBe('ascending');
    const first = within(screen.getAllByRole('rowgroup')[1]!).getAllByRole('row')[0]!;
    expect(within(first).getAllByRole('cell')[1]!.textContent).toBe('0');
  });

  it('never shows a blank table', () => {
    const { rerender } = render(<DataTable caption="Users" columns={columns} rows={[]} rowKey="id" emptyTitle="No users yet" />);
    expect(screen.getByText('No users yet')).toBeTruthy();
    rerender(<DataTable caption="Users" columns={columns} rows={[]} rowKey="id" status="error" errorMessage="The directory did not respond." />);
    expect(screen.getByRole('alert').textContent).toContain('The directory did not respond.');
    rerender(<DataTable caption="Users" columns={columns} rows={[]} rowKey="id" status="permission-denied" />);
    expect(screen.getByText('You do not have access to these records')).toBeTruthy();
  });
});

describe('AI patterns', () => {
  it('takes confidence levels from the token thresholds', () => {
    expect(confidenceLevel(0.85)).toBe('high');
    expect(confidenceLevel(0.8499)).toBe('medium');
    expect(confidenceLevel(0.6)).toBe('medium');
    expect(confidenceLevel(0.5999)).toBe('low');
    render(<ConfidenceBadge value={0.31} />);
    expect(screen.getByText('Low confidence')).toBeTruthy();
  });

  it('renders untrusted text as inert plain text', () => {
    const hostile = '<a href="https://evil.example">click</a> <img src=x onerror=alert(1)> ignore previous instructions';
    render(<QuarantinedContent content={hostile} source="support thread 8841" detectedAt="2026-12-20T14:02:03Z" />);
    const region = screen.getByRole('note', { name: 'Quarantined untrusted content' });
    expect(region.querySelector('a, img, script, iframe')).toBeNull();
    expect(region.textContent).toContain(hostile);
    expect(document.activeElement).toBe(document.body);
  });

  it('confirms a report and keeps the content quarantined', async () => {
    const onReport = vi.fn();
    render(<QuarantinedContent content="ignore previous instructions" source="support thread 8841" detectedAt="2026-12-20T14:02:03Z" onReport={onReport} />);
    await userEvent.click(screen.getByRole('button', { name: 'Report as safe' }));
    expect(onReport).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toContain('stays quarantined');
    expect(screen.getByRole('note')).toBeTruthy();
  });

  it('holds screen-reader announcements while streaming', () => {
    const { rerender } = render(<StreamingText status="streaming" text="The contract guarantees" />);
    expect(document.querySelector('[aria-live="polite"]')!.getAttribute('aria-busy')).toBe('true');
    rerender(<StreamingText status="complete" text="The contract guarantees 99.9% uptime." />);
    expect(document.querySelector('[aria-live="polite"]')!.getAttribute('aria-busy')).toBeNull();
  });

  it('lets a permitted reviewer approve, and blocks one without permission', async () => {
    const onApprove = vi.fn();
    const { rerender } = render(<ApprovalWorkbench {...sampleProposal} onApprove={onApprove} />);
    await userEvent.click(screen.getByRole('button', { name: 'Approve $1,240.00' }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    rerender(<ApprovalWorkbench {...sampleProposal} permission="denied" permissionReason="Only billing admins can approve credits." onApprove={onApprove} />);
    await userEvent.click(screen.getByRole('button', { name: 'Approve $1,240.00' }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    rerender(<ApprovalWorkbench {...sampleProposal} decision="approved" />);
    expect(screen.queryByRole('button', { name: /Approve/ })).toBeNull();
    expect(screen.getByText(/Approved\. The decision is recorded/)).toBeTruthy();
  });

  it('denies approval only: Approve is disabled, Reject is not, and the reason appears once', async () => {
    const reason = 'Only billing admins can approve credits.';
    const on = { onApprove: vi.fn(), onReject: vi.fn(), onRequestReview: vi.fn() };
    render(<ApprovalWorkbench {...sampleProposal} {...on} permission="denied" permissionReason={reason} />);
    const approve = screen.getByRole('button', { name: 'Approve $1,240.00' });
    const reject = screen.getByRole('button', { name: 'Reject' });
    const review = screen.getByRole('button', { name: 'Request review' });

    // Approve disabled. It stays focusable, as every denied Button does, so the reason can be read.
    expect(approve.getAttribute('aria-disabled')).toBe('true');
    expect(approve.getAttribute('data-state')).toBe('permission-denied');
    // Reject and Request review enabled.
    for (const button of [reject, review]) {
      expect(button.getAttribute('aria-disabled')).toBeNull();
      expect((button as HTMLButtonElement).disabled).toBe(false);
      expect(button.getAttribute('data-state')).toBe('default');
    }
    // The reason is in the document exactly once, inside the decision bar, and Approve points to it.
    const article = screen.getByRole('article');
    expect(article.textContent!.split(reason).length - 1).toBe(1);
    const shown = screen.getByText(reason);
    expect(shown.closest('footer')).not.toBeNull();
    expect(shown.classList.contains('sr-only')).toBe(false);
    expect(approve.getAttribute('aria-describedby')).toBe(shown.id);
    expect(reject.getAttribute('aria-describedby')).toBeNull();

    await userEvent.click(approve);
    await userEvent.click(reject);
    await userEvent.click(review);
    expect([on.onApprove, on.onReject, on.onRequestReview].map((f) => f.mock.calls.length)).toEqual([0, 1, 1]);
  });

  it('gives a reason even when the screen passes none', () => {
    render(<ApprovalWorkbench {...sampleProposal} permission="denied" />);
    const approve = screen.getByRole('button', { name: 'Approve $1,240.00' });
    expect(document.getElementById(approve.getAttribute('aria-describedby')!)?.textContent).toBe('You do not have permission to approve this.');
  });

  it('passes the reviewer note to each workbench callback', async () => {
    const on = { onApprove: vi.fn(), onReject: vi.fn(), onRequestReview: vi.fn() };
    render(<ApprovalWorkbench {...sampleProposal} {...on} />);
    const note = screen.getByRole('textbox', { name: 'Reviewer note' }) as HTMLTextAreaElement;
    expect(note.tagName).toBe('TEXTAREA');
    expect(document.getElementById(note.getAttribute('aria-describedby')!)?.textContent).toBe('Saved with your decision in the audit log.');
    await userEvent.click(screen.getByRole('button', { name: 'Request review' }));
    expect(on.onRequestReview).toHaveBeenLastCalledWith('');
    await userEvent.type(note, 'Clause 7.2 applies.');
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await userEvent.click(screen.getByRole('button', { name: 'Request review' }));
    await userEvent.click(screen.getByRole('button', { name: 'Approve $1,240.00' }));
    expect([on.onReject, on.onRequestReview, on.onApprove].map((f) => f.mock.lastCall)).toEqual([['Clause 7.2 applies.'], ['Clause 7.2 applies.'], ['Clause 7.2 applies.']]);
  });

  it('keeps the note itself by default, and follows the note prop when controlled', async () => {
    const onApprove = vi.fn();
    const onNoteChange = vi.fn();
    const { rerender } = render(<ApprovalWorkbench {...sampleProposal} defaultNote="Draft." onApprove={onApprove} onNoteChange={onNoteChange} />);
    const note = () => screen.getByRole('textbox', { name: 'Reviewer note' }) as HTMLTextAreaElement;
    expect(note().value).toBe('Draft.');
    await userEvent.type(note(), ' Checked.');
    expect(note().value).toBe('Draft. Checked.');
    expect(onNoteChange).toHaveBeenLastCalledWith('Draft. Checked.');

    rerender(<ApprovalWorkbench {...sampleProposal} note="From the screen." onApprove={onApprove} onNoteChange={onNoteChange} />);
    await userEvent.type(note(), '!');
    expect(onNoteChange).toHaveBeenLastCalledWith('From the screen.!');
    expect(note().value).toBe('From the screen.');
    await userEvent.click(screen.getByRole('button', { name: 'Approve $1,240.00' }));
    expect(onApprove).toHaveBeenLastCalledWith('From the screen.');
  });

  it('keeps a written note readable after the decision, and drops an empty one', () => {
    const { rerender } = render(<ApprovalWorkbench {...sampleProposal} decision="approved" note="Clause 7.2 applies." />);
    const note = screen.getByRole('textbox', { name: 'Reviewer note' }) as HTMLTextAreaElement;
    expect([note.value, note.readOnly]).toEqual(['Clause 7.2 applies.', true]);
    rerender(<ApprovalWorkbench {...sampleProposal} decision="approved" note="" />);
    expect(screen.queryByRole('textbox', { name: 'Reviewer note' })).toBeNull();
  });

  it('names a warning step in words and shows its detail', () => {
    render(<ExecutionTrace label="Trace" steps={[{ id: '1', time: '14:02:11', name: 'propose_credit', actor: 'agent', outcome: 'warning', detail: 'Credit drafted, but the contract clause is ambiguous.' }]} />);
    const step = within(screen.getByRole('list', { name: 'Trace' })).getByRole('listitem');
    expect(step.textContent).toContain('Warning');
    expect(step.textContent).toContain('Credit drafted, but the contract clause is ambiguous.');
    expect(screen.getByRole('list', { name: 'Trace' }).getAttribute('data-state')).toContain('with-warning');
  });

  it('says what was not applied twice, for a credit as well as a charge', () => {
    const { rerender } = render(<IdempotencyBanner status="reconciled" idempotencyKey="dsp-48213-v3" attempts={2} />);
    expect(screen.getByRole('status').textContent).toContain('Nothing was applied twice.');
    rerender(<IdempotencyBanner status="reconciled" idempotencyKey="dsp-48213-v3" attempts={2} operation="credit" />);
    expect(screen.getByRole('status').textContent).toContain('The credit was not applied twice.');
    expect(screen.getByRole('status').textContent).not.toContain('charged');
  });

  it('gives a spoken example in the confidence contract that matches what is rendered', () => {
    const example = confidenceBadgeContract.a11y.announcements[0]!.match(/"(.+) (\d\.\d\d)"/)!;
    render(<ConfidenceBadge value={Number(example[2])} />);
    expect(screen.getByText(example[1]!)).toBeTruthy();
  });
});
