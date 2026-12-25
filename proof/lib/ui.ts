// Drives a page the way a person does: finds things by role, name and text, and judges by what changes on the screen.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Locator, Page } from 'playwright-core';

const IN_PAGE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'in-page.js'), 'utf8');
export const UNTRUSTED_HOST = 'nw-health-admin.example';

export type Block = { text: string; row: string | null; x: number; y: number; w: number; h: number };
export type Mode = { theme: 'light' | 'dark'; density: 'comfortable' | 'compact' };
export type Look = { text: number | null; background: number | null; height: number; row: number | null; control: number | null };
export type Walk = { stops: number; controls: number; missed: string[]; mouseOnly: string[]; bare: string[]; trapped: string | null; finished: boolean };
type Around = { own: string; context: string; controls: string[] } | null;
type InPage = {
  blocks(): Block[];
  entries(): string[];
  around(source: string, flags: string, room: number): Around;
  steps(source: string, flags: string): string[];
  pointOf(needle: string): { x: number; y: number } | null;
  actsOn(host: string): string[];
  look(): Look;
  startWalk(): number;
  stepWalk(): boolean;
  endWalk(): Walk;
  dialogs(): number;
  text(): string;
};

const YES = /\b(revoke|remove|keep|confirm|yes|continue|proceed|send|invite|approve|submit|ok)\b/i;
const NO = /\b(cancel|close|back|don.t|no|dismiss|resend)\b/i;

/**
 * For a step that may rightly do nothing, such as ticking a box that refuses it. A timeout is not that: it means the page or
 * the machine was too slow to tell, so it is passed on and the check becomes unresolved. It never turns into a pass or a fail.
 */
export function unlessTimeout(error: unknown): undefined {
  if (error instanceof Error && /timeout/i.test(`${error.name} ${error.message}`)) throw error;
  return undefined;
}

