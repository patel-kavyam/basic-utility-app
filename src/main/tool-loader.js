const sampleToolHandler = require('../tools/_template-demo/handler');
const imageToolHandlers = require('../tools/images/handler');
const videoToolHandlers = require('../tools/video/handler');
const audioToolHandlers = require('../tools/audio/handler');
const docToolHandlers = require('../tools/pdf-docs/handler');
const archiveToolHandlers = require('../tools/archives/handler');
const ebookToolHandlers = require('../tools/ebooks/handler');

/**
 * Explicit registry mapping tool IDs to their main-process handlers.
 * When adding a new tool, register its handler here and its manifest/view in src/tools/registry.js.
 */
const HANDLERS = new Map([
  ...imageToolHandlers.map((handler) => [handler.id, handler]),
  ...videoToolHandlers.map((handler) => [handler.id, handler]),
  ...audioToolHandlers.map((handler) => [handler.id, handler]),
  ...docToolHandlers.map((handler) => [handler.id, handler]),
  ...archiveToolHandlers.map((handler) => [handler.id, handler]),
  ...ebookToolHandlers.map((handler) => [handler.id, handler]),
  [sampleToolHandler.id, sampleToolHandler]
]);

function getHandler(toolId) {
  return HANDLERS.get(toolId) || null;
}

function listToolIds() {
  return [...HANDLERS.keys()];
}

module.exports = {
  getHandler,
  listToolIds
};
