const fs = require("node:fs");
fs.cpSync("node_modules/monaco-editor/min/vs", "frontend/public/monaco/vs", {
  recursive: true,
});
