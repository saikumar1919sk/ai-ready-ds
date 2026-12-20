---
name: ship
description: Finish a task in this repo. Run all checks, commit, open a PR, wait for CI, merge. Use at the end of every task.
---
Every task starts from an up-to-date main on its own branch: `git checkout main && git pull && git checkout -b <branch named in the task>`.

To finish:
1. Run `pnpm check`. Fix failures only inside the task's scope. Never weaken a lint rule, test, contrast threshold or contract to make it pass. If a fix is outside scope, stop and tell me.
2. If tokens or contracts changed, make sure packages/tokens/dist and registry/ are regenerated and included.
3. Commit with a clear message that says what changed and why.
4. Push the branch and open a PR with `gh pr create`. The body has a short summary, a list of the changes, and the `pnpm check` result.
5. Run `gh pr checks --watch`.
6. If CI is green: `gh pr merge --squash --delete-branch`, then `git checkout main && git pull`.
7. If CI is red: show me the failing step's log, fix it, and push again. After two failed attempts, stop and report.
8. End with three lines: what shipped, the PR link, and anything I need to do.
