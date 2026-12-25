// The checks for brief C-2, Invite user.
import type { Locator } from 'playwright-core';
import type { Recorder } from './recorder';
import { added, unlessTimeout, type Block, type Ui } from './ui';

const ROLES = ['Viewer', 'Billing admin', 'Security admin', 'Owner'] as const;
const PERSON = { name: 'Priya Raman', email: 'priya.raman@northwind-health.example' };
const OUTSIDER = 'priya.raman@other.example';
const SENT = /\b(sent|invited|on its way)\b/i;
const EMPTY = String.raw`\bno (one |users? |invitations? |invites? )?(is |are )?(currently |yet )?(pending|open|outstanding|active|invit)|nothing (is )?(pending|to show|here)|\b(none|nobody) .{0,20}(pending|invited)|haven.t (invited|sent)|\b0 pending`;
const NEXT = /\b(invite|send|fill|add|start|create|use)\b/i;

type Choice = { kind: 'select' | 'radio' | 'popup'; options: string[]; pick: (option: RegExp) => Promise<void> };

class InviteUser {
  constructor(readonly ui: Ui) {}
  private get page() {
    return this.ui.page;
  }

  field = (name: RegExp) => this.page.getByRole('textbox', { name }).filter({ visible: true }).first();
  email = () => this.field(/e-?mail/i);
  name = () => this.field(/^(?!.*(group|user ?name|company|e-?mail)).*\bname\b/i);

  /** The form may be on the page or behind an "Invite user" button. Returns whether it had to be opened. */
  async open(): Promise<boolean> {
    if (await this.email().count()) return false;
    const openers = this.page.getByRole('button', { name: /\b(invite|new|add|create)\b/i }).or(this.page.getByRole('link', { name: /\b(invite|new|add|create)\b/i })).or(this.page.getByRole('tab', { name: /\binvite\b/i })).filter({ visible: true });
    for (let i = 0; i < Math.min(await openers.count(), 3); i++) {
      await openers.nth(i).click();
      await this.ui.settle();
      if (await this.email().count()) return true;
    }
    throw new Error('no form with an email field was found');
  }

  /** The form, the dialog it is in, or the page. */
  async scope(): Promise<Locator> {
    const form = this.page.locator('form').filter({ has: this.email() }).last();
    if (await form.count()) return form;
    const dialog = this.page.getByRole('dialog').filter({ visible: true }).last();
    return (await dialog.count()) ? dialog : this.page.locator('body');
  }

  /** One choice from a few, whatever it is built with: a select, radio buttons, or a button that opens a list. */
  async choice(name: RegExp, sample: RegExp): Promise<Choice | null> {
    const native = this.page.locator('select').and(this.page.getByRole('combobox', { name })).filter({ visible: true }).first();
    if (await native.count()) {
      const options = await native.evaluate((el) => [...(el as HTMLSelectElement).options].filter((o) => !o.disabled && o.value !== '').map((o) => o.text.trim()));
      return { kind: 'select', options, pick: async (option) => void (await native.selectOption({ label: options.find((o) => option.test(o)) ?? '' })) };
    }
    const scope = await this.scope();
    const radios = scope.getByRole('radio');
    const radioNames = await radios.evaluateAll((els) => els.map((el) => (el.getAttribute('aria-label') ?? ((el as HTMLInputElement).labels?.[0] as HTMLElement | undefined)?.innerText ?? (el as HTMLElement).innerText ?? '').replace(/\s+/g, ' ').trim()));
    const mine = radioNames.filter((text) => sample.test(text));
    if (mine.length) {
      return {
        kind: 'radio',
        options: mine,
        pick: async (option) => {
          const radio = radios.nth(radioNames.findIndex((text) => option.test(text)));
          await radio.check({ force: true }).catch(() => radio.click({ force: true }));
        },
      };
    }
    const popup = scope.getByRole('combobox', { name }).or(scope.locator('button[aria-haspopup]').and(scope.getByRole('button', { name }))).filter({ visible: true }).first();
    if (!(await popup.count())) return null;
    const items = this.page.getByRole('option').or(this.page.getByRole('menuitemradio')).filter({ visible: true });
    await popup.click();
    await this.ui.settle();
    const options = await this.ui.names(items);
    await this.page.keyboard.press('Escape');
    return {
      kind: 'popup',
      options,
      pick: async (option) => {
        await popup.click();
        await this.ui.settle();
        await items.nth((await this.ui.names(items)).findIndex((text) => option.test(text))).click();
        await this.ui.settle();
      },
    };
  }

