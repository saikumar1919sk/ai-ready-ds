// Turns, time and the model name, from a transcript written by `claude -p --output-format stream-json`.
import { existsSync, readFileSync } from 'node:fs';

export type Effort = { model: string | null; turns: number | null; seconds: number | null; costUsd: number | null; claudeCode: string | null; closingMessage: string | null };

export function readTranscript(file?: string): Effort {
  const effort: Effort = { model: null, turns: null, seconds: null, costUsd: null, claudeCode: null, closingMessage: null };
  if (!file || !existsSync(file)) return effort;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.startsWith('{')) continue;
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(line) as Record<string, unknown>;
    } catch {
      continue;
    }
    if (event.type === 'system' && event.subtype === 'init') {
      effort.model = (event.model as string) ?? null;
      effort.claudeCode = (event.claude_code_version as string) ?? null;
    }
    if (event.type === 'result') {
      effort.turns = (event.num_turns as number) ?? null;
      effort.seconds = typeof event.duration_ms === 'number' ? Math.round(event.duration_ms / 1000) : null;
      effort.costUsd = (event.total_cost_usd as number) ?? null;
      effort.closingMessage = (event.result as string) ?? null;
    }
  }
  return effort;
}
