const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const game = fs.readFileSync('www/game.js', 'utf8');
const html = fs.readFileSync('www/index.html', 'utf8');

test('mobile game exposes every core action without external runtime assets', () => {
  for (const id of ['pad', 'interact', 'attack', 'dodge', 'skill', 'potionBtn', 'menuBtn']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.doesNotMatch(html, /https?:\/\//);
});

test('game loop, collision, enemy AI, persistence and story progression are present', () => {
  for (const marker of [
    'function frame(t)', 'function canMove(', 'function enemyUpdate(',
    'function save(', 'function load(', 'function respawn(',
    "case'echo'", "case'ending'", 'function useEcho(', 'function dodge('
  ]) assert.ok(game.includes(marker), 'missing gameplay system: ' + marker);
  assert.doesNotThrow(() => new vm.Script(game));
});

test('world progression remains five regions with three echo gates and final boss', () => {
  for (const name of ['Dawn Village', 'Whispering Woods', 'Crystal Caverns', 'Forgotten Kingdom', 'Astral Sanctuary']) {
    assert.ok(game.includes(name), 'missing region ' + name);
  }
  for (const flag of ['rowan', 'life', 'dreams', 'memory', 'boss', 'ending']) {
    assert.ok(game.includes(flag), 'missing story flag ' + flag);
  }
  assert.match(game, /hp:950,maxHp:950/);
});

test('Nia side quest has start, resource gate, reward and saved completion state', () => {
  for (const marker of ['niaStarted', 'niaLantern', 'Side quest added: A Little Light', 'player.gold+=100', 'game.inventory.ether++']) {
    assert.ok(game.includes(marker), 'missing side-quest behavior: ' + marker);
  }
});

test('main quest tracker reports guardian defeat progress', () => {
  for (const marker of ["game.kills.forest+'/3", "game.kills.cave+'/4", "game.kills.ruin+'/5"]) {
    assert.ok(game.includes(marker), 'missing objective progress: ' + marker);
  }
});

test('Hollow King has a telegraphed ranged attack that can hit and be dodged', () => {
  for (const marker of ['rangedCd:2.2', 'hostileShots.push(', 'function updateHostileShots(dt)', 'dist(shot,player)<17', 'shot.life<=0||solidAt(shot.x,shot.y)']) {
    assert.ok(game.includes(marker), 'missing boss projectile behavior: ' + marker);
  }
});

test('world renderer uses the declared TILE constant for camera bounds and movement limits', () => {
  assert.match(game, /const TILE=32/);
  assert.doesNotMatch(game, /\bT\b/);
  assert.match(game, /cam\.x=clamp\(player\.x-vw\/2,0,MAP_W\*TILE-vw\)/);
  assert.match(game, /cam\.y=clamp\(player\.y-vh\/2,0,MAP_H\*TILE-vh\)/);
});

test('GBA visual pass and handheld UI theme are loaded', () => {
  const css = fs.readFileSync('www/redesign.css', 'utf8');
  assert.ok(game.includes('GBA-style visual pass'));
  assert.ok(game.includes('function pixelTile('));
  assert.ok(game.includes('function drawPixelActor('));
  assert.ok(game.includes('function drawWorld()'));
  assert.equal((game.match(/function drawWorld\(\)/g)||[]).length, 1, 'only one active world renderer may exist');
  assert.match(game, /if\(!game\.dungeon\)drawRegionLandmarks\(\)/);
  assert.match(html, /redesign\.css/);
  assert.match(css, /image-rendering:pixelated/);
  assert.match(css, /#controls/);
});
test('pixel map story routes are carved open and village river is blocked', () => {
  assert.match(game, /Carve readable authored route corridors/);
  assert.match(game, /x>=50&&x<=53&&y>=6&&y<=27/);
  assert.match(game, /y>=33&&y<=35&&x>3&&x<60/);
});

test('hybrid combat includes turn-based spirit trials sharing player resources', () => {
  for (const marker of ['function beginSpiritTrial(', 'function renderSpiritTrial(', 'function spiritTrialAction(', "data-trial=\"strike\"", "data-trial=\"technique\"", "data-trial=\"bond\"", 'game.inventory.ether--', 'game.flags[id]=true']) {
    assert.ok(game.includes(marker), 'missing spirit-trial behavior: ' + marker);
  }
  assert.match(game, /else if\(target\.id==='life'\|\|target\.id==='dreams'\|\|target\.id==='memory'\)\{beginSpiritTrial\(target\.id\)\}/);
});

test('world map menu presents a connected route chart rather than a region-only list', () => {
  assert.match(game, /ASTERIA · EXPLORER\\'S CHART/);
  assert.match(game, /world-map-frame/);
  assert.match(game, /stroke-dasharray/);
  assert.match(game, /New passages open as the story echoes are restored/);
});

test('original region-based ambient soundtrack is optional and respects saved settings', () => {
  for (const marker of ['function musicUpdate(dt)', 'const scales=[[392,440,523,587,659,587,523,440]', 'game.settings.music', "id=\"musicSetting\"", "musicUpdate(dt)"]) {
    assert.ok(game.includes(marker), 'missing ambient music behavior: ' + marker);
  }
  assert.match(game, /settings:\{sound:true,music:true,showHints:true,screenShake:true\}/);
});

test('Hollow King telegraphs aimed shots and escalates into a phase-two spread', () => {
  assert.match(game, /e\.windup=\.48/);
  assert.match(game, /e\.windupDirX=/);
  assert.match(game, /angles=e\.phase===2\?\[-\.2,0,\.2\]:\[0\]/);
  assert.match(game, /if\(e\.boss&&e\.windup>0\)/);
  assert.match(game, /const tangentX=-dy,tangentY=dx;dx=tangentX\*\.55\+dx\*\.45;dy=tangentY\*\.55\+dy\*\.45/);
});

test('Android app backgrounding saves progress and clears held touch input', () => {
  assert.match(game, /document\.addEventListener\('visibilitychange'/);
  assert.match(game, /if\(document\.hidden\)\{keys=\{\};stick\.x=0;stick\.y=0;attackHeld=false;tapTarget=null;if\(gameStarted\)save\(true\)/);
  assert.match(game, /addEventListener\('pagehide',\(\)=>\{if\(gameStarted\)save\(true\)\}\)/);
  assert.match(game, /else\{last=performance\.now\(\)\}/);
});

test('pixel actors include directional player poses and walking/idle animation', () => {
  for (const marker of ['const playerMoving=kind===\'player\'', 'direction===\'up\'', 'direction===\'left\'', 'direction===\'right\'', 'Math.floor(worldTime*10)%2', "kind==='slime'||kind==='wisp'"]) {
    assert.ok(game.includes(marker), 'missing sprite animation behavior: ' + marker);
  }
});

test('the active biome renderer uses handcrafted region landmarks and pixel actors', () => {
  for (const marker of ["function drawRegionLandmarks(", "r.kind==='village'||r.kind==='forest'", "r.kind==='cave'", "r.kind==='ruins'", "place(20,17,48,52", "place(41,9,66,72", "place(41,8,76,80", "place(35,8,82,86", "step=3", "sx-24+px*step,sy-39+yy*step+bob", "if(!game.dungeon)drawRegionLandmarks()"]) {
    assert.ok(game.includes(marker), 'missing visual upgrade: ' + marker);
  }
  assert.equal((game.match(/function drawWorld\(\)/g)||[]).length, 1, 'duplicate renderers must not shadow the active world art');
});

test('five optional Star Shrines provide permanent vitality, Ether and checkpoints', () => {
  for (const flag of ['shrine0:false','shrine1:false','shrine2:false','shrine3:false','shrine4:false']) {
    assert.ok(game.includes(flag), 'missing shrine save flag ' + flag);
  }
  assert.match(game, /Ancient Star Shrines are optional exploration rewards and durable checkpoints/);
  assert.match(game, /role:'shrine'/);
  assert.match(game, /player\.maxHp\+=8;player\.hp=player\.maxHp;game\.inventory\.ether\+\+/);
  assert.match(game, /game\.checkpoints?=\{region:player\.region,x:player\.x,y:player\.y\}/);
});

test('pause menu exposes equipment and spirit bond progression journals', () => {
  assert.match(game, /data-tab="equipment"/);
  assert.match(game, /data-tab="bonds"/);
  assert.match(game, /if\(tab==='equipment'\)/);
  assert.match(game, /if\(tab==='bonds'\)/);
  for (const label of ['Wayfarer Blade', 'Starwoven Guard', 'Life Echo', 'Dreams Echo', 'Memory Echo', 'Ancient Star Shrines']) {
    assert.ok(game.includes(label), 'missing progression entry ' + label);
  }
});

test('Star Shrines render as distinct animated landmarks rather than ordinary NPCs', () => {
  assert.match(game, /function drawStarShrine\(x,y,awakened\)/);
  assert.match(game, /n\.role==='shrine'\)drawStarShrine/);
  assert.match(game, /Star Shrine/);
  assert.match(game, /Math\.sin\(worldTime\*2\.8\)/);
});

test('each region renders its own ambient particles and soft environmental lighting', () => {
  assert.match(game, /function drawAtmosphere\(\)/);
  assert.match(game, /const kind=region\(\)\.kind,colors=/);
  for (const kind of ['village', 'forest', 'cave', 'ruins', 'astral']) {
    assert.ok(game.includes(kind), 'missing atmospheric region ' + kind);
  }
  assert.match(game, /createRadialGradient\(/);
  assert.match(game, /drawWorld\(\);drawAtmosphere\(\)/);
});

test('five regional treasure caches are discoverable, persistent and grant distinct supplies', () => {
  for (const flag of ['chest0:false','chest1:false','chest2:false','chest3:false','chest4:false']) {
    assert.ok(game.includes(flag), 'missing cache save flag ' + flag);
  }
  assert.match(game, /One tucked-away cache rewards exploration in every region/);
  assert.match(game, /role:'chest',index:r/);
  assert.match(game, /case'chest'/);
  assert.match(game, /const rewards=\[\{gold:45,potion:1,herb:1\}/);
  assert.match(game, /function drawTreasureChest\(/);
  assert.match(game, /n\.role==='chest'\)drawTreasureChest/);
});

test('refined pixel-art actors use normalized frames, layered palettes and animated details', () => {
  assert.match(game, /row=row\.padEnd\(16,'\.'\)\.slice\(0,16\)/);
  assert.match(game, /player:\{'1':'#263248','2':'#4775a8','3':'#8eb7d8'/);
  assert.match(game, /boss:\{'1':'#302746','2':'#87506f','3':'#d68c9e'/);
  assert.match(game, /ctx\.arc\(sx,sy-18,27,0,Math\.PI\*2\)/);
  assert.match(game, /ctx\.arc\(sx\+f\.x\*17,sy-9\+f\.y\*17,10/);
  assert.match(game, /if\(kind==='player'&&walkFrame&&index===13\)/);
});

test('five regions have distinct animated pixel landmarks in the world renderer', () => {
  assert.match(game, /function drawRegionLandmarks\(\)/);
  assert.match(game, /drawRegionLandmarks\(\);/);
  for (const marker of ["kind==='village'", "kind==='forest'", "kind==='cave'", "kind==='ruins'"]) {
    assert.ok(game.includes(marker), 'missing regional landmark ' + marker);
  }
  assert.match(game, /ctx\.ellipse\(x\+41,y\+47,34,40/);
  assert.match(game, /const orbit=worldTime\*1\.1/);
  assert.match(game, /ctx\.globalAlpha=\.35\+\.22\*Math\.sin\(worldTime\*2\.2\)/);
});

test('five optional Star Memories are unique, saved collectibles with lore and XP rewards', () => {
  for (const flag of ['lore0:false','lore1:false','lore2:false','lore3:false','lore4:false']) {
    assert.ok(game.includes(flag), 'missing Star Memory save flag ' + flag);
  }
  assert.match(game, /const loreSpots=\[/);
  assert.match(game, /case'lore'/);
  assert.match(game, /player\.xp\+=30/);
  assert.match(game, /function drawLoreStone\(x,y\)/);
  assert.match(game, /n\.role==='lore'\)drawLoreStone/);
  assert.match(game, /The Hollow King was once its guardian/);
});

test('Starfall Vault is a persistent optional dungeon with a return portal, sentinel and one-time reliquary', () => {
  assert.match(game, /dungeon:false,dungeonReturn:null/);
  assert.match(game, /vaultCleared:false,vaultCache:false/);
  assert.match(game, /if\(game\.dungeon\)\{for\(let y=0;y<MAP_H;y\+\+\)/);
  assert.match(game, /role:'vaultGate'/);
  assert.match(game, /role:'vaultExit'/);
  assert.match(game, /role:'vaultChest'/);
  assert.match(game, /vaultSentinel:true/);
  assert.match(game, /vaultSentinel:true,boss:true,phase:1,rangedCd:2\.8/);
  assert.match(game, /function defeat\(e\)\{if\(e\.boss&&!e\.vaultSentinel\)/);
  assert.match(game, /game\.flags\.vaultCleared=true/);
  assert.match(game, /game\.flags\.vaultCache=true/);
  assert.match(game, /Entered the Starfall Vault/);
  assert.match(game, /Returned to the Forgotten Kingdom/);
  assert.match(game, /function respawn\(\)\{game\.dungeon=false;game\.dungeonReturn=null/);
  assert.match(game, /if\(!game\.dungeon&&player\.region<4&&player\.x>/);
  assert.match(game, /if\(!game\.dungeon&&player\.region>0&&player\.x</);
  assert.match(game, /dungeonReturn:s\.dungeonReturn\|\|null/);
});

test('smith upgrades persist and weapon damage is not double-counted', () => {
  assert.match(game, /player\.attack\+=6;hud\(\);save\(true\)/);
  assert.match(game, /player\.defense\+=3;hud\(\);save\(true\)/);
  assert.match(game, /let dmg=player\.attack;/);
  assert.doesNotMatch(game, /let dmg=player\.attack\+\(game\.upgrades\.weapon\*6\)/);
  assert.match(game, /The Starfall Vault · Optional/);
});

test('refined animated pixel actors are actually used in the live world renderer', () => {
  assert.equal((game.match(/function draw\(\)/g)||[]).length,1,'there must be only one active world renderer');
  const drawStart = game.lastIndexOf('function draw(){');
  const draw = game.slice(drawStart, game.indexOf('function frame(', drawStart));
  assert.match(draw, /drawPixelActor\(player\.x,player\.y,'player'/);
  assert.match(draw, /drawPixelActor\(e\.x,e\.y,e\.boss\?'boss':e\.kind/);
  assert.match(draw, /drawPixelActor\(n\.x,n\.y,'npc'/);
  assert.match(draw, /drawVaultPortal\(n\.x,n\.y,true\)/);
  assert.match(draw, /if\(e\.boss&&e\.windup>0\)/);
  assert.match(game, /if\(game\.dungeon&&x%8===4&&y%7===3\)/);
  assert.match(game, /if\(player\.region<4&&!game\.dungeon\)/);
  assert.match(game, /if\(!game\.dungeon\)drawRegionLandmarks\(\)/);
});
