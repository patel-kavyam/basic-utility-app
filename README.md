# Utility Studio

A modular Windows desktop utility app built with **Electron** and **vanilla HTML, CSS, and JavaScript (ES modules)**—designed so new file converters (images, PDF, audio/video, etc.) and everyday tools can be plugged in cleanly.

## Commands

```bash
# Install dependencies
npm install

# Launch the desktop app in development
npm start

# Run core unit tests
npm test

# Build Windows NSIS installer .exe into installers/ (and dist/)
npm run build:installer

# Build Windows installer (NSIS) & portable .exe into dist/ (and copy installer to installers/)
npm run build:win
```

## Project Structure

```text
src/
  main/
    main.js            # Electron window, frameless titleBarOverlay, IPC wiring
    preload.js         # Safe contextBridge API (`window.appApi`) + webUtils.getPathForFile
    settings-store.js  # Persistent JSON settings in Windows AppData
    file-helpers.js    # Recursive folder expansion, conflict auto-renaming, output paths
    job-runner.js      # Sequential batch runner with progress events & AbortController cancel
    tool-loader.js     # Registers main-process tool handlers
  renderer/
    index.html         # Frameless titlebar, sidebar, workspace shell
    styles/            # Design tokens (light/dark), layout, and shared component styles
    js/
      app.js           # SPA router & tool lifecycle management
      theme.js         # System / Dark / Light theme switching + titlebar sync
      sidebar.js       # Categorized navigation, search, and pinned tools
      settings-view.js # Persistent settings UI
      components/      # Shared dropzone, batch job queue, icons, and toasts
  tools/
    registry.js        # Registers renderer tool manifests & mount functions
    _template-demo/    # Reference plug-and-play tool (manifest, view, handler)
tests/
  core.test.js         # Node built-in test suite for settings, file helpers, and job runner
```

## Adding a New Tool

1. Copy `src/tools/_template-demo/` to `src/tools/<your-tool-id>/`.
2. Update `manifest.js` (`id`, `name`, `category`, `description`, `icon`, `acceptedExtensions`).
3. Implement `view.js` using the shared `createDropzone` and `createJobQueue` components, returning a cleanup function that unsubscribes `window.appApi.onJobProgress`.
4. Implement `handler.js` exporting `{ id, processFile({ file, options, settings, batchOutputDir, signal, reportProgress, helpers }) }`.
5. Register the renderer entry in `src/tools/registry.js` and the main-process handler in `src/main/tool-loader.js`.