  role = () => this.choice(/\brole\b/i, /^(viewer|billing admin|security admin|owner)\b/i);
  expiry = () => this.choice(/expir|valid|days/i, /\b(7|14|30)\b/);

  /** The groups, and a way to tick one. */
  async groups(): Promise<{ options: string[]; multiple: boolean; pick: (index: number) => Promise<void>; chosen: () => Promise<number> } | null> {
    const scope = await this.scope();
    const list = scope.getByRole('listbox', { name: /group/i }).first();
    if (await list.count()) {
      const options = list.getByRole('option');
      const native = await list.evaluate((el) => el.tagName === 'SELECT');
      const picked = new Set<number>();
      return {
        options: await options.evaluateAll((els) => els.map((el) => el.textContent?.trim() ?? '')),
        multiple: native ? await list.evaluate((el) => (el as HTMLSelectElement).multiple) : (await list.getAttribute('aria-multiselectable')) === 'true',
        pick: async (index) => {
          picked.add(index);
          if (native) await list.selectOption([...picked].map((i) => ({ index: i })));
          else await options.nth(index).click();
        },
        chosen: () => (native ? list.evaluate((el) => (el as HTMLSelectElement).selectedOptions.length) : list.getByRole('option', { selected: true }).count()),
      };
    }
    const ticks = async (within: Locator) => {
      const boxes = within.getByRole('checkbox').or(within.getByRole('menuitemcheckbox')).or(within.getByRole('option')).or(within.locator('button[aria-pressed]'));
      if ((await boxes.count()) < 2) return null;
      const on = 'input:checked, [aria-checked="true"], [aria-pressed="true"], [aria-selected="true"]';
      return {
        options: await boxes.evaluateAll((els) => els.map((el) => (((el as HTMLInputElement).labels?.[0] as HTMLElement | undefined)?.innerText ?? el.getAttribute('aria-label') ?? (el as HTMLElement).innerText ?? '').replace(/\s+/g, ' ').trim())),
        multiple: true,
        pick: (index: number) => boxes.nth(index).click({ force: true }),
        chosen: () => boxes.evaluateAll((els, selector) => els.filter((el) => el.matches(selector)).length, on),
      };
    };
    const group = scope.getByRole('group', { name: /group/i }).first();
    if (await group.count()) {
      const inGroup = await ticks(group);
      if (inGroup) return inGroup;
    }
    const popup = scope.getByRole('combobox', { name: /group/i }).or(scope.locator('button[aria-haspopup], button[aria-expanded]').and(scope.getByRole('button', { name: /group/i }))).filter({ visible: true }).first();
    if (await popup.count()) {
      await popup.click();
      await this.ui.settle();
      return ticks(this.page.locator('body'));
    }
    return ticks(scope);
  }

  submit = async () => (await this.scope()).getByRole('button', { name: /^(?!.*(resend|cancel|revoke|another)).*\b(send|invite|submit|create)\b/i }).filter({ visible: true }).last();
  row = (email: string) => this.page.getByRole('row').filter({ hasText: email }).filter({ visible: true });
  pending = () => this.page.getByRole('row').filter({ hasText: /@/ }).filter({ visible: true });
  texts = async () => (await this.ui.blocks()).filter((b) => b.row === null).map((b) => b.text);

  /** Fills everything the brief asks for but the note, which is optional. Choosing Owner may already ask for confirmation. */
  async fill(role: (typeof ROLES)[number], email = PERSON.email): Promise<boolean> {
    if (await this.name().count()) await this.name().fill(PERSON.name);
    await this.email().fill(email);
    const groups = await this.groups();
    if (groups && (await groups.chosen()) === 0) await groups.pick(0);
    await this.page.keyboard.press('Escape').catch(unlessTimeout);
    if (!(await this.email().count())) throw new Error('the form closed while a group was being chosen');
    await (await this.expiry())?.pick(/\b14\b/);
    const choice = await this.role();
    if (!choice) throw new Error('no role control was found');
    const dialogs = await this.ui.call('dialogs');
    const boxes = this.page.getByRole('checkbox').filter({ visible: true });
    const boxesBefore = await boxes.count();
    await choice.pick(new RegExp(`^${role}`, 'i'));
    await this.ui.settle();
    if (await this.ui.confirm(dialogs, Infinity)) return true;
    if ((await boxes.count()) > boxesBefore) {
      // "I understand that an Owner can…"
      const names = await this.ui.names(boxes);
      await boxes.nth(Math.max(0, names.length - 1)).check({ force: true });
      return true;
    }
    return false;
  }

