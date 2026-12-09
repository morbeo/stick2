// the engine without a page: the scripts that need no DOM loaded into one vm context, the way index.html loads them (tests, the MCP server)
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = path.join(__dirname, '..', '..', 'src');
const ENGINE = ['core', 'shapes', 'rig', 'fx', 'effects', 'roster', 'fighter', 'world', 'stage', 'brain', 'checks', 'events'];
// src/ is grouped into folders (engine, net, editor, ui): a script is named by its file name alone
const srcFile = name => {
  if (name.includes('/')) return path.join(SRC, name + '.js');
  for (const d of fs.readdirSync(SRC, { withFileTypes: true })) if (d.isDirectory() && fs.existsSync(path.join(SRC, d.name, name + '.js'))) return path.join(SRC, d.name, name + '.js');
  return path.join(SRC, name + '.js');
};
// a group stands for its files, in load order: 'rig' for the rig split over several files (with the base stick in it),
// 'fighter' for fighter.js and its fighter-*.js parts, 'roster' for objdiff.js (exported characters are diffs), every character file (src/engine/chars/index.json) and roster.js, 'replay' for replay mode,
// 'world' for world.js and its world-*.js parts,
// 'lab' for the lab's fight modes (lab-data.js tables first, labMode last in lab-input.js; needs the page's DOM toolkit or tests/unit/ui-stub.js)
const CHAR_FILES = JSON.parse(fs.readFileSync(path.join(SRC, 'engine', 'chars', 'index.json'), 'utf8')).map(c => 'engine/chars/' + c);
const GROUPS = {
  rig: ['engine/rig', 'engine/rig-chars', 'engine/chars/stick', 'engine/rig-weapons', 'engine/rig-pose', 'engine/rig-draw'],
  roster: ['engine/objdiff', ...CHAR_FILES, 'engine/roster'],
  fighter: ['engine/fighter', 'engine/fighter-moves', 'engine/fighter-hits', 'engine/fighter-legs', 'engine/fighter-rag', 'engine/fighter-draw'],
  replay: ['engine/replay', 'engine/replay-timeline', 'engine/replay-scene', 'engine/replay-footage', 'engine/replay-movie', 'engine/replay-panel'],
  world: ['engine/world', 'engine/world-items', 'engine/world-draw', 'engine/world-replay'],
  lab: ['editor/lab-data', 'editor/lab', 'editor/lab-draw', 'editor/lab-ctx', 'editor/lab-input'],
};
const expand = files => files.flatMap(f => GROUPS[f] || [f]);
module.exports = function engine(files = ENGINE) {
  const ctx = vm.createContext({ console, Math, Object, Array, JSON });
  for (const f of expand(files)) vm.runInContext(fs.readFileSync(srcFile(f), 'utf8'), ctx, { filename: srcFile(f) });
  return { ctx, run: code => vm.runInContext(code, ctx) };
};
module.exports.ENGINE = ENGINE;
module.exports.srcFile = srcFile;
module.exports.CHAR_FILES = CHAR_FILES;
module.exports.expand = expand;
module.exports.GROUPS = GROUPS;
