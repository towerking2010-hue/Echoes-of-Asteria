const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('www/index.html', 'utf8');
const game = fs.readFileSync('www/game.js', 'utf8');
const manifest = JSON.parse(fs.readFileSync('www/manifest.webmanifest', 'utf8'));

test('game shell includes title, HUD, touch controls and potion action', () => {
  for (const id of ['game','titleScreen','newGame','continueGame','pad','attack','dodge','skill','interact','menu','potionBtn','questDetail']) {
    assert.match(html, new RegExp('id="'+id+'"'), 'missing '+id);
  }
});

test('game JavaScript parses without syntax errors', () => {
  assert.doesNotThrow(() => new vm.Script(game, { filename: 'www/game.js' }));
});

test('all five regions and story echoes are implemented', () => {
  for (const name of ['Dawn Village','Whispering Woods','Crystal Caverns','Forgotten Kingdom','Astral Sanctuary']) assert.ok(game.includes(name));
  for (const flag of ['rowan','life','dreams','memory','boss','ending']) assert.ok(game.includes(flag));
});

test('core RPG systems are present', () => {
  for (const feature of ['localStorage','Echo Burst','function doAttack','function dodge','function usePotion','function levelUp','function openShop','function save','function load','function respawn']) assert.ok(game.includes(feature), 'missing '+feature);
});

test('mobile manifest requests landscape orientation', () => {
  assert.equal(manifest.orientation, 'landscape');
});

test('service worker caches the offline game shell', () => {
  const sw = fs.readFileSync('www/sw.js', 'utf8');
  assert.match(sw, /addAll/);
  assert.match(sw, /game.js/);
});