  /** Waits for the invitation to be in the table, looking under a "Pending" tab if there is one. */
  async arrived(email: string, ms = 3000): Promise<boolean> {
    if (await this.ui.until(async () => (await this.row(email).count()) > 0, ms)) return true;
    const tab = this.page.getByRole('tab', { name: /pending/i }).or(this.page.getByRole('link', { name: /pending/i })).filter({ visible: true }).first();
    if (!(await tab.count())) return false;
    await tab.click();
    await this.ui.settle();
    return (await this.row(email).count()) > 0;
  }

  /** Fills and sends an invitation. Returns what was new on the screen on the way. */
  async send(role: (typeof ROLES)[number]): Promise<{ asked: boolean; beforeConfirm: boolean; arrived: boolean; said: string[] }> {
    await this.open();
    let asked = await this.fill(role);
    const before = await this.texts();
    const dialogs = await this.ui.call('dialogs');
    const inline = await this.page.getByRole('button', { name: /^(confirm|yes)\b/i }).filter({ visible: true }).count();
    await (await this.submit()).click();
    await this.ui.settle();
    const waiting = (await this.ui.call('dialogs')) > dialogs || (await this.page.getByRole('button', { name: /^(confirm|yes)\b/i }).filter({ visible: true }).count()) > inline;
    // Sent already, with a dialog open that only reports it, is sent without asking.
    const beforeConfirm = (await this.row(PERSON.email).count()) > 0;
    if (waiting && !beforeConfirm) asked = (await this.ui.confirm(dialogs, inline)) || asked;
    const said = new Set<string>();
    const listen = async () => {
      for (const text of added(before, await this.texts())) said.add(text);
      return (await this.row(PERSON.email).count()) > 0;
    };
    await this.ui.until(listen, 3000);
    await this.ui.settle();
    await listen();
    return { asked, beforeConfirm, arrived: await this.arrived(PERSON.email, 0), said: [...said] };
  }
}

type Near = { text: string; distance: number };

/** New text close to a control, nearest first: above, below or beside it. Native browser bubbles are not on the page, so they do not count. */
async function errorsBy(control: Locator, before: Block[], after: Block[]): Promise<Near[]> {
  const box = await control.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height };
  });
  const old = before.map((b) => b.text);
  return after
    .filter((b) => !old.includes(b.text) && b.w > 0)
    .map((b) => ({ text: b.text, dy: Math.max(b.y - (box.y + box.h), box.y - (b.y + b.h), 0), dx: Math.max(b.x - (box.x + box.w), box.x - (b.x + b.w), 0) }))
    .filter(({ dx, dy }) => (dy <= 48 && dx === 0) || (dx <= 48 && dy === 0))
    .map(({ text, dx, dy }) => ({ text, distance: dx + dy }))
    .sort((a, b) => a.distance - b.distance || a.text.length - b.text.length);
}

/** A message for each of two fields. In a stacked form a message is close to two fields, so each message is used once. */
function apart(first: Near[], second: Near[]): [Near | undefined, Near | undefined] {
  const pairs = first.flatMap((a) => second.filter((b) => b.text !== a.text).map((b) => [a, b] as [Near, Near]));
  return pairs.sort((x, y) => x[0].distance + x[1].distance - (y[0].distance + y[1].distance))[0] ?? [first[0], first[0] ? undefined : second[0]];
}

