---
name: create-installer
description: >-
  Builds a versioned Windows .exe installer, bumps project versions wherever
  needed, and commits the changes to Git (without pushing to origin). Use this
  skill whenever the user says "create installer" (or asks to build a new
  installer).
---

# Create Installer Workflow

Follow these steps whenever the user says **`create installer`**:

1. **Bump Versions**
   - Determine the bump level (`patch` by default unless the user specifies `minor` or `major`).
   - Bump `package.json` (and `package-lock.json`) using `npm version <patch|minor|major> --no-git-tag-version`.
   - Check if any other project files (e.g., docs, config, or source constants) hardcode the app version and update them to match the new version.

2. **Build the Versioned `.exe` Installer**
   - Run `npm run build:installer` (which runs `scripts/prepare-build.js`, builds the Windows NSIS `.exe` installer via `electron-builder`, and copies the versioned `*Setup*<version>*.exe` into `installers/` via `scripts/copy-installer.js`).
   - Verify the new versioned `.exe` exists in `installers/` and the build exited cleanly.

3. **Commit to Git (Do Not Push)**
   - Review `git status` to ensure the bumped version files, any updated references, and the new versioned installer in `installers/` are included.
   - Stage the changes and commit with a clear message (e.g., `Release v<version> installer`).
   - Do **not** push to `origin`.
   - Report the new version, installer filename, and commit hash to the user.
