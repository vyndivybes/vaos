# VAOS maintenance

- Start with git status, git worktree list and the exact upstream main commit. Reuse the current checkout where possible. Preserve staged, unstaged and untracked work before synchronization. Never reset a dirty founder checkout.
- Keep one active branch per change. Record its PR and final SHA. After merge, check for new commits, open PRs, active worktrees and unique files before pruning. A squash merge or an old timestamp alone does not prove a branch is redundant.
- Extend existing V8 navigation and shared engines. Keep legacy URLs as compatibility entry points only. Check deep links, authentication and both desktop and mobile flows before retiring sources.
- Put web and platform test paths in scripts/suites, one per line. Keep integration boundaries and the factory and knowledge test phases intact. Run the affected npm suites and report failures and skips.
- Link each acceptance claim to reproducible evidence for the exact revision. Distinguish simulated tests, live signed-in observations, independent review and founder acceptance. Update a checklist only when every condition of that item is met.
- Keep generated browser output outside tracked source. Reuse existing issue registers instead of creating another status report.