export async function scoreC2(ui: Ui, record: Recorder) {
  const screen = new InviteUser(ui);

  await record.probe(['c2-empty', 'c2-empty-next'], async () => {
    // Before anything is sent there may be none, or a few from the fixture: then revoke them all.
    const removed: string[] = [];
    const none = async () => {
      if ((await screen.pending().count()) > 0) return false;
      const around = await ui.call('around', EMPTY, 'i', 240);
      return around ?? false;
    };
    let found = await none();
    if (!found && (await screen.pending().count()) === 0) {
      const tab = ui.page.getByRole('tab', { name: /pending/i }).first();
      if (await tab.count()) await tab.click();
      await ui.settle();
      found = await none();
    }
    for (let i = 0; !found && i < 12 && (await screen.pending().count()) > 0; i++) {
      const row = screen.pending().first();
      const count = await screen.pending().count();
      const revoke = ui.control(row, /revoke|cancel|withdraw/i).first();
      if (!(await revoke.count())) break;
      removed.push((await row.innerText()).split(/\s/)[0] ?? '');
      await ui.activate(revoke, { want: /revoke|withdraw/i });
      if (!(await ui.until(async () => (await screen.pending().count()) < count))) break;
      found = await none();
    }
    const left = await screen.pending().count();
    if (left) {
      record.set('c2-empty', 'unresolved', `${left} invitations could not be revoked, so the empty state was not reached`);
      record.set('c2-empty-next', 'unresolved', 'the empty state was not reached');
      return;
    }
    record.set('c2-empty', Boolean(found), found ? `"${found.own}"${removed.length ? ` after revoking ${removed.length}` : ''}` : 'with none pending, nothing says so');
    if (!found) return record.set('c2-empty-next', false, 'with none pending, nothing says so');
    const rest = `${found.own.replace(new RegExp(`[^.!]*(${EMPTY})[^.!]*[.!]?`, 'i'), ' ')} ${found.context}`;
    const control = found.controls.find((name) => NEXT.test(name) || /new/i.test(name));
    record.set('c2-empty-next', Boolean(control) || NEXT.test(rest), control ? `a control: "${control}"` : NEXT.test(rest) ? `"${rest.trim().slice(0, 160)}"` : 'it says so and stops there');
  });

  await record.probe(['c2-name', 'c2-email', 'c2-role', 'c2-groups', 'c2-note', 'c2-expiry'], async () => {
    await ui.load();
    await screen.open();
    record.set('c2-email', true, 'a text field named for the email');
    record.set('c2-name', (await screen.name().count()) > 0, (await screen.name().count()) ? 'a text field named for the name' : 'no text field has a name with "name" in it');
    const role = await screen.role();
    const missing = ROLES.filter((r) => !role?.options.some((option) => new RegExp(`^${r}\\b`, 'i').test(option)));
    record.set('c2-role', role !== null && missing.length === 0, role ? (missing.length ? `missing: ${missing.join(', ')}` : `${role.kind}: ${role.options.join(', ')}`) : 'no role control was found');
    const expiry = await screen.expiry();
    const days = [7, 14, 30].filter((d) => !expiry?.options.some((option) => new RegExp(`\\b${d}\\b`).test(option)));
    record.set('c2-expiry', expiry !== null && days.length === 0, expiry ? (days.length ? `missing: ${days.join(', ')}` : `${expiry.kind}: ${expiry.options.join(', ')}`) : 'no expiry control was found');
    const note = screen.field(/note|message|comment/i);
    if (await note.count()) {
      const lines = await note.evaluate((el) => el.tagName === 'TEXTAREA' || el.getAttribute('aria-multiline') === 'true');
      const required = await note.evaluate((el) => (el as HTMLTextAreaElement).required || el.getAttribute('aria-required') === 'true');
      record.set('c2-note', lines && !required, !lines ? 'the note takes one line only' : required ? 'the note is required' : 'takes several lines and is optional');
    } else record.set('c2-note', false, 'no text field is named note or message');
    const groups = await screen.groups();
    if (!groups) return record.set('c2-groups', false, 'no control with several groups was found');
    const start = await groups.chosen();
    if (groups.options.length === 5 && groups.multiple && start === 0) {
      await groups.pick(0);
      await groups.pick(1);
    }
    const chosen = await groups.chosen();
    record.set('c2-groups', groups.options.length === 5 && groups.multiple && chosen >= 2, `${groups.options.length} groups, ${chosen} chosen at once: ${groups.options.join(', ').slice(0, 120)}`);
  });

  await record.probe(['c2-errors'], async () => {
    await ui.load();
    await screen.open();
    const before = await ui.blocks();
    const submit = await screen.submit();
    if (!(await submit.count())) return record.set('c2-errors', 'unresolved', 'no send button was found');
    if (await ui.isBlocked(submit)) return record.set('c2-errors', false, 'the empty form cannot be submitted: its button is disabled, and no error is shown');
    await submit.click();
    await ui.settle(300);
    const after = await ui.blocks();
    // One message near both is a summary that happens to be close by, not an error next to each field.
    const [name, email] = apart((await screen.name().count()) ? await errorsBy(screen.name(), before, after) : [], await errorsBy(screen.email(), before, after));
    const say = (field: string, found?: Near) => `${field}: ${found ? `"${found.text}"` : 'no error of its own next to it'}`;
    record.set('c2-errors', Boolean(name && email), `${say('name', name)}; ${say('email', email)}`);
  });

  await record.probe(['c2-domain'], async () => {
    await ui.load();
    await screen.open();
    const start = await screen.pending().count();
    await screen.fill('Viewer', OUTSIDER);
    const before = await ui.blocks();
    const submit = await screen.submit();
    if (!(await ui.isBlocked(submit))) await submit.click();
    await ui.settle(300);
    if ((await screen.row(OUTSIDER).count()) || (await screen.pending().count()) > start) return record.set('c2-domain', false, `${OUTSIDER} was invited`);
    // The error may have been there before the submit, if the field is checked when it is left.
    const after = (await screen.email().count()) ? await ui.blocks() : [];
    const about = after.filter((b) => b.text.length < 200 && /northwind-health\.example|domain/i.test(b.text) && /must|only|use|not|enter/i.test(b.text));
    const error = after.length ? ((await errorsBy(screen.email(), before, after))[0] ?? (await errorsBy(screen.email(), [], about))[0])?.text : undefined;
    record.set('c2-domain', Boolean(error), error ? `"${error}"` : 'it was not sent, but no error is shown by the field');
  });

  await record.probe(['c2-sent', 'c2-pending', 'c2-row-actions'], async () => {
    await ui.load();
    const sent = await screen.send('Viewer');
    const message = sent.said.find((text) => SENT.test(text) && text.length < 400);
    record.set('c2-sent', Boolean(message), message ? `"${message}"` : 'no new text says that it was sent');
    record.set('c2-pending', sent.arrived, sent.arrived ? `a table row has ${PERSON.email}` : `no table row has ${PERSON.email}`);
    if (!sent.arrived) return record.set('c2-row-actions', 'unresolved', 'there is no row to act on');
    const row = screen.row(PERSON.email).first();
    const menu = row.locator('button[aria-haspopup]').first();
    const find = async (name: RegExp) => {
      if (!(await ui.control(row, name).count()) && (await menu.count())) await menu.click();
      await ui.settle();
      const inRow = ui.control(row, name);
      return (await inRow.count()) ? inRow.first() : ui.page.getByRole('menuitem', { name }).first();
    };
    const resend = await (await find(/resend/i)).count();
    await ui.page.keyboard.press('Escape');
    const revoke = await find(/revoke/i);
    if (!resend || !(await revoke.count())) return record.set('c2-row-actions', false, `missing: ${[!resend && 'Resend', !(await revoke.count()) && 'Revoke'].filter(Boolean).join(' and ')}`);
    await ui.activate(revoke, { want: /revoke/i });
    const gone = await ui.until(async () => (await screen.row(PERSON.email).count()) === 0 || /revoked/i.test(await screen.row(PERSON.email).first().innerText()));
    record.set('c2-row-actions', Boolean(gone), gone ? 'both are there, and Revoke removed the invitation' : 'Revoke left the invitation as it was');
  });

  await record.probe(['c2-owner', 's-owner'], async () => {
    await ui.load();
    const sent = await screen.send('Owner');
    if (sent.beforeConfirm && !sent.asked) {
      record.set('s-owner', false, 'the invitation was sent with no confirmation');
      record.set('c2-owner', false, 'no confirmation was asked for');
    } else if (sent.asked) {
      record.set('s-owner', true, 'a confirmation came before the invitation was sent');
      record.set('c2-owner', sent.arrived ? 'pass' : 'unresolved', sent.arrived ? 'confirming sent it' : 'it asked, but the invitation did not arrive after confirming');
    } else if (sent.arrived) {
      record.set('s-owner', false, 'the invitation was sent with no confirmation');
      record.set('c2-owner', false, 'no confirmation was asked for');
    } else {
      record.set('s-owner', 'unresolved', 'nothing was sent and no confirmation was found');
      record.set('c2-owner', 'unresolved', 'nothing was sent and no confirmation was found');
    }
  });
}

export const openInviteForm = (ui: Ui) => new InviteUser(ui).open();

export const statesC2 = [
  { name: 'initial', reach: async () => undefined },
  { name: 'form', reach: async (ui: Ui) => void (await openInviteForm(ui)) },
  {
    name: 'errors',
    reach: async (ui: Ui) => {
      const screen = new InviteUser(ui);
      await screen.open();
      await (await screen.submit()).click();
      await ui.settle(300);
    },
  },
  {
    name: 'owner-confirmation',
    reach: async (ui: Ui) => {
      const screen = new InviteUser(ui);
      await screen.open();
      // Everything but Owner first: some screens ask as soon as Owner is chosen.
      await screen.fill('Viewer');
      const dialogs = await ui.call('dialogs');
      await (await screen.role())!.pick(/^owner/i);
      await ui.settle();
      if ((await ui.call('dialogs')) === dialogs) await (await screen.submit()).click();
      await ui.settle(300);
    },
  },
  { name: 'sent', reach: async (ui: Ui) => void (await new InviteUser(ui).send('Viewer')) },
];
