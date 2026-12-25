// Runs before `next build` and `next dev`. Writes the files agents read into public/, from the repository:
//   public/r/<name>.json   every registry/*.json, including registry.json and tokens.json
//   public/llms.txt        the index, in the llmstxt.org format
//   public/llms-full.txt   CLAUDE.md, the rule files, the token list and every contract
// public/r and the two text files are git-ignored: the registry is their source.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { llmsFull, llmsTxt, registryFileNames, repoRoot, servedFile } from '../src/lib/agent-files';

/** Writes every generated file under `publicDir` and returns the paths written, relative to it. */
export function generatePublic(root: string, publicDir: string): string[] {
  const registryDir = join(publicDir, 'r');
  rmSync(registryDir, { recursive: true, force: true });
  mkdirSync(registryDir, { recursive: true });
  const written: string[] = [];
  for (const file of registryFileNames(root)) {
    writeFileSync(join(registryDir, file), servedFile(root, file));
    written.push(`r/${file}`);
  }
  writeFileSync(join(publicDir, 'llms.txt'), llmsTxt(root));
  writeFileSync(join(publicDir, 'llms-full.txt'), llmsFull(root));
  return [...written, 'llms.txt', 'llms-full.txt'];
}

if (process.argv[1] && /generate-public\.ts$/.test(process.argv[1])) {
  const written = generatePublic(repoRoot(), join(import.meta.dirname, '..', 'public'));
  console.log(`generate-public: wrote ${written.length} files to apps/docs/public (${written.filter((f) => f.startsWith('r/')).length} under /r)`);
}