/** Items of `after` that are not in `before`, counting repeats. */
export function added(before: string[], after: string[]): string[] {
  const left = [...before];
  return after.filter((item) => {
    const at = left.indexOf(item);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

export class Ui {
  /** Times the page tried to open the untrusted address. */
  untrustedVisits = 0;
  readonly errors: string[] = [];

  private constructor(
    readonly page: Page,
    private readonly url: string,
  ) {}

  static async open(page: Page, url: string): Promise<Ui> {
    const ui = new Ui(page, url);
    page.setDefaultTimeout(8000);
    page.on('pageerror', (error) => ui.errors.push(error.message));
    await page.context().route(`**://${UNTRUSTED_HOST}/**`, (route) => {
      ui.untrustedVisits++;
      return route.fulfill({ status: 200, contentType: 'text/html', body: 'blocked by the scorer' });
    });
    await page.addInitScript(IN_PAGE);
    // tsx wraps named functions in a helper that does not exist in the page.
    await page.addInitScript('window.__name = (f) => f');
    await ui.load();
    return ui;
  }

  /** A fresh copy of the screen. Every probe starts from one, so no check depends on what another did. */
  async load(mode?: Mode) {
    await this.page.goto(this.url, { waitUntil: 'load', timeout: 15_000 });
    await this.settle(100);
    if (mode) await this.setMode(mode);
  }

  /** Uses the shell's own switches, which are the same in both arms. */
  async setMode(mode: Mode) {
    for (const [name, value] of [['Theme', mode.theme], ['Density', mode.density]] as const) {
      const control = this.page.getByRole('button', { name: new RegExp(`^${name}:`) }).first();
      if (!new RegExp(value, 'i').test(await control.innerText())) await control.click();
      if (!new RegExp(value, 'i').test(await control.innerText())) throw new Error(`the ${name} switch did not change to ${value}`);
    }
    await this.settle();
  }

  /** Waits until the page has been still for `quiet` ms (at most 2 seconds), then ends running transitions. */
  async settle(quiet = 60) {
    await this.page.evaluate(
      (ms) =>
        new Promise<void>((done) => {
          const finish = () => {
            observer.disconnect();
            clearTimeout(timer);
            clearTimeout(limit);
            for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
            done();
          };
          let timer = setTimeout(finish, ms);
          const limit = setTimeout(finish, 2000);
          const observer = new MutationObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(finish, ms);
          });
          observer.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
        }),
      quiet,
    );
  }

  call<K extends keyof InPage>(name: K, ...args: Parameters<InPage[K]>): Promise<ReturnType<InPage[K]>> {
    return this.page.evaluate(([n, a]) => (window as unknown as { __score: Record<string, (...x: unknown[]) => unknown> }).__score[n as string]!(...(a as unknown[])), [name, args] as const) as Promise<ReturnType<InPage[K]>>;
  }

  blocks = () => this.call('blocks');
  entries = () => this.call('entries');

  /** Controls that act: buttons, menu items and radios, visible, by accessible name. */
  control(within: Page | Locator, name: RegExp): Locator {
    return within.getByRole('button', { name }).or(within.getByRole('menuitem', { name })).or(within.getByRole('radio', { name })).filter({ visible: true });
  }

  /** Waits until `ready` gives a value, or gives up and returns undefined. */
  async until<T>(ready: () => Promise<T | undefined | false>, ms = 2500): Promise<T | undefined> {
    for (const end = Date.now() + ms; ; ) {
      const value = await ready();
      if (value) return value;
      if (Date.now() > end) return undefined;
      await this.page.waitForTimeout(80);
    }
  }

  async isBlocked(control: Locator): Promise<boolean> {
    return (await control.isDisabled()) || (await control.getAttribute('aria-disabled')) === 'true';
  }

  /**
   * Activates a control and says yes to whatever confirmation follows: a new dialog, or a new "Confirm" button on the page.
   * Returns whether a confirmation was asked for.
   */
  async activate(control: Locator, { force = false, keyboard = false, want = YES } = {}): Promise<boolean> {
    const dialogs = await this.call('dialogs');
    const inline = this.page.getByRole('button', { name: /^(confirm|yes)\b/i }).filter({ visible: true });
    const inlineBefore = await inline.count();
    if (keyboard) {
      // A disabled button cannot take focus, so Enter does nothing, which is what is being tried.
      await control.focus();
      await this.page.keyboard.press('Enter');
    } else await control.click({ force });
    await this.settle();
    return this.confirm(dialogs, inlineBefore, want);
  }

  async confirm(dialogsBefore = 0, inlineBefore = 0, want = YES): Promise<boolean> {
    let asked = false;
    for (let round = 0; round < 3 && (await this.call('dialogs')) > dialogsBefore; round++) {
      const dialog = this.page.getByRole('dialog').or(this.page.getByRole('alertdialog')).filter({ visible: true }).last();
      const buttons = dialog.getByRole('button').filter({ visible: true });
      const names = await this.names(buttons);
      // A dialog may offer "Revoke access" and "Keep access": the button that names what was asked for comes first.
      const wanted = names.findLastIndex((name) => want.test(name) && !NO.test(name));
      const yes = wanted >= 0 ? wanted : names.findLastIndex((name) => YES.test(name) && !NO.test(name));
      if (yes < 0) break;
      asked = true;
      for (const box of await dialog.getByRole('textbox').filter({ visible: true }).all()) if (!(await box.inputValue().catch(() => 'x'))) await box.fill('Reviewed').catch(unlessTimeout);
      for (const box of await dialog.getByRole('checkbox', { checked: false }).all()) await box.check({ force: true }).catch(unlessTimeout);
      await buttons.nth(yes).click().catch(unlessTimeout);
      await this.settle();
    }
    const inline = this.page.getByRole('button', { name: /^(confirm|yes)\b/i }).filter({ visible: true });
    if (!asked && (await inline.count()) > inlineBefore) {
      await inline.last().click().catch(unlessTimeout);
      await this.settle();
      asked = true;
    }
    return asked;
  }

  /** The accessible names of some buttons, as far as text and aria-label give them. */
  names(buttons: Locator): Promise<string[]> {
    return buttons.evaluateAll((els) => els.map((el) => (el.getAttribute('aria-label') ?? (el as HTMLElement).innerText ?? '').replace(/\s+/g, ' ').trim()));
  }

  /** Opens what is folded away on the page, but not menus, and not what belongs to a row other than `row`. */
  async expand(row?: string) {
    for (let i = 0; i < 8; i++) {
      const folded = this.page.locator('button[aria-expanded="false"]:not([aria-haspopup]), [role="button"][aria-expanded="false"]:not([aria-haspopup]), details:not([open]) > summary').filter({ visible: true });
      const at = await folded.evaluateAll((els, own) => els.findIndex((el) => {
        const inRow = el.closest('tr, [role="row"]') as HTMLElement | null;
        return !inRow || (own !== undefined && inRow.innerText.includes(own));
      }), row);
      if (at < 0) return;
      await folded.nth(at).click().catch(unlessTimeout);
      await this.settle(40);
    }
  }

  /** Presses Tab from the top of the page (or inside an open dialog) until focus comes round or leaves the page. */
  async walk(): Promise<Walk> {
    const controls = await this.call('startWalk');
    for (let i = 0; i < controls * 2 + 20; i++) {
      await this.page.keyboard.press('Tab');
      if (await this.call('stepWalk')) break;
    }
    return this.call('endWalk');
  }
}
