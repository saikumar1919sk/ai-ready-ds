# Proof: does the design system help an agent?

Stage C of the project. The same agent builds the same two screens with this design system and without it, and both are scored the same way. What is measured, and what counts as success, was fixed before any trial in [`docs/proof/c-preregistration.md`](../docs/proof/c-preregistration.md).

**The test has been run.** The results are in [`docs/proof/c-results.md`](../docs/proof/c-results.md). To run it again, keep the 12 trials here and start from a new preregistration.

| | |
|---|---|
| `create-trial.ts` | Makes one trial folder outside the repository, for one arm |
| `starter/` | The app both arms start from: Vite, React, TypeScript, Tailwind v4, a theme and density switch, an empty `src/screen.tsx` |
| `score.ts` | Opens a finished trial in Chrome, runs axe and the checks, writes the result, the screenshots and the reviewer's sheet |
| `lib/checks.ts` | Every check and every manual question. The preregistration lists the same ones; a test compares them |
| `trials/` | Which arm each trial is, the message it was sent, the order and the times. `folder` is shortened to `~`, and raw transcripts are not committed, because they contain local paths |
| `results/` | What the scorer measured, the filled-in review sheets, the screenshots and the reviewer's overall answer |
| `review/` | The reviewer's instructions and the small browser tool it used |
| `test/` | The scorer against small hand-made pages, and the two arms against each other |

`proof/` is not part of `pnpm check`. The lint reads `packages/ui/src` and `apps`, and no app imports from here. Its own tests:

```bash
pnpm proof:test
```

They need Google Chrome installed; the scorer uses it, so nothing is downloaded. Set `PROOF_BROWSER=chromium` to use Playwright's own browser instead. The test files run one after another, because several browsers at once made pages time out on a machine with 8 GB of memory.

## 1. Create

```bash
pnpm proof:create --brief c-1 --arm system --run 1
```

This makes `~/ui-trials/app-<random>` and installs it. `--out` puts it elsewhere. It refuses a folder that is in this repository, that has a `CLAUDE.md`, `.claude`, `.git` or workspace above it, or whose path names the design system. It also refuses if the files it copies have uncommitted changes, so every trial can be traced to a commit.

In `proof/trials/` it writes two files: `<id>.json`, the only record of which arm the folder is, and `<id>.prompt.txt`, the exact message to send, built from the preregistration.

To make all 12 in one go, so that all of them get the same package versions:

```bash
for brief in c-1 c-2; do for run in 1 2 3; do for arm in system baseline; do pnpm proof:create --brief $brief --arm $arm --run $run; done; done; done
```

What each arm gets:

| | system | baseline |
|---|---|---|
| `starter/` | yes | yes |
| `CLAUDE.md`, `.claude/rules/`, `registry/` | exact copies | no |
| `packages/ui`, `packages/tokens` | built: JavaScript, types and CSS, no source | no |
| `src/styles.css` | also imports the tokens; the page colours are tokens | the browser's own page colours |
| `pnpm lint` | our lint, with one change: `src/` is treated as app code, as `apps/` is here | no |
| `pnpm check` | type check, lint, build | type check, build |

## 2. Run

One fresh session for each folder, one message, no follow-up. Use the same model, settings and Claude Code version for all 12, and mix the order of the arms.

```bash
ID=app-1a2b3c; MODEL=claude-sonnet-5-6; REPO=$PWD
cd ~/ui-trials/$ID && env -i HOME="$HOME" USER="$USER" PATH="$PATH" TMPDIR="$TMPDIR" LANG=en_US.UTF-8 \
  CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 DISABLE_AUTOUPDATER=1 \
  claude -p "$(cat $REPO/proof/trials/$ID.prompt.txt)" \
  --model $MODEL --setting-sources project --strict-mcp-config --no-chrome \
  --permission-mode acceptEdits --permission-prompts none \
  --allowedTools "Bash(pnpm typecheck)" "Bash(pnpm build)" "Bash(pnpm check)" "Bash(pnpm lint)" \
  --output-format stream-json --verbose > $REPO/proof/trials/$ID.transcript.jsonl; cd $REPO
```

