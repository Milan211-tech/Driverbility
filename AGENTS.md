# Vehicle Lab coding instructions

This is a beginner-friendly 2D vehicle-building game starter.

- Use JavaScript, Vite, Phaser, and the existing Matter physics system.
- Change only the code needed for the requested feature. Do not rewrite unrelated files.
- Keep code small, readable, and easy for a beginner to adjust.
- Keep adjustable game values in `src/config.js` and part properties in the existing parts module.
- Use the existing vehicle-design format. Store design data, not live physics objects.
- Preserve the working buggy, driving controls, reset behavior, and camera.
- Implement only the requested feature. Leave unrelated scaffolding unchanged.
- Do not add a dependency unless the feature needs it; explain why first.
- Do not introduce paid services, API credentials, or accounts for local features.
- Never commit secrets, local environment files, or generated build output.
- Before coding, check GitHub for updates with `git fetch` and inspect the working tree and branch divergence. If the branch is behind and the working tree is clean, use `git pull --ff-only`. If it is dirty, preserve tracked and untracked work with `git stash push --include-untracked`, use `git pull --ff-only`, then restore the stash. Never reset or overwrite local changes. If updating or restoring work causes conflicts, keep all changes and explain the blocker.
- After changes, run the project tests and `npm run build`. Commit and push completed changes only after both pass. Never force-push, and verify that each push succeeded. If tests, the build, or the push are blocked, explain why.
- Play-test changes to controls and physics when browser access is available.
- Explain what changed and how the student can test it in a few simple sentences.
- Never access the D drive.
