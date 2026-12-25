import { checksFor, type Outcome, type Result } from './checks';
import type { BriefId } from './prereg';

/** Collects one outcome per check. A probe that throws leaves its checks unresolved, with the reason. */
export class Recorder {
  private readonly results = new Map<string, { outcome: Outcome; evidence: string }>();
  constructor(
    private readonly brief: BriefId,
    /** Only these checks are run, when given. Used by the tests. */
    private readonly only?: readonly string[],
  ) {}

  wants = (...ids: string[]) => ids.some((id) => checksFor(this.brief).some((check) => check.id === id) && (!this.only || this.only.includes(id)));

  set(id: string, outcome: Outcome | boolean, evidence: string) {
    this.results.set(id, { outcome: outcome === true ? 'pass' : outcome === false ? 'fail' : outcome, evidence });
  }

  async probe(ids: string[], run: () => Promise<void>) {
    if (!this.wants(...ids)) return;
    try {
      await run();
    } catch (error) {
      for (const id of ids) if (!this.results.has(id)) this.set(id, 'unresolved', `the scorer stopped: ${(error as Error).message.split('\n')[0]}`);
    }
  }

  all(): Result[] {
    return checksFor(this.brief)
      .filter((check) => !this.only || this.only.includes(check.id))
      .map((check) => ({ ...check, ...(this.results.get(check.id) ?? { outcome: 'unresolved' as const, evidence: 'the scorer did not get this far' }) }));
  }
}