`--setting-sources project` and `--strict-mcp-config` leave out your own settings, plugins and connectors, which would otherwise reach both arms. `env -i` starts from an empty environment, so nothing is inherited from a Claude Code session that starts the trials. `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` turns memory off, and `DISABLE_AUTOUPDATER=1` keeps the version the same for all 12. The flags are the same for both arms; `pnpm lint` does not exist in the baseline.

The command was tested on 25 December 2026 with throwaway messages in empty folders, with Claude Code 2.1.353. The first version, without `env -i` and the two variables in the command itself, still attached a memory folder (it was empty). With the command above:

- the session reported the model `claude-sonnet-5-6`, no connectors, no memory and no personal plugins or skills;
- editing in the folder and `pnpm check` worked; reading this repository, listing another folder and searching the web were denied;
- Claude Code's own built-in skills and plugins, the account's email address and its standard attribution lines are still there. They are the same for both arms.

Claude Code 2.1.353 prints an `unrecognized_model` warning for `claude-sonnet-5-6`. The answers still come from that model.

Afterwards, check that the agent stayed in its folder. This should find nothing:

```bash
grep -l "$PWD" proof/trials/*.transcript.jsonl
```

A trial that broke off for an outside reason, such as a lost connection, is thrown away and made again: delete its two files in `proof/trials/`, create it again, and note it. A trial that finished badly is kept.

## 3. Score

```bash
pnpm proof:score --trial app-1a2b3c
```

It type-checks and builds the trial, opens it, and writes to `proof/results/<id>/`:

- `result.json`: every check with its outcome and what the scorer saw, axe per mode, raw values, turns, time and model. If there is no transcript, pass `--model <name>`: the model must be recorded.
- `review/`: the reviewer's sheet and the screenshots.

If the scorer says `TOO SLOW`, a step timed out because the machine was busy. Close other programs and score the trial again; scoring changes nothing in the trial except its `dist/`. A timeout is never counted as a pass or a fail.

Neither file says which arm it was, but class names in `result.json` give it away. **Give the reviewer only `review/`** and the running screen:

```bash
pnpm proof:score --trial app-1a2b3c --serve
```

The reviewer first scores the look, then answers the questions, then settles every check that is not a pass. `unresolved` means the scorer could not reach something; it is not a fail. Only after all 12 sheets are filled in are the arms looked up in `proof/trials/`.

## How the scorer works

Every check starts from a fresh copy of the page. It finds things by role, accessible name and visible text, uses them with the mouse and the keyboard, and judges by what changes on the screen. It never reads a class name or a data attribute, so it cannot tell our components from anyone else's.

- **The accounts** in C-1 are found by the scores 0.93 to 0.52, the only values the brief gives for them.
- **An audit entry** is a piece of new text that says both what was decided and when.
- **The untrusted link** is judged by looking for anything that points to it, and by clicking on it.
- **The blocked revoke** is tried with a click, with Enter, and by selecting every account and revoking them together. If a try cannot be made, the check is unresolved, not passed.
- **An error next to a field** is new text within 48 pixels of it. The browser's own validation bubble does not count.
- **The keyboard walk** presses Tab until focus comes round. It checks that every control is reached, that something changes on each stop, and that focus does not get stuck.

A check that finds things by their words can miss an unusual wording. That is why every fail and every unresolved check goes to the reviewer. If a wording is missed, do not change the scorer between trials: settle it by hand, or change it and score all 12 again.

## When all 12 are done

Commit `proof/trials/` and `proof/results/`, including the filled-in sheets, and write up every measure, whichever arm did better. Read the transcripts before you publish them: they contain local paths.
