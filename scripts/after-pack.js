const fs = require('node:fs');
const path = require('node:path');

exports.default = async function afterPack(context) {
  const appOutDir = context.appOutDir;

  // Remove unused Chromium locale files (keep en-US only)
  const localesDir = path.join(appOutDir, 'locales');
  if (fs.existsSync(localesDir)) {
    for (const file of fs.readdirSync(localesDir)) {
      if (file.toLowerCase() !== 'en-us.pak') {
        fs.rmSync(path.join(localesDir, file), { force: true });
      }
    }
  }

  // Remove bulky Chromium license/text files not needed at runtime
  for (const bloatFile of ['LICENSES.chromium.html', 'LICENSE.electron.txt', 'LICENSE']) {
    const target = path.join(appOutDir, bloatFile);
    if (fs.existsSync(target)) {
      fs.rmSync(target, { force: true });
    }
  }
};
