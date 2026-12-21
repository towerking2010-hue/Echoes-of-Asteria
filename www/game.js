(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
const TILE=32,MAP_W=64,MAP_H=44,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const regions=[
{name:'Dawn Village',subtitle:'A quiet place beneath a fading sky',ground:'#47745b',dark:'#28483e',accent:'#d7bd7b',kind:'village',music:'calm'},
{name:'Whispering Woods',subtitle:'The trees remember what people forget',ground:'#315e4b',dark:'#193d37',accent:'#8cc59a',kind:'forest',music:'wild'},
{name:'Crystal Caverns',subtitle:'A song sleeps inside the stone',ground:'#40547b',dark:'#222e50',accent:'#8be0ee',kind:'cave',music:'echo'},
{name:'Forgotten Kingdom',subtitle:'A kingdom erased from every map',ground:'#66566b',dark:'#342d49',accent:'#e0a8a9',kind:'ruins',music:'lost'},
{name:'Astral Sanctuary',subtitle:'Where the last star still remembers',ground:'#46528a',dark:'#22274f',accent:'#f5d991',kind:'astral',music:'final'}
];
const quests=[
{id:'rowan',title:'A World Without Stars',desc:'Speak with Elder Rowan in Dawn Village.',goal:1},
{id:'woods',title:'The First Echo: Life',desc:'Defeat the forest guardians and find the Life Echo.',goal:1},
{id:'caverns',title:'The Second Echo: Dreams',desc:'Reach the heart of the Crystal Caverns.',goal:1},
{id:'kingdom',title:'The Third Echo: Memory',desc:'Recover the memory sealed in the old kingdom.',goal:1},
{id:'sanctuary',title:'The Hollow King',desc:'Enter the Astral Sanctuary and end the silence.',goal:1},
{id:'ending',title:'Asteria Remembers',desc:'The seven spirits have returned.',goal:1},{id:'niaLantern',title:'A Little Light',desc:'Help Nia craft a star lantern: bring 3 crystal shards and 2 moonleaf.',goal:1}
];
const fresh=()=>({version:2,player:{x:25*TILE,y:26*TILE,hp:120,maxHp:120,level:1,xp:0,gold:0,attack:14,defense:0,region:0,facing:'down'},inventory:{potion:3,herb:0,crystal:0,moonleaf:0,ether:0},equipment:{weapon:0,armor:0},upgrades:{weapon:0,armor:0},flags:{rowan:false,arielle:false,life:false,dreams:false,memory:false,boss:false,ending:false,niaStarted:false,niaLantern:false,shrine0:false,shrine1:false,shrine2:false,shrine3:false,shrine4:false,lore0:false,lore1:false,lore2:false,lore3:false,lore4:false,chest0:false,chest1:false,chest2:false,chest3:false,chest4:false,vaultCleared:false,vaultCache:false},kills:{forest:0,cave:0,ruin:0},settings:{sound:true,music:true,showHints:true,screenShake:true},playTime:0,checkpoint:{region:0,x:25*TILE,y:26*TILE},dungeon:false,dungeonReturn:null});
let game=fresh(),player=game.player,cam={x:0,y:0},enemies=[],npcs=[],drops=[],hostileShots=[],particles=[],floating=[],keys={},stick={x:0,y:0},last=0,saveClock=0,menu=null,dialogue=null,toastTimer=0,shake=0,attackTimer=0,dodgeTimer=0,invulnerable=0,attackHeld=false,trial=null,joystickId=null,joyCenter={x:0,y:0},tapTarget=null,worldTime=0,gameStarted=false,companion={x:0,y:0};
let vw=innerWidth,vh=innerHeight,dpr=1;
function resize(){vw=innerWidth;vh=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(vw*dpr);canvas.height=Math.round(vh*dpr);canvas.style.width=vw+'px';canvas.style.height=vh+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();
let audioCtx=null;function sound(kind){if(!game.settings.sound)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{if(!audioCtx)audioCtx=new C();if(audioCtx.state==='suspended')audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain(),tones={sword:[240,.09,'sawtooth'],dodge:[520,.12,'sine'],echo:[660,.24,'triangle'],heal:[740,.18,'sine'],pickup:[880,.08,'sine']};const t=tones[kind]||tones.pickup;o.type=t[2];o.frequency.setValueAtTime(t[0],audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(80,t[0]*.62),audioCtx.currentTime+t[1]);g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.055,audioCtx.currentTime+.012);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+t[1]);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+t[1]+.02)}catch(e){}}
let musicClock=0,musicStep=0,musicRegion=-1;
function musicUpdate(dt){
 if(!gameStarted||!game.settings.music)return;
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 try{
  if(!audioCtx)audioCtx=new C();
  if(audioCtx.state==='suspended')audioCtx.resume();
  musicClock+=dt;
  const scales=[[392,440,523,587,659,587,523,440],[330,392,440,523,587,523,440,392],[294,349,440,494,587,494,440,349],[262,330,392,440,523,440,392,330],[220,262,330,392,494,392,330,262]];
  if(musicRegion!==player.region){musicRegion=player.region;musicStep=0;musicClock=.5}
  while(musicClock>=.52){
   musicClock-=.52;
   const seq=scales[player.region]||scales[0],hz=seq[musicStep%seq.length],now=audioCtx.currentTime;
   const o=audioCtx.createOscillator(),g=audioCtx.createGain();
   o.type='triangle';o.frequency.setValueAtTime(hz,now);
   g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(.018,now+.035);g.gain.exponentialRampToValueAtTime(.0001,now+.43);
   o.connect(g);g.connect(audioCtx.destination);o.start(now);o.stop(now+.45);
   if(musicStep%4===0){const pad=audioCtx.createOscillator(),pg=audioCtx.createGain();pad.type='sine';pad.frequency.setValueAtTime(hz/2,now);pg.gain.setValueAtTime(.0001,now);pg.gain.linearRampToValueAtTime(.009,now+.08);pg.gain.exponentialRampToValueAtTime(.0001,now+.72);pad.connect(pg);pg.connect(audioCtx.destination);pad.start(now);pad.stop(now+.74)}
   musicStep++;
  }
 }catch(e){}
}
function notify(msg){const el=$('toast');if(!el)return;el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
function say(title,lines,callback){dialogue={title,lines:Array.isArray(lines)?lines:[lines],index:0,callback};showDialogue()}
function showDialogue(){menu='dialogue';$('menu').classList.add('open');const d=dialogue;$('panel').innerHTML='<div class="dialogue-head"><small>ASTERIA CHRONICLES</small><h2></h2></div><p class="dialogue-copy"></p><div class="row"><span class="muted" id="dialogueCount"></span><button id="dialogueNext">Continue ›</button></div>';$('panel').querySelector('h2').textContent=d.title;$('panel').querySelector('.dialogue-copy').textContent=d.lines[d.index];$('dialogueCount').textContent=(d.index+1)+' / '+d.lines.length;$('dialogueNext').onclick=()=>{if(d.index<d.lines.length-1){d.index++;showDialogue()}else{const cb=d.callback;dialogue=null;closeMenu();if(cb)cb()}}}
function closeMenu(){if(menu==='trial'&&trial){trial=null;notify('You retreat from the spirit trial.')}menu=null;$('menu').classList.remove('open')}
function save(silent=false){try{game.player.x=player.x;game.player.y=player.y;localStorage.setItem('asteria-save-v2',JSON.stringify(game));localStorage.setItem('asteria-save',JSON.stringify(game));if(!silent)notify('Journey saved locally')}catch(e){if(!silent)notify('Could not save on this device')}}
function load(){try{let raw=localStorage.getItem('asteria-save-v2')||localStorage.getItem('asteria-save');if(!raw)return false;const s=JSON.parse(raw);if(!s||!s.player||!s.flags)return false;const d=fresh();game={...d,...s,player:{...d.player,...s.player},inventory:{...d.inventory,...s.inventory},equipment:{...d.equipment,...s.equipment},upgrades:{...d.upgrades,...s.upgrades},flags:{...d.flags,...s.flags},kills:{...d.kills,...s.kills},settings:{...d.settings,...s.settings},checkpoint:{...d.checkpoint,...s.checkpoint},dungeonReturn:s.dungeonReturn||null};player=game.player;return true}catch(e){return false}}
function region(){return regions[player.region]}
function isComplete(id){return !!game.flags[id]}
function questIndex(){if(!isComplete('rowan'))return 0;if(!isComplete('life'))return 1;if(!isComplete('dreams'))return 2;if(!isComplete('memory'))return 3;if(!isComplete('boss'))return 4;return 5}
function questText(){return quests[questIndex()]}
function hud(){if(!gameStarted)return;$('heroName').textContent='Wanderer · Lv '+player.level;$('hpbar').style.width=(100*player.hp/player.maxHp)+'%';$('xpbar').style.width=(100*player.xp/(player.level*65))+'%';$('gold').textContent='✦ '+player.gold+' · ◈ '+game.inventory.crystal;$('areaName').textContent=game.dungeon?'Starfall Vault':region().name;$('questText').textContent=questText().title;$('questDetail').textContent=questIndex()===1?'Defeat forest guardians: '+game.kills.forest+'/3, then find the Life Echo.':questIndex()===2?'Defeat crystal guardians: '+game.kills.cave+'/4, then find the Dreams Echo.':questIndex()===3?'Defeat kingdom sentinels: '+game.kills.ruin+'/5, then find the Memory Echo.':questIndex()===4?'Enter the Astral Sanctuary and defeat the Hollow King.':questIndex()===5?'The echoes have returned. Speak with Arielle.':questText().desc;$('levelText').textContent='LV '+player.level}
function makeMap(){const map=[];if(game.dungeon){for(let y=0;y<MAP_H;y++){const row=[];for(let x=0;x<MAP_W;x++){let blocked=x===0||y===0||x===MAP_W-1||y===MAP_H-1;if((y===14||y===29)&&!((x>=8&&x<=12)||(x>=30&&x<=34)||(x>=51&&x<=55)))blocked=true;if((x===20||x===42)&&!(y>=20&&y<=24))blocked=true;if((x===8||x===55)&&(y===7||y===36))blocked=true;row.push({blocked,decor:Math.abs(Math.sin(x*19.7+y*31.1))})}map.push(row)}return map}for(let y=0;y<MAP_H;y++){const row=[];for(let x=0;x<MAP_W;x++){const edge=x===0||y===0||x===MAP_W-1||y===MAP_H-1;let blocked=edge;let decor=(Math.sin(x*12.989+y*78.233)*43758.5453)%1;if(player.region===0){blocked=blocked||((x===13||x===14)&&y>5&&y<17)||((x===43||x===44)&&y>20&&y<37)}else if(player.region===1){blocked=blocked||((x%13===0)&&y>3&&y<MAP_H-4&&x!==26)||((y===9||y===10)&&x>4&&x<20)}else if(player.region===2){blocked=blocked||((x%12===0)&&y>3&&y<MAP_H-4)||((y%11===0)&&x>6&&x<MAP_W-6)}else if(player.region===3){blocked=blocked||((x%10===0)&&y>4&&y<MAP_H-4)||((y===15||y===16)&&x>15&&x<48)}else{blocked=blocked||((x%14===0)&&y>4&&y<MAP_H-4)}
// Carve readable authored route corridors to each region's story landmark.
if(player.region===0){
 if((y>=24&&y<=27&&x>=4&&x<=58)||(x>=26&&x<=29&&y>=7&&y<=37))blocked=false;
 if((y>=33&&y<=35&&x>3&&x<60)||(x>=5&&x<=7&&y>5&&y<37))blocked=true;
 if((x>=8&&x<=10&&y>=9&&y<=11)||(x>=34&&x<=36&&y>=9&&y<=11)||(x>=12&&x<=14&&y>=29&&y<=31))blocked=true;
}else if(player.region===1){
 if((y>=24&&y<=27&&x>=3&&x<=55)||(x>=50&&x<=53&&y>=6&&y<=27))blocked=false;
}else if(player.region===2){
 if((y>=24&&y<=27&&x>=3&&x<=55)||(x>=50&&x<=53&&y>=6&&y<=27))blocked=false;
}else if(player.region===3){
 if((y>=24&&y<=27&&x>=3&&x<=55)||(x>=50&&x<=53&&y>=6&&y<=27))blocked=false;
}else{
 if((y>=24&&y<=27&&x>=3&&x<=55)||(x>=43&&x<=50&&y>=18&&y<=24))blocked=false;
}
row.push({blocked,decor})}map.push(row)}return map}
let map=makeMap();
function solidAt(x,y){const tx=Math.floor(x/TILE),ty=Math.floor(y/TILE);return !map[ty]||!map[ty][tx]||map[ty][tx].blocked}
function canMove(x,y){const r=10;return !solidAt(x-r,y-r)&&!solidAt(x+r,y-r)&&!solidAt(x-r,y+r)&&!solidAt(x+r,y+r)}
function spawnWorld(){enemies=[];npcs=[];drops=[];hostileShots=[];const r=player.region;
if(game.dungeon){npcs.push({id:'vault-exit',name:'Return Portal',x:5*TILE,y:22*TILE,color:'#b9c9ff',role:'vaultExit'});if(!game.flags.vaultCache)npcs.push({id:'vault-cache',name:'Starfall Reliquary',x:56*TILE,y:22*TILE,color:'#f3d58a',role:'vaultChest'});for(const [kind,x,y] of [['wraith',15,8],['knight',30,8],['wisp',49,8],['golem',29,35],['wraith',49,35]])spawnEnemy(kind,x,y);if(!game.flags.vaultCleared)enemies.push({id:'vault-sentinel',kind:'knight',x:48*TILE,y:22*TILE,hp:460,maxHp:460,speed:39,damage:23,color:'#d9b7e9',attackCd:1.1,hit:0,vaultSentinel:true,boss:true,phase:1,rangedCd:2.8});return}

// Ancient Star Shrines are optional exploration rewards and durable checkpoints.
npcs.push({id:'shrine-'+r,index:r,name:'Star Shrine',x:(18+r*7)*TILE,y:25*TILE,color:'#f3d58a',role:'shrine'});
const loreSpots=[{x:48,y:25},{x:52,y:21},{x:52,y:21},{x:52,y:21},{x:40,y:20}];const lore=loreSpots[r];if(!game.flags['lore'+r])npcs.push({id:'lore-'+r,index:r,name:'Star Memory',x:lore.x*TILE,y:lore.y*TILE,color:'#c4d9f2',role:'lore'});
if(r===0){npcs.push({id:'rowan',name:'Elder Rowan',x:29*TILE,y:22*TILE,color:'#d7c3a0',role:'elder'},...(game.flags.arielle?[]:[{id:'arielle',name:'Arielle',x:24*TILE,y:20*TILE,color:'#8bd9e7',role:'companion'}]),{id:'smith',name:'Kael the Smith',x:35*TILE,y:25*TILE,color:'#d58b63',role:'smith'},{id:'herbalist',name:'Mira the Herbalist',x:17*TILE,y:27*TILE,color:'#a7d58a',role:'herbalist'},{id:'child',name:'Little Nia',x:40*TILE,y:18*TILE,color:'#e6b3cf',role:'child'})}
else if(r===1){for(let i=0;i<8;i++)spawnEnemy('slime',9+(i*7)%44,8+(i*9)%27);if(!isComplete('life'))npcs.push({id:'life',name:'Spirit of Life',x:52*TILE,y:7*TILE,color:'#c6f4d2',role:'echo'})}
else if(r===2){for(let i=0;i<9;i++)spawnEnemy(i%3===0?'golem':'wisp',8+(i*11)%46,7+(i*7)%29);if(!isComplete('dreams'))npcs.push({id:'dreams',name:'Spirit of Dreams',x:52*TILE,y:7*TILE,color:'#9ceafa',role:'echo'})}
else if(r===3){for(let i=0;i<10;i++)spawnEnemy(i%3===0?'knight':'wraith',8+(i*9)%47,7+(i*8)%28);if(!isComplete('memory'))npcs.push({id:'memory',name:'Spirit of Memory',x:52*TILE,y:7*TILE,color:'#f2c4f5',role:'echo'});npcs.push({id:'vault-gate',name:'Starfall Vault',x:15*TILE,y:25*TILE,color:'#b9c9ff',role:'vaultGate'})}
else{if(!isComplete('boss')){enemies.push({id:'hollow-king',kind:'boss',x:47*TILE,y:21*TILE,hp:950,maxHp:950,speed:43,damage:24,attackCd:1.4,rangedCd:2.2,phase:1,boss:true})}else npcs.push({id:'arielle-end',name:'Arielle',x:46*TILE,y:20*TILE,color:'#8bd9e7',role:'ending'})}
 // One tucked-away cache rewards exploration in every region.
 const cacheSpots=[{x:39,y:17},{x:42,y:15},{x:40,y:17},{x:42,y:17},{x:39,y:17}],spot=cacheSpots[r];
 if(!game.flags['chest'+r])npcs.push({id:'cache-'+r,name:'Forgotten Cache',x:spot.x*TILE,y:spot.y*TILE,color:'#d9b56e',role:'chest',index:r});
}
function spawnEnemy(kind,x,y){let px=x*TILE,py=y*TILE,tries=0;while(!canMove(px,py)&&tries++<100){px+=TILE;if(px>(MAP_W-3)*TILE){px=4*TILE;py+=TILE}}const data={slime:[48,34,7,'#83b58a'],wisp:[58,46,10,'#7fd6e5'],golem:[130,24,17,'#8c9bc2'],wraith:[105,52,16,'#bb8bb9'],knight:[165,30,21,'#b78e8e']}[kind];enemies.push({id:kind+'-'+x+'-'+y,kind,x:px,y:py,hp:data[0],maxHp:data[0],speed:data[1],damage:data[2],color:data[3],attackCd:Math.random(),hit:0})}
function changeRegion(n,entry){player.region=clamp(n,0,4);const pos=entry||{x:5*TILE,y:26*TILE};player.x=pos.x;player.y=pos.y;companion.x=player.x-28;companion.y=player.y+12;game.checkpoint={region:player.region,x:player.x,y:player.y};map=makeMap();spawnWorld();hud();save(true);notify(region().name)}
function exitEast(){if(player.region===0&&!isComplete('rowan')){player.x=(MAP_W-3)*TILE;notify('Elder Rowan needs to speak with you first');return}if(player.region===1&&!isComplete('life')){player.x=(MAP_W-3)*TILE;notify('The Life Echo is still hidden in the woods');return}if(player.region===2&&!isComplete('dreams')){player.x=(MAP_W-3)*TILE;notify('The Dreams Echo is still sealed');return}if(player.region===3&&!isComplete('memory')){player.x=(MAP_W-3)*TILE;notify('The Memory Echo is still sealed');return}if(player.region<4)changeRegion(player.region+1,{x:2*TILE,y:26*TILE});}
function interact(){const target=[...npcs,...(game.flags.arielle?[{id:'arielle-follow',name:'Arielle',x:companion.x,y:companion.y,role:'companion'}]:[]),...enemies].sort((a,b)=>dist(a,player)-dist(b,player))[0];if(!target||dist(target,player)>TILE*2.5){notify('There is no one close enough');return}if(target.kind||target.boss){doAttack();return}switch(target.role){
case'elder':if(!isComplete('rowan')){game.flags.rowan=true;game.flags.arielle=true;companion.x=player.x-28;companion.y=player.y+12;game.checkpoint={region:0,x:player.x,y:player.y};say('Elder Rowan',['The stars are disappearing, Wanderer. One by one, the seven spirits have fallen silent.','Three echoes remain in the lands beyond our village: Life, Dreams and Memory. Find them, and the path to the Astral Sanctuary will open.','Arielle knows the old paths. Take her light with you.'],()=>{spawnWorld();hud();save();notify('New quest: The First Echo')})}else say('Elder Rowan',['The village still sees the stars in its dreams. Keep going, Wanderer. Asteria is counting on you.']);break;
case'companion':say('Arielle',['I do not remember where I came from. But when I stand near you, the stars feel a little less far away.','I will walk beside you, even if my memories never return.']);break;case'vaultGate':say('The Starfall Vault',['A sealed observatory lies beneath the old kingdom. Its sentinel guards a reliquary said to hold the first smiths’ star-forged pattern.','The way back will remain open. Step through when you are ready.'],()=>{game.dungeonReturn={region:player.region,x:player.x,y:player.y};game.dungeon=true;player.x=5*TILE;player.y=22*TILE;map=makeMap();spawnWorld();hud();save(true);notify('Entered the Starfall Vault')});break;
case'vaultExit':say('Return Portal',['The old portal still remembers the path to the Forgotten Kingdom.'],()=>{game.dungeon=false;const p=game.dungeonReturn||{region:3,x:15*TILE,y:25*TILE};player.region=p.region;player.x=p.x;player.y=p.y;game.dungeonReturn=null;map=makeMap();spawnWorld();hud();save(true);notify('Returned to the Forgotten Kingdom')});break;
case'vaultChest':if(!game.flags.vaultCleared){say('Starfall Reliquary',['The reliquary is bound by the sentinel’s oath. Defeat the guardian before claiming its treasure.'])}else if(game.flags.vaultCache){say('Starfall Reliquary',['The vault’s star-forged pattern has already been claimed. Its light remains.'])}else{game.flags.vaultCache=true;player.gold+=250;player.xp+=260;game.inventory.crystal+=5;game.inventory.ether+=2;game.inventory.potion+=3;levelUp();say('The First Smith’s Pattern',['Inside rests a star-forged design and a cache of supplies: 250 gold, five crystals, two Ether and three potions.','The pattern is not a weapon. It is a promise that the old craft can be learned again.'],()=>{hud();save();notify('Starfall Vault cleared · legendary cache claimed')});hud()}break;

case'chest':{const flag='chest'+target.index;if(game.flags[flag]){say('Forgotten Cache',['The old wooden chest is empty now, but its little star emblem still glimmers.']);break}game.flags[flag]=true;const rewards=[{gold:45,potion:1,herb:1},{gold:60,moonleaf:2,potion:1},{gold:75,crystal:2,ether:1},{gold:90,crystal:1,moonleaf:1,potion:2},{gold:120,ether:2,potion:2}][target.index];player.gold+=rewards.gold;for(const [item,count] of Object.entries(rewards))if(item!=='gold')game.inventory[item]=(game.inventory[item]||0)+count;player.xp+=35;levelUp();say('A Forgotten Cache',['Inside you find '+rewards.gold+' gold and supplies left by a traveler who never returned.','A tiny star is carved into the lid. Someone wanted this gift to be found.'],()=>{hud();save();notify('Hidden cache found · supplies added')});hud();break}
 case'shrine':{const flag='shrine'+target.index;if(game.flags[flag]){say('Ancient Star Shrine',['The old light is quiet now, but its warmth remains with you.']);break}game.flags[flag]=true;game.checkpoint={region:player.region,x:player.x,y:player.y};player.maxHp+=8;player.hp=player.maxHp;game.inventory.ether++;player.xp+=45;levelUp();say('A Star Remembers',['A forgotten star answers your touch. Your vitality grows, your wounds are mended, and one Ether gathers in your pack.','This shrine will remember you. If you fall, you will awaken here.'],()=>{save();notify('Star Shrine awakened · +8 max HP · +1 Ether')});hud();break}
case'lore':{const flag='lore'+target.index;const memories=[['Before the first star faded, the village bells rang at dawn. Their sound carried farther than the river.','Arielle once stood here and listened. She smiled, though no one knew why.'],['The old grove grew from a seed carried by the first spirit of Life.','Every leaf remembers the sunlight, even when the sky forgets.'],['The crystals do not make music. They remember every song ever sung beneath the mountain.','The first spirit of Dreams hid a lullaby inside the deepest blue shard.'],['The kingdom did not fall in a single night. Its people slowly stopped telling one another their stories.','Memory is a bridge. When no one crosses it, even stone begins to crumble.'],['The sanctuary was built to keep one star safe, not to keep the world out.','The Hollow King was once its guardian. Silence became his prison, then his crown.']];if(game.flags[flag]){say('Star Memory',['The stone is quiet now. Its story has already found a place in your heart.']);break}game.flags[flag]=true;player.xp+=30;levelUp();say('A Memory in Stone',memories[target.index],()=>{hud();save();notify('Star Memory recovered · +30 XP')});hud();break}
case'smith':openShop('smith');break;
case'herbalist':openShop('herbalist');break;
case'child':
if(game.flags.niaLantern){say('Little Nia',['My lantern still shines. I can see the stars again when I close my eyes. Thank you, Wanderer.'])}
else if(!game.flags.niaStarted){game.flags.niaStarted=true;say('Little Nia',['The old stars used to shine through a crystal lantern my grandmother made.','Could you bring me three crystal shards and two moonleaf? I want to make a new lantern so the stars can find our village again.'],()=>{save();notify('Side quest added: A Little Light')})}
else if(game.inventory.crystal<3||game.inventory.moonleaf<2){say('Little Nia',['I still need three crystal shards and two moonleaf. The caverns sparkle with crystals, and the woods are full of moonleaf.','I know it is a long journey. I will keep the candle in my window until you return.'])}
else{game.inventory.crystal-=3;game.inventory.moonleaf-=2;game.inventory.ether++;game.inventory.potion+=2;player.gold+=100;game.flags.niaLantern=true;say('Little Nia',['You brought them! The lantern is brighter than I remembered.','Look—the first little star is shining above the rooftops! Please take these supplies. You will need them on the road.'],()=>{hud();save();notify('Side quest complete · +100 gold · +2 potions · +1 Ether')});hud()}
break;
case'echo':
if(target.id==='life'&&player.region===1&&game.kills.forest<3){say('The Spirit of Life',['The forest guardians still cling to the fading light. Defeat at least three of them, then return to me.'])}
else if(target.id==='dreams'&&game.kills.cave<4){say('The Spirit of Dreams',['The crystal guardians must be quieted. Defeat at least four creatures in the caverns, then return.'])}
else if(target.id==='memory'&&game.kills.ruin<5){say('The Spirit of Memory',['The old kingdom is still guarded. Defeat at least five of its sentinels, then I can restore the echo.'])}
else if(target.id==='life'||target.id==='dreams'||target.id==='memory'){beginSpiritTrial(target.id)}
break;
case'ending':if(!isComplete('ending')){game.flags.ending=true;say('Arielle — The Last Memory',['The seven spirits are home. I remember now. I was the keeper of the first star, and I forgot myself so the world could survive.','You gave me back my name. Thank you, Wanderer. When the night comes, look up. I will always be there.','THE END — Asteria remembers.'],()=>{hud();save()})}else say('Arielle',['The stars are not so lonely anymore.']);break;
}}
function finishEcho(name,lines){say('Echo Restored: '+name,lines,()=>{player.region<3?notify('The next path is open'):notify('The Astral Sanctuary awaits');hud();save();spawnWorld()});hud();levelUp()}
function openShop(type){menu=type;const p=$('panel');$('menu').classList.add('open');if(type==='smith'){p.innerHTML='<small>VILLAGE FORGE</small><h2>Kael the Smith</h2><p>Strengthen your equipment with the crystal shards you find on your journey.</p><div class="item">Weapon upgrade · +6 attack<br><b>Cost: 4 crystals + 80 gold</b></div><div class="item">Armor upgrade · +3 defense<br><b>Cost: 4 crystals + 80 gold</b></div><p><button id="buyWeapon">Upgrade weapon</button><button id="buyArmor">Upgrade armor</button><button id="shopClose">Leave</button></p>';$('buyWeapon').onclick=()=>{if(game.inventory.crystal>=4&&player.gold>=80){game.inventory.crystal-=4;player.gold-=80;game.upgrades.weapon++;player.attack+=6;hud();save(true);notify('Weapon upgraded!')}else notify('You need 4 crystals and 80 gold')};$('buyArmor').onclick=()=>{if(game.inventory.crystal>=4&&player.gold>=80){game.inventory.crystal-=4;player.gold-=80;game.upgrades.armor++;player.defense+=3;hud();save(true);notify('Armor upgraded!')}else notify('You need 4 crystals and 80 gold')}}
else{p.innerHTML='<small>HERBALIST HUT</small><h2>Mira the Herbalist</h2><p>Turn gathered plants into useful medicine.</p><div class="item">Potion · restores 55 HP<br><b>Cost: 2 moonleaf + 15 gold</b></div><p><button id="buyPotion">Brew potion</button><button id="shopClose">Leave</button></p>';$('buyPotion').onclick=()=>{if(game.inventory.moonleaf>=2&&player.gold>=15){game.inventory.moonleaf-=2;player.gold-=15;game.inventory.potion++;notify('Potion brewed')}else notify('You need 2 moonleaf and 15 gold')}}$('shopClose').onclick=()=>{closeMenu();save();hud()}}
function addDrop(x,y,type,count){drops.push({x,y,type,count,phase:Math.random()*6})}
function defeat(e){if(e.boss&&!e.vaultSentinel){game.flags.boss=true;player.gold+=300;player.xp+=500;game.checkpoint={region:4,x:player.x,y:player.y};say('The Hollow King Falls',['The Hollow King breaks apart into a thousand quiet stars.','Across Asteria, windows open. People remember songs they had forgotten. Somewhere, a child laughs at the first sunrise in years.'],()=>{spawnWorld();hud();save()});return}if(e.vaultSentinel){game.flags.vaultCleared=true;player.xp+=180;player.gold+=120;notify('Vault Sentinel defeated · reliquary unlocked')}const reward=Math.floor(7+Math.random()*12);player.gold+=reward;player.xp+=e.kind==='golem'||e.kind==='knight'?35:22;if(Math.random()<.34)addDrop(e.x,e.y,'herb',1);if(Math.random()<.22)addDrop(e.x+8,e.y,'crystal',1);if(Math.random()<.12)addDrop(e.x-8,e.y,'potion',1);if(player.region===1)game.kills.forest++;if(player.region===2)game.kills.cave++;if(player.region===3)game.kills.ruin++;floating.push({x:e.x,y:e.y-18,text:'+'+reward+' gold',life:1});}
function doAttack(){if(attackTimer>0)return;attackTimer=.32;sound('sword');const reach=player.attack*0+76;let hits=0;for(const e of enemies){const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy),dot=(dx*face().x+dy*face().y)/(d||1);if(d<reach&&dot>-.05){let dmg=player.attack;if(e.boss&&e.phase===2)dmg=Math.ceil(dmg*.8);e.hp-=dmg;e.hit=.2;hits++;particles.push({x:e.x,y:e.y,color:'#f8d58c',life:.35,max:.35,kind:'spark'});if(e.hp<=0)defeat(e)}}enemies=enemies.filter(e=>e.hp>0);levelUp();if(hits){if(game.settings.screenShake)shake=4;notify(hits>1?'A clean sweep!':'Hit!')}hud()}
function face(){const f=player.facing;return f==='up'?{x:0,y:-1}:f==='down'?{x:0,y:1}:f==='left'?{x:-1,y:0}:{x:1,y:0}}
function useEcho(){if(game.inventory.ether<=0){notify('Recover a story Echo first');return}game.inventory.ether--;sound('echo');particles.push({x:player.x,y:player.y,color:'#b7eaff',life:.7,max:.7,kind:'burst',r:8});let hit=0;for(const e of enemies){if(dist(e,player)<170){e.hp-=110;hit++;if(e.hp<=0)defeat(e)}}enemies=enemies.filter(e=>e.hp>0);levelUp();notify('ECHO BURST · '+hit+' targets');hud()}
function dodge(){if(dodgeTimer>0)return;dodgeTimer=.38;sound('dodge');invulnerable=.58;const f=face();const nx=clamp(player.x+f.x*115,20,MAP_W*TILE-20),ny=clamp(player.y+f.y*115,20,MAP_H*TILE-20);if(canMove(nx,ny)){player.x=nx;player.y=ny}particles.push({x:player.x,y:player.y,color:'#b7eaff',life:.3,max:.3,kind:'after'});}
function usePotion(){if(game.inventory.potion<1){notify('No potions left');return}if(player.hp===player.maxHp){notify('Your health is already full');return}game.inventory.potion--;sound('heal');const healed=Math.min(55,player.maxHp-player.hp);player.hp+=healed;notify('Recovered '+healed+' HP');hud();save(true)}
function levelUp(){while(player.xp>=player.level*65){player.xp-=player.level*65;player.level++;player.maxHp+=14;player.hp=player.maxHp;player.attack+=2;notify('LEVEL UP · '+player.level)}hud()}
function collect(){for(let i=drops.length-1;i>=0;i--){const d=drops[i];if(dist(d,player)<24){if(d.type==='herb')game.inventory.moonleaf+=d.count;if(d.type==='crystal')game.inventory.crystal+=d.count;if(d.type==='potion')game.inventory.potion+=d.count;floating.push({x:d.x,y:d.y-12,text:'+'+d.count+' '+d.type,life:1});drops.splice(i,1);sound('pickup');hud()}}}
function enemyUpdate(dt){for(const e of enemies){const d=dist(e,player);e.hit=Math.max(0,e.hit-dt);e.attackCd-=dt;if(e.boss){e.rangedCd=(e.rangedCd??2)-dt;if(d<330&&e.rangedCd<=0&&!(e.windup>0)){const len=d||1;e.windup=.48;e.windupDirX=(player.x-e.x)/len;e.windupDirY=(player.y-e.y)/len;e.rangedCd=e.phase===2?1.65:2.35}if(e.windup>0){e.windup=Math.max(0,e.windup-dt);if(e.windup===0){const dx=e.windupDirX??0,dy=e.windupDirY??1,angles=e.phase===2?[-.2,0,.2]:[0];for(const angle of angles){const c=Math.cos(angle),sn=Math.sin(angle);hostileShots.push({x:e.x,y:e.y,vx:(dx*c-dy*sn)*(e.phase===2?215:185),vy:(dx*sn+dy*c)*(e.phase===2?215:185),life:3,damage:e.phase===2?21:18})}sound('echo')}}}if(d<360&&d>22){let dx=(player.x-e.x)/(d||1),dy=(player.y-e.y)/(d||1);if(e.boss&&e.phase===2){const tangentX=-dy,tangentY=dx;dx=tangentX*.55+dx*.45;dy=tangentY*.55+dy*.45;const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len}const nx=e.x+dx*e.speed*dt,ny=e.y+dy*e.speed*dt;if(canMove(nx,e.y))e.x=nx;if(canMove(e.x,ny))e.y=ny}if(d<31&&e.attackCd<=0&&invulnerable<=0){let dmg=Math.max(2,e.damage-player.defense);player.hp-=dmg;e.attackCd=e.boss?1.15:1.05;invulnerable=.48;floating.push({x:player.x,y:player.y-20,text:'-'+dmg,life:.9,red:true});if(game.settings.screenShake)shake=7;if(player.hp<=0)respawn()}if(e.boss&&e.hp<e.maxHp*.48&&e.phase===1){e.phase=2;e.speed=68;e.damage=29;e.windup=0;say('The Hollow King Awakens',['You have returned the echoes… but I am the silence between them.']);}}}
function respawn(){game.dungeon=false;game.dungeonReturn=null;player.hp=player.maxHp;player.region=game.checkpoint.region;player.x=game.checkpoint.x;player.y=game.checkpoint.y;map=makeMap();spawnWorld();notify('You awaken at your last sanctuary. Some gold was lost.');player.gold=Math.max(0,player.gold-25);invulnerable=1.5;save(true)}
function updateHostileShots(dt){for(let i=hostileShots.length-1;i>=0;i--){const shot=hostileShots[i];shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;if(shot.life<=0||solidAt(shot.x,shot.y)){hostileShots.splice(i,1);continue}if(dist(shot,player)<17&&invulnerable<=0){const dmg=Math.max(3,shot.damage-player.defense);player.hp-=dmg;invulnerable=.62;floating.push({x:player.x,y:player.y-20,text:'-'+dmg,life:.9,red:true});if(game.settings.screenShake)shake=6;hostileShots.splice(i,1);if(player.hp<=0)respawn()}}}
function update(dt){if(!gameStarted||menu||dialogue)return;worldTime+=dt;game.playTime+=dt;const v={x:stick.x,y:stick.y};if(keys.arrowup||keys.w)v.y-=1;if(keys.arrowdown||keys.s)v.y+=1;if(keys.arrowleft||keys.a)v.x-=1;if(keys.arrowright||keys.d)v.x+=1;let len=Math.hypot(v.x,v.y);if(len>1){v.x/=len;v.y/=len;len=1}if(tapTarget){const dx=tapTarget.x-player.x,dy=tapTarget.y-player.y,d=Math.hypot(dx,dy);if(d>13){v.x=dx/d;v.y=dy/d;len=1}else tapTarget=null}
if(len>.06){const speed=dodgeTimer>0?390:165;const nx=player.x+v.x*speed*dt,ny=player.y+v.y*speed*dt;if(canMove(nx,player.y))player.x=nx;if(canMove(player.x,ny))player.y=ny;if(Math.abs(v.x)>Math.abs(v.y))player.facing=v.x>0?'right':'left';else player.facing=v.y>0?'down':'up'}
if(game.flags.arielle){const cd=Math.hypot(player.x-companion.x,player.y-companion.y);if(cd>42){const dx=(player.x-companion.x)/(cd||1),dy=(player.y-companion.y)/(cd||1),cx=companion.x+dx*125*dt,cy=companion.y+dy*125*dt;if(canMove(cx,companion.y))companion.x=cx;if(canMove(companion.x,cy))companion.y=cy}}attackTimer=Math.max(0,attackTimer-dt);dodgeTimer=Math.max(0,dodgeTimer-dt);invulnerable=Math.max(0,invulnerable-dt);enemyUpdate(dt);updateHostileShots(dt);collect();for(const p of particles){p.life-=dt;if(p.kind==='burst')p.r=(p.r||8)+280*dt}particles=particles.filter(p=>p.life>0);for(const f of floating){f.life-=dt;f.y-=22*dt}floating=floating.filter(f=>f.life>0);
if(!game.dungeon&&player.region<4&&player.x>(MAP_W-2)*TILE){exitEast();}if(!game.dungeon&&player.region>0&&player.x<2*TILE){changeRegion(player.region-1,{x:(MAP_W-3)*TILE,y:26*TILE})}
saveClock+=dt;if(saveClock>35){saveClock=0;save(true)}}
function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function drawWorld(){
 const r=region();
 ctx.fillStyle=game.dungeon?'#171d3b':r.dark;ctx.fillRect(0,0,vw,vh);
 cam.x=clamp(player.x-vw/2,0,MAP_W*TILE-vw);
 cam.y=clamp(player.y-vh/2,0,MAP_H*TILE-vh);
 const x0=Math.floor(cam.x/TILE),y0=Math.floor(cam.y/TILE);
 const x1=Math.ceil((cam.x+vw)/TILE)+1,y1=Math.ceil((cam.y+vh)/TILE)+1;
 const hash=(x,y)=>Math.abs(Math.sin(x*127.1+y*311.7)*43758.5453)%1;
 const isPath=(x,y)=>{
  if(game.dungeon)return false;
  if(player.region===0)return (y>=24&&y<=27&&x>=4&&x<=58)||(x>=26&&x<=29&&y>=7&&y<=37);
  if(player.region===4)return (y>=24&&y<=27&&x>=3&&x<=55)||(x>=43&&x<=50&&y>=18&&y<=24);
  return (y>=24&&y<=27&&x>=3&&x<=55)||(x>=50&&x<=53&&y>=6&&y<=27);
 };
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const t=map[y]?.[x];if(!t)continue;
  const sx=Math.floor(x*TILE-cam.x),sy=Math.floor(y*TILE-cam.y),seed=hash(x,y);
  const path=isPath(x,y);
  if(t.blocked){
   if(game.dungeon){
    ctx.fillStyle='#151b38';ctx.fillRect(sx,sy,TILE+1,TILE+1);
    ctx.fillStyle='#303b63';ctx.fillRect(sx+2,sy+2,28,27);
    ctx.fillStyle='#7182a4';ctx.fillRect(sx+3,sy+2,25,3);
    ctx.fillStyle='#20294b';ctx.fillRect(sx+4,sy+7,24,19);
    if(seed>.48){ctx.fillStyle='#8ea4d0';ctx.fillRect(sx+7,sy+8,3,2);ctx.fillRect(sx+22,sy+22,4,2)}
   }else if(r.kind==='village'||r.kind==='forest'){
    // Layered, stepped tree canopy with a dark pixel outline and warm highlights.
    ctx.fillStyle='#142c2b';ctx.fillRect(sx+5,sy+11,23,19);
    ctx.fillRect(sx+9,sy+5,15,24);ctx.fillRect(sx+12,sy+1,9,13);
    ctx.fillStyle=r.kind==='forest'?'#1b4939':'#28513b';
    ctx.fillRect(sx+3,sy+10,26,15);ctx.fillRect(sx+7,sy+5,19,18);
    ctx.fillStyle=r.kind==='forest'?'#347653':'#3e7950';
    ctx.fillRect(sx+7,sy+8,19,13);ctx.fillRect(sx+11,sy+3,12,13);
    ctx.fillStyle=r.kind==='forest'?'#70a96c':'#83ad70';
    ctx.fillRect(sx+9,sy+7,6,4);ctx.fillRect(sx+19,sy+12,5,3);
    ctx.fillStyle='#b3c982';if(seed>.42)ctx.fillRect(sx+17,sy+5,3,2);
    ctx.fillStyle='#604a38';ctx.fillRect(sx+14,sy+24,5,8);
    ctx.fillStyle='#182f2c';ctx.fillRect(sx+12,sy+30,9,2);
   }else if(r.kind==='cave'){
    ctx.fillStyle='#1e2945';ctx.fillRect(sx+3,sy+5,27,26);
    ctx.fillStyle='#344767';ctx.fillRect(sx+6,sy+3,20,26);
    ctx.fillStyle='#647f9d';ctx.fillRect(sx+9,sy+1,14,19);
    ctx.fillStyle='#a6d9e4';ctx.fillRect(sx+12,sy+4,4,12);
    ctx.fillStyle='#d7f5f0';ctx.fillRect(sx+13,sy+5,2,7);
    ctx.fillStyle='#283750';ctx.fillRect(sx+7,sy+24,19,5);
   }else if(r.kind==='ruins'){
    ctx.fillStyle='#29263d';ctx.fillRect(sx+3,sy+3,27,28);
    ctx.fillStyle='#5b526a';ctx.fillRect(sx+6,sy+2,20,25);
    ctx.fillStyle='#a08d91';ctx.fillRect(sx+6,sy+2,20,4);
    ctx.fillStyle='#746b7c';ctx.fillRect(sx+9,sy+8,14,18);
    ctx.fillStyle='#bda7a5';ctx.fillRect(sx+11,sy+8,4,5);
    ctx.fillStyle='#343248';ctx.fillRect(sx+18,sy+15,5,12);
    if(seed>.5){ctx.fillStyle='#d8b6a9';ctx.fillRect(sx+4,sy+27,5,3)}
   }else{
    ctx.fillStyle='#252b55';ctx.fillRect(sx+3,sy+4,27,27);
    ctx.fillStyle='#4a5686';ctx.fillRect(sx+6,sy+2,21,24);
    ctx.fillStyle='#8297c7';ctx.fillRect(sx+9,sy+4,15,17);
    ctx.fillStyle='#d6e7ef';ctx.fillRect(sx+13,sy+7,6,12);
    ctx.fillStyle='#fff0b7';ctx.fillRect(sx+15,sy+9,2,7);
    ctx.fillStyle='#36436f';ctx.fillRect(sx+8,sy+25,18,4);
   }
  }else{
   const base=game.dungeon?'#343b66':path?(r.kind==='village'?'#9a805b':r.kind==='forest'?'#63745a':r.kind==='cave'?'#58617c':r.kind==='ruins'?'#766a70':'#77749a'):r.ground;
   ctx.fillStyle=base;ctx.fillRect(sx,sy,TILE+1,TILE+1);
   // A restrained checker of hand-placed pixel flecks prevents flat, repetitive ground.
   ctx.fillStyle=game.dungeon?'#6576a022':path?'#f1d7a022':r.accent+'18';
   if((x+y)%2===0)ctx.fillRect(sx+1,sy+1,30,1);
   if(seed>.22)ctx.fillRect(sx+4+Math.floor(seed*17),sy+5+Math.floor(seed*13),2,2);
   if(path){
    ctx.fillStyle='#3b3a3c33';ctx.fillRect(sx+3,sy+8,5,2);ctx.fillRect(sx+20,sy+22,7,2);
    ctx.fillStyle='#e9d4a355';if(seed>.35)ctx.fillRect(sx+11,sy+13,3,3);
    if(seed>.72){ctx.fillStyle='#b69b72';ctx.fillRect(sx+23,sy+7,3,2)}
   }else if(game.dungeon){
    if(game.dungeon&&x%8===4&&y%7===3){
     ctx.fillStyle='#9bb7ff22';ctx.fillRect(sx+6,sy+6,20,20);
     ctx.fillStyle='#cbd9ff99';ctx.fillRect(sx+15,sy+3,2,26);ctx.fillRect(sx+3,sy+15,26,2);
     ctx.fillStyle='#f4e7b5';ctx.fillRect(sx+14,sy+14,4,4);
    }
    if(seed>.76){ctx.fillStyle='#a9baff';ctx.fillRect(sx+8,sy+9,2,2)}
   }else if(r.kind==='village'||r.kind==='forest'){
    // Grass blades, clover and occasional tiny flowers at the tile scale.
    if(seed>.34){ctx.fillStyle=r.kind==='forest'?'#1d4938':'#315b43';ctx.fillRect(sx+7,sy+19,2,5);ctx.fillRect(sx+10,sy+17,2,4)}
    if(seed>.69){ctx.fillStyle='#d7c77e';ctx.fillRect(sx+21,sy+10,2,2);ctx.fillStyle='#fff0b9';ctx.fillRect(sx+22,sy+9,1,1)}
    if(seed>.86){ctx.fillStyle='#d6a2a2';ctx.fillRect(sx+5,sy+26,2,2);ctx.fillStyle='#f5d7bd';ctx.fillRect(sx+6,sy+25,1,1)}
    if(r.kind==='forest'&&seed>.91){ctx.fillStyle='#a1c87a';ctx.fillRect(sx+25,sy+5,3,2);ctx.fillRect(sx+26,sy+3,1,6)}
   }else if(r.kind==='cave'){
    if(seed>.55){ctx.fillStyle='#7798b844';ctx.fillRect(sx+6,sy+8,3,3);ctx.fillStyle='#d1f4ef';ctx.fillRect(sx+7,sy+9,1,1)}
    if(seed>.82){ctx.fillStyle='#83d8e0';ctx.fillRect(sx+23,sy+21,3,7);ctx.fillStyle='#d9ffff';ctx.fillRect(sx+24,sy+22,1,4)}
   }else if(r.kind==='ruins'){
    if(seed>.42){ctx.fillStyle='#c7a9a344';ctx.fillRect(sx+6,sy+8,6,2);ctx.fillRect(sx+19,sy+22,8,2)}
    if(seed>.82){ctx.fillStyle='#d4b8a8';ctx.fillRect(sx+13,sy+13,2,2)}
   }else{
    ctx.fillStyle='#a9b8e744';if(seed>.36)ctx.fillRect(sx+7,sy+7,2,2);
    if(seed>.8){ctx.fillStyle='#fff0b7';ctx.fillRect(sx+23,sy+21,3,3);ctx.fillRect(sx+24,sy+19,1,7);ctx.fillRect(sx+21,sy+22,7,1)}
   }
  }
 }
 if(player.region<4&&!game.dungeon){
  const gx=(MAP_W-1)*TILE-cam.x;
  ctx.fillStyle=r.accent+'55';ctx.fillRect(gx-22,0,22,vh);
  ctx.fillStyle=r.accent;ctx.font='900 11px ui-monospace,monospace';ctx.textAlign='center';
  ctx.fillText('NEXT →',gx-34,vh/2);
 }
}
const pixelSprites={
player:['................','......1111......','.....122221.....','....12222221....','....12244221....','....12244421....','.....122221.....','......1551......','.....155551.....','....13333331....','....13333331....','.....133331.....','.....1.11.1.....','.....1.11.1.....','....11...11.....','................'],
npc:['................','......1111......','.....122221.....','....12222221....','....12244221....','....12244421....','.....122221.....','......1551......','.....155551.....','....13333331....','....13333331....','.....133331.....','.....1.11.1.....','.....1.11.1.....','....11...11.....','................'],
slime:['................','................','......1111......','....11222211....','...1222222221...','..122233322221..','..122222222221..','..122222222221..','...1222222221...','....11111111....','................','................','................','................','................','................'],
wisp:['................','.......11.......','.....112211.....','....12222221....','...1222333221...','...1222222221...','....12222221....','.....122221.....','......1111......','.......11.......','......1..1......','................','................','................','................','................'],
golem:['................','.....111111.....','....12222221....','...1222222221...','...1224422221...','...1222222221...','....12222221....','...1122222211...','..122222222221..','..122222222221..','..111222222111..','....11....11....','....11....11....','...111....111...','................','................'],
wraith:['................','......1111......','.....122221.....','....12222221....','...1222222221...','...1224422221...','....12222221....','.....122221.....','.....122221.....','....12222221....','...1222222221...','..122222222221..','..1111....1111..','................','................','................'],
knight:['......1111......','.....122221.....','....12222221....','....12244221....','....12222221....','.....122221.....','...1112222111...','..122222222221..','..122222222221..','..122222222221..','...1112222111...','.....11..11.....','.....11..11.....','....111..111....','................','................'],
boss:['......1111......','.....122221.....','....12222221....','...1222222221...','..122442222221..','..122222222221..','...1222222221...','....12222221....','..111122222111..','.122222222222221.','12222222222222221','12222222222222221','.122222222222221.','..1111....1111..','...11......11...','..1111....1111..']
};
function actor(x,y,color,kind,label){const sx=x-cam.x,sy=y-cam.y;ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(sx,sy+9,13,5,0,0,7);ctx.fill();const pattern=pixelSprites[kind]||pixelSprites.npc;let palette;if(kind==='player')palette={1:'#20263b',2:'#527bb9',3:'#9bbfe8',4:'#f1c8a3',5:'#523d36',6:'#f1d58d'};else if(kind==='npc')palette={1:'#263148',2:color,3:'#d8e6d9',4:'#f1c8a3',5:'#55435b',6:'#f4d58a'};else if(kind==='slime')palette={1:'#1c3938',2:'#73a982',3:'#b9e1a7',4:'#eff6dc',5:'#243f47',6:'#e9f3b8'};else if(kind==='wisp')palette={1:'#25435c',2:'#61b9d2',3:'#c5f7f1',4:'#ffffff',5:'#315c86',6:'#a4e8f1'};else if(kind==='golem')palette={1:'#29344c',2:'#7185a9',3:'#bac9de',4:'#f4d58b',5:'#45536e',6:'#9fe0e7'};else if(kind==='wraith')palette={1:'#322941',2:'#92749d',3:'#d1a9d1',4:'#f4d58b',5:'#51405e',6:'#e8c8ec'};else if(kind==='knight')palette={1:'#302c3c',2:'#8b737f',3:'#c7a8a9',4:'#f0d1b0',5:'#544d62',6:'#f1d58d'};else palette={1:'#201d3b',2:'#8e536d',3:'#e0a0a8',4:'#fff0c8',5:'#48334f',6:'#f5d991'};const scale=kind==='boss'?3:2;const ox=sx-8*scale,oy=sy-30*scale;for(let yy=0;yy<pattern.length;yy++)for(let xx=0;xx<pattern[yy].length;xx++){const key=pattern[yy][xx];if(key!=='.'&&palette[key]){ctx.fillStyle=palette[key];ctx.fillRect(ox+xx*scale,oy+yy*scale,scale,scale)}}if(label){ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(label,sx,oy-5)}}
function beginSpiritTrial(id){
 const names={life:'Spirit of Life',dreams:'Spirit of Dreams',memory:'Spirit of Memory'};
 const subtitles={life:'The Verdant Guardian',dreams:'The Dreaming Wisp',memory:'The Last Sentinel'};
 trial={id,name:names[id],title:subtitles[id],hp:player.hp,maxHp:player.maxHp,enemyHp:id==='memory'?245: id==='dreams'?205:175,enemyMax:id==='memory'?245:id==='dreams'?205:175,guard:false,turn:1,log:'The spirit tests your resolve. Choose your action.'};
 menu='trial';$('menu').classList.add('open');renderSpiritTrial();
}
function renderSpiritTrial(){
 if(!trial)return;
 const p=$('panel'),t=trial;
 p.innerHTML='<small>SPIRIT TRIAL · TURN '+t.turn+'</small><h2>'+t.name+'</h2><div class="item"><b>'+t.title+'</b><p class="muted">'+t.log+'</p></div>'+
 '<div class="item"><div class="row"><b>Wanderer</b><span>'+player.hp+' / '+player.maxHp+' HP</span></div><div class="bar"><i style="width:'+Math.max(0,100*player.hp/player.maxHp)+'%"></i></div></div>'+
 '<div class="item"><div class="row"><b>'+t.name+'</b><span>'+Math.max(0,t.enemyHp)+' / '+t.enemyMax+' Resolve</span></div><div class="bar"><i style="width:'+Math.max(0,100*t.enemyHp/t.enemyMax)+'%;background:#8bd2c0"></i></div></div>'+
 '<div class="menu-grid"><button data-trial="strike">⚔ Strike</button><button data-trial="guard">🛡 Guard</button><button data-trial="technique">✦ Technique · Ether '+game.inventory.ether+'</button><button data-trial="item">✚ Potion · '+game.inventory.potion+'</button><button data-trial="bond">♡ Arielle Bond</button><button data-trial="leave">Retreat</button></div>';
 p.querySelectorAll('[data-trial]').forEach(b=>b.onclick=()=>spiritTrialAction(b.dataset.trial));
}
function spiritTrialAction(action){
 if(!trial)return;
 const t=trial;let log='';
 if(action==='leave'){trial=null;closeMenu();notify('You step away from the spirit trial.');return}
 if(action==='strike'){const dmg=player.attack+12+player.level*2;t.enemyHp-=dmg;log='Your strike deals '+dmg+' resolve damage.';sound('sword')}
 else if(action==='guard'){t.guard=true;log='You brace yourself. The next spirit attack will be reduced.'}
 else if(action==='technique'){
  if(game.inventory.ether<1){t.log='You need an Ether to use a spirit technique.';renderSpiritTrial();return}
  game.inventory.ether--;const dmg=48+player.level*5;t.enemyHp-=dmg;log='Echo Technique releases '+dmg+' damage.';sound('echo')
 }else if(action==='item'){
  if(game.inventory.potion<1||player.hp>=player.maxHp){t.log=game.inventory.potion<1?'You have no potions.':'Your health is already full.';renderSpiritTrial();return}
  game.inventory.potion--;const heal=Math.min(55,player.maxHp-player.hp);player.hp+=heal;log='You recover '+heal+' HP.';sound('heal')
 }else if(action==='bond'){
  if(!game.flags.arielle){t.log='Arielle must be travelling with you to use this bond.';renderSpiritTrial();return}
  const dmg=34+player.level*3,heal=Math.min(18,player.maxHp-player.hp);t.enemyHp-=dmg;player.hp+=heal;log='Arielle lends her light: '+dmg+' damage and '+heal+' HP restored.';sound('echo')
 }
 if(t.enemyHp<=0){
  const id=t.id,name=id==='life'?'Life':id==='dreams'?'Dreams':'Memory';
  trial=null;closeMenu();game.flags[id]=true;game.inventory.ether++;if(id==='life')game.inventory.moonleaf+=2;if(id==='dreams')game.inventory.crystal+=2;if(id==='memory')game.inventory.crystal+=3;
  player.xp+=id==='life'?120:id==='dreams'?160:200;levelUp();finishEcho(name,['The spirit bows as the echo returns to the world.','The '+name+' Echo is restored. A new path opens across Asteria.']);return;
 }
 const incoming=Math.max(3,(t.id==='memory'?25:t.id==='dreams'?21:17)-player.defense);
 const damage=t.guard?Math.ceil(incoming*.35):incoming;t.guard=false;player.hp=Math.max(0,player.hp-damage);log+=' The spirit answers for '+damage+' damage.';t.log=log;t.turn++;
 if(player.hp<=0){trial=null;closeMenu();respawn();notify('The trial ends. You awaken at your last sanctuary.');return}
 renderSpiritTrial();hud();
}
function menuPage(tab){menu=tab;$('menu').classList.add('open');const p=$('panel'),inv=game.inventory;if(tab==='menu'){p.innerHTML='<small>PAUSED · ASTERIA</small><h2>Your Journey</h2><p>The world is waiting beyond this moment.</p><div class="menu-grid"><button data-tab="inventory">Inventory</button><button data-tab="equipment">Equipment</button><button data-tab="bonds">Spirit Bonds</button><button data-tab="quests">Quest Journal</button><button data-tab="map">World Map</button><button data-tab="settings">Settings</button><button data-tab="save">Save Journey</button><button data-tab="title">Return to Title</button></div><p><button id="resume">Resume Journey</button></p>'}
if(tab==='equipment'){p.innerHTML='<small>YOUR GEAR</small><h2>Equipment</h2><div class="item"><b>Wayfarer Blade · Rank '+game.upgrades.weapon+'</b><br>Attack power: '+player.attack+'<br><span class="muted">Kael can temper the blade with four crystal shards and 80 gold per rank.</span></div><div class="item"><b>Starwoven Guard · Rank '+game.upgrades.armor+'</b><br>Damage reduction: '+player.defense+'<br><span class="muted">Kael can reinforce the guard with four crystal shards and 80 gold per rank.</span></div><div class="item">Vitality · '+player.maxHp+' maximum HP<br>Level '+player.level+' · '+player.xp+' XP</div><p><button data-tab="menu">Back</button></p>'}
if(tab==='bonds'){const bondRows=[['Arielle',game.flags.arielle,'Your companion and keeper of the first star.'],['Life Echo',game.flags.life,'Restored in the Whispering Woods.'],['Dreams Echo',game.flags.dreams,'Restored in the Crystal Caverns.'],['Memory Echo',game.flags.memory,'Restored in the Forgotten Kingdom.'],['Hollow King',game.flags.boss,'The silence guarding the Astral Sanctuary.']];const shrineCount=[0,1,2,3,4].filter(i=>game.flags['shrine'+i]).length;p.innerHTML='<small>THE LIGHTS YOU CARRY</small><h2>Spirit Bonds</h2>'+bondRows.map(b=>'<div class="item"><b>'+(b[1]?'✦ ':'○ ')+b[0]+'</b><br><span class="muted">'+b[2]+'</span></div>').join('')+'<div class="item"><b>Ancient Star Shrines · '+shrineCount+'/5</b><br><span class="muted">Each awakened shrine strengthens your vitality and becomes a return point.</span></div><p><button data-tab="menu">Back</button></p>'}
if(tab==='inventory'){p.innerHTML='<small>YOUR BELONGINGS</small><h2>Inventory</h2><div class="inventory">'+[['Healing Potion',inv.potion],['Moonleaf',inv.moonleaf],['Crystal Shards',inv.crystal],['Ether',inv.ether],['Gold',player.gold],['Weapon power',player.attack],['Armor',player.defense]].map(x=>'<div class="item">'+x[0]+'<br><b>'+x[1]+'</b></div>').join('')+'</div><p>Potions restore 55 health. Moonleaf and crystals are used for crafting and upgrades.</p><p><button id="usePotion">Use potion</button><button data-tab="menu">Back</button></p>'}
if(tab==='quests'){p.innerHTML='<small>FIELD NOTES</small><h2>Quest Journal</h2>'+quests.map((q,i)=>'<div class="item"><b>'+(q.id==='niaLantern'?(game.flags.niaLantern?'✓ ':game.flags.niaStarted?'✦ ':'○ '):(i<questIndex()?'✓ ':i===questIndex()?'✦ ':'○ '))+q.title+'</b><br><span class="muted">'+q.desc+'</span></div>').join('')+'<div class="item"><b>'+(game.flags.vaultCache?'✓ ':game.flags.vaultCleared?'✦ ':'○ ')+'The Starfall Vault · Optional</b><br><span class="muted">Explore the sealed observatory beneath the Forgotten Kingdom, defeat its sentinel and recover the First Smith’s Pattern.</span></div><p><button data-tab="menu">Back</button></p>'}
if(tab==='map'){
 const points=[{x:72,y:44},{x:148,y:92},{x:226,y:44},{x:304,y:92},{x:382,y:44}];
 const route=points.slice(0,4).map((pt,i)=>'<path d="M '+pt.x+' '+pt.y+' L '+points[i+1].x+' '+points[i+1].y+'" stroke="'+(i<player.region?'#e7cb87':'#8496a2')+'" stroke-width="5" stroke-dasharray="7 5" fill="none"/>').join('');
 const nodes=regions.map((r,i)=>{const pt=points[i],seen=i<=player.region,current=i===player.region;return '<g><rect x="'+(pt.x-15)+'" y="'+(pt.y-15)+'" width="30" height="30" rx="3" fill="'+(current?'#e8c77c':seen?'#79b99b':'#34465c')+'" stroke="#f5e7bf" stroke-width="3"/><rect x="'+(pt.x-6)+'" y="'+(pt.y-6)+'" width="12" height="12" fill="'+(current?'#6a4d43':seen?'#315b52':'#647181')+'"/><text x="'+pt.x+'" y="'+(pt.y+31)+'" text-anchor="middle" fill="#f5edcf" font-size="10">'+(i+1)+'</text></g>'}).join('');
 const labels=regions.map((r,i)=>'<div class="world-map-label '+(i===player.region?'current':i<player.region?'visited':'locked')+'"><b>'+(i===player.region?'➤ ':'')+r.name+'</b><small>'+(i<player.region?'Discovered':i===player.region?'Current location':i===player.region+1?'Beyond the next passage':'Not yet discovered')+'</small></div>').join('');
 p.innerHTML='<small>ASTERIA · EXPLORER\'S CHART</small><h2>World Map</h2><div class="world-map-frame"><svg viewBox="0 0 454 150" role="img" aria-label="Connected map of the five regions">'+route+nodes+'</svg></div><div class="world-map-labels">'+labels+'</div><p class="muted">The golden route marks the journey so far. New passages open as the story echoes are restored.</p><p><button data-tab="menu">Back</button></p>';
}
if(tab==='settings'){p.innerHTML='<small>GAME OPTIONS</small><h2>Settings</h2><p><label><input type="checkbox" id="musicSetting" '+(game.settings.music?'checked':'')+'> Ambient music</label></p><p><label><input type="checkbox" id="soundSetting" '+(game.settings.sound?'checked':'')+'> Sound effects</label></p><p><label><input type="checkbox" id="hintSetting" '+(game.settings.showHints?'checked':'')+'> Show exploration hints</label></p><p><label><input type="checkbox" id="shakeSetting" '+(game.settings.screenShake?'checked':'')+'> Screen shake</label></p><p><button data-tab="menu">Back</button></p>'}
if(tab==='save'){save();menuPage('menu');notify('Saved to this device')}
if(tab==='title'){p.innerHTML='<small>LEAVE THE JOURNEY</small><h2>Return to title?</h2><p>Your current progress will be saved on this device.</p><button id="titleYes">Return to title</button><button data-tab="menu">Cancel</button>'}
p.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>menuPage(b.dataset.tab));if($('resume'))$('resume').onclick=closeMenu;if($('usePotion'))$('usePotion').onclick=()=>{usePotion();menuPage('inventory')};if($('musicSetting'))$('musicSetting').onchange=e=>{game.settings.music=e.target.checked;if(e.target.checked){musicClock=.52;musicUpdate(0)}save(true)};if($('soundSetting'))$('soundSetting').onchange=e=>game.settings.sound=e.target.checked;if($('hintSetting'))$('hintSetting').onchange=e=>game.settings.showHints=e.target.checked;if($('shakeSetting'))$('shakeSetting').onchange=e=>game.settings.screenShake=e.target.checked;if($('titleYes'))$('titleYes').onclick=()=>{save(true);closeMenu();showTitle()}}
function showTitle(){gameStarted=false;$('titleScreen').classList.add('show')}
function startGame(newGame){if(newGame){game=fresh();saveClock=0;player=game.player;localStorage.removeItem('asteria-save');localStorage.removeItem('asteria-save-v2');save(true)}else if(!load()){game=fresh();player=game.player}player=game.player;companion.x=player.x-28;companion.y=player.y+12;gameStarted=true;$('titleScreen').classList.remove('show');map=makeMap();spawnWorld();hud();last=performance.now();try{draw()}catch(error){drawEmergencyScene(error)}if(!isComplete('rowan')&&player.region===0&&newGame&&game.settings.showHints)notify('Find Elder Rowan near the village square');if(game.settings.music){try{if(!audioCtx){const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)audioCtx=new Audio()}if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume()}catch(e){}}}
$('menuBtn').onclick=()=>menuPage('menu');$('interact').onclick=interact;$('attack').onclick=doAttack;$('dodge').onclick=dodge;$('skill').onclick=useEcho;$('potionBtn').onclick=usePotion;
$('menu').addEventListener('click',e=>{if(e.target===$('menu')&&menu!=='dialogue')closeMenu()});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[k]=true;if(k==='e'||k==='enter')interact();if(k==='j'||k===' ')doAttack();if(k==='k')dodge();if(k==='q')useEcho();if(k==='h')usePotion();if(k==='escape'){if(menu)closeMenu();else menuPage('menu')}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
const pad=$('pad'),nub=$('nub');function joyUpdate(e){if(joystickId!==e.pointerId)return;const dx=e.clientX-joyCenter.x,dy=e.clientY-joyCenter.y,len=Math.hypot(dx,dy),m=Math.min(1,len/48);stick.x=len?dx/len*m:0;stick.y=len?dy/len*m:0;nub.style.transform='translate('+stick.x*35+'px,'+stick.y*35+'px)'}function joyEnd(){joystickId=null;stick.x=stick.y=0;nub.style.transform='translate(0,0)'}pad.addEventListener('pointerdown',e=>{joystickId=e.pointerId;const r=pad.getBoundingClientRect();joyCenter={x:r.left+r.width/2,y:r.top+r.height/2};pad.setPointerCapture(e.pointerId);joyUpdate(e)});pad.addEventListener('pointermove',joyUpdate);pad.addEventListener('pointerup',joyEnd);pad.addEventListener('pointercancel',joyEnd);
canvas.addEventListener('pointerdown',e=>{if(menu||!gameStarted)return;const x=e.clientX+cam.x,y=e.clientY+cam.y;if(Math.hypot(x-player.x,y-player.y)>24)tapTarget={x,y}});
function drawEmergencyScene(error){try{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,vw,vh);ctx.fillStyle='#315e4b';ctx.fillRect(0,0,vw,vh);const tile=48;for(let y=0;y<Math.ceil(vh/tile)+1;y++)for(let x=0;x<Math.ceil(vw/tile)+1;x++){const shade=(x*17+y*31)%7;ctx.fillStyle=shade<2?'#376c50':shade<4?'#477c5b':'#528765';ctx.fillRect(x*tile,y*tile,tile-1,tile-1)}ctx.fillStyle='#e9d2a5';ctx.fillRect(vw/2-9,vh/2-23,18,30);ctx.fillStyle='#29364e';ctx.fillRect(vw/2-8,vh/2-22,16,12);ctx.fillStyle='#fff';ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillText('Rendering recovery mode',vw/2,Math.max(24,vh-28));console.error('Asteria renderer error:',error)}catch(recoveryError){console.error('Asteria emergency renderer failed:',recoveryError)}}

// === GBA-style visual pass (rendering only; gameplay state remains shared) ===
const pixelPalettes = {
 grass:['#477c59','#528b61','#3d704f','#6b9a68'],
 path:['#b99b68','#c9ad7a','#a9895b','#d5bd8c'],
 water:['#376d86','#4d8e9c','#2e5c7b','#a4d0bb'],
 forest:['#254c3b','#32684a','#1b3b35','#79a66b'],
 stone:['#596477','#718197','#424e64','#a3a8a0']
};
function pixelTile(sx,sy,kind,seed){
 const p=pixelPalettes[kind]||pixelPalettes.grass;
 ctx.fillStyle=p[0];ctx.fillRect(sx,sy,32,32);
 const n=(a)=>Math.abs(Math.sin(seed*127.1+a*311.7)*43758.5453)%1;
 if(kind==='grass'){
  for(let i=0;i<5;i++){const x=3+Math.floor(n(i+1)*26),y=3+Math.floor(n(i+9)*25);ctx.fillStyle=p[i%3+1];ctx.fillRect(sx+x,sy+y,2,2)}
  if(n(22)>.82){ctx.fillStyle='#e7d28a';ctx.fillRect(sx+13,sy+9,2,2);ctx.fillStyle='#e9a9aa';ctx.fillRect(sx+15,sy+11,2,2)}
 }else if(kind==='path'){
  ctx.fillStyle=p[1];ctx.fillRect(sx+2,sy+2,28,28);
  for(let i=0;i<4;i++){ctx.fillStyle=p[2+i%2];ctx.fillRect(sx+Math.floor(n(i+3)*25),sy+Math.floor(n(i+13)*25),3,2)}
  ctx.fillStyle='#e0c995';ctx.fillRect(sx+4,sy+5,2,2);
 }else if(kind==='water'){
  ctx.fillStyle=p[2];ctx.fillRect(sx,sy+2,32,28);
  for(let i=0;i<3;i++){const x=4+Math.floor(n(i+3)*22),y=6+i*8;ctx.fillStyle=p[1];ctx.fillRect(sx+x,sy+y,7,2);ctx.fillStyle=p[3];ctx.fillRect(sx+x+2,sy+y+2,4,1)}
 }else if(kind==='forest'){
  ctx.fillStyle=p[2];ctx.fillRect(sx+3,sy+5,26,25);ctx.fillStyle=p[1];ctx.fillRect(sx+5,sy+2,22,22);ctx.fillStyle=p[3];ctx.fillRect(sx+9,sy+5,10,9);ctx.fillStyle='#765b43';ctx.fillRect(sx+14,sy+21,5,11);
 }else if(kind==='stone'){
  ctx.fillStyle=p[2];ctx.fillRect(sx+2,sy+3,28,27);ctx.fillStyle=p[1];ctx.fillRect(sx+4,sy+4,24,5);ctx.fillStyle=p[3];ctx.fillRect(sx+6,sy+7,7,2);
 }
}
function drawWorld(){
 const r=region();ctx.fillStyle=r.dark;ctx.fillRect(0,0,vw,vh);
 cam.x=clamp(player.x-vw/2,0,MAP_W*TILE-vw);cam.y=clamp(player.y-vh/2,0,MAP_H*TILE-vh);
 const x0=Math.floor(cam.x/TILE),y0=Math.floor(cam.y/TILE),x1=Math.ceil((cam.x+vw)/TILE)+1,y1=Math.ceil((cam.y+vh)/TILE)+1;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const t=map[y]?.[x];if(!t)continue;const sx=Math.floor(x*TILE-cam.x),sy=Math.floor(y*TILE-cam.y);
  let kind='grass';
  if(r.kind==='cave'||r.kind==='ruins'||r.kind==='astral')kind='stone';
  if(r.kind==='forest')kind='grass';
  if(r.kind==='village'){
   if((y>=33&&y<=35&&x>3&&x<60)||(x>=5&&x<=7&&y>5&&y<37))kind='water';
   else if((y>=23&&y<=27&&x>5&&x<57)||(x>=26&&x<=29&&y>7&&y<38))kind='path';
  }else if(r.kind==='forest'){
   if((x%13===0&&y>3&&y<MAP_H-4)||(y===9||y===10)&&x>4&&x<20)kind='forest';
   else if(y===25||x===26||y===26&&x>20&&x<55)kind='path';
  }else if(r.kind==='cave'){
   if((x%12===0&&y>3&&y<MAP_H-4))kind='stone';
   if(y===25||x===26)kind='path';
  }else if(r.kind==='ruins'){
   if((x%10===0&&y>4&&y<MAP_H-4))kind='stone';
   if(y===25||x===26)kind='path';
  }else{
   if(x%14===0&&y>4&&y<MAP_H-4)kind='stone';
   if(y===25||x===26)kind='path';
  }
  if(t.blocked&&kind==='grass')kind=r.kind==='village'?'forest':'stone';
  pixelTile(sx,sy,kind,x*73+y*193);
 }
 // Hand-composed village landmarks, painted as pixel clusters.
 if(r.kind==='village'){
  const house=(tx,ty,wall,roof)=>{const x=tx*TILE-cam.x,y=ty*TILE-cam.y;
   ctx.fillStyle='#27374a';ctx.fillRect(x+2,y+13,66,43);ctx.fillStyle=wall;ctx.fillRect(x+6,y+17,58,35);
   ctx.fillStyle=roof;ctx.fillRect(x,y+5,70,18);ctx.fillStyle='#f0d99c';ctx.fillRect(x+5,y+7,60,3);
   ctx.fillStyle='#795440';ctx.fillRect(x+29,y+32,13,20);ctx.fillStyle='#9ec3c1';ctx.fillRect(x+11,y+26,10,9);ctx.fillRect(x+49,y+26,10,9);
   ctx.fillStyle='#fff0c6';ctx.fillRect(x+31,y+33,2,17);
  };
  house(8,9,'#d2b17c','#9b5d56');house(34,9,'#c7a77e','#617b8a');house(12,29,'#b9c18a','#9b6a50');
  const sign=(tx,ty)=>{const x=tx*TILE-cam.x,y=ty*TILE-cam.y;ctx.fillStyle='#654a39';ctx.fillRect(x+14,y+12,4,19);ctx.fillStyle='#d9c28b';ctx.fillRect(x+5,y+5,24,12);ctx.fillStyle='#72523d';ctx.fillRect(x+8,y+8,18,2)};
  sign(30,19);sign(39,17);
 }
 // Region landmarks: foreground props are drawn only on blocked terrain, so
 // they enrich the silhouette without covering walkable routes or actors.
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  if(!map[y]?.[x]?.blocked)continue;
  const sx=Math.floor(x*TILE-cam.x),sy=Math.floor(y*TILE-cam.y);
  if(sx<-36||sy<-44||sx>vw+36||sy>vh+44)continue;
  const seed=Math.abs(Math.sin(x*91.7+y*37.3)*10000)%1;
  if(r.kind==='village'||r.kind==='forest'){
   if(seed>.16){
    ctx.fillStyle='#172f2b88';ctx.fillRect(sx+8,sy+25,18,5);
    ctx.fillStyle='#604b39';ctx.fillRect(sx+14,sy+15,5,17);
    ctx.fillStyle=r.kind==='forest'?'#183f36':'#28523b';ctx.fillRect(sx+4,sy+5,25,17);
    ctx.fillStyle=r.kind==='forest'?'#28634a':'#39734b';ctx.fillRect(sx+7,sy+1,20,18);
    ctx.fillStyle='#79a66b';ctx.fillRect(sx+10,sy+5,7,5);
    ctx.fillStyle='#a4bd78';ctx.fillRect(sx+18,sy+9,4,3);
   }
  }else if(r.kind==='cave'){
   ctx.fillStyle='#27354e';ctx.fillRect(sx+5,sy+10,23,18);
   ctx.fillStyle='#647e9c';ctx.fillRect(sx+8,sy+7,17,15);
   ctx.fillStyle='#a3e5e8';ctx.fillRect(sx+13,sy+3,5,15);
   ctx.fillStyle='#e1fbeb';ctx.fillRect(sx+14,sy+5,2,7);
  }else if(r.kind==='ruins'){
   ctx.fillStyle='#2e3044';ctx.fillRect(sx+5,sy+3,23,27);
   ctx.fillStyle='#8c8290';ctx.fillRect(sx+8,sy+5,17,23);
   ctx.fillStyle='#c2aeb0';ctx.fillRect(sx+6,sy+4,21,4);
   ctx.fillStyle='#4c465d';ctx.fillRect(sx+12,sy+12,4,16);
  }else{
   ctx.globalAlpha=.8;
   ctx.fillStyle='#5e7fc0';ctx.fillRect(sx+8,sy+6,17,17);
   ctx.fillStyle='#b5d9ef';ctx.fillRect(sx+13,sy+2,7,18);
   ctx.fillStyle='#f5e3a8';ctx.fillRect(sx+15,sy+7,3,8);
   ctx.globalAlpha=1;
  }
 }

function drawRegionLandmarks(){
 const kind=region().kind;
 const place=(tx,ty,w,h,paint)=>{const x=Math.round(tx*TILE-cam.x),y=Math.round(ty*TILE-cam.y);if(x<-w-20||y<-h-20||x>vw+20||y>vh+20)return;paint(x,y)};
 if(kind==='village'){
  place(20,17,48,52,(x,y)=>{
   ctx.fillStyle='#25384b';ctx.fillRect(x+4,y+24,42,24);
   ctx.fillStyle='#78999a';ctx.fillRect(x+7,y+19,36,19);ctx.fillStyle='#b8d0bd';ctx.fillRect(x+10,y+18,30,4);
   ctx.fillStyle='#d5bd83';ctx.fillRect(x+2,y+13,46,7);ctx.fillStyle='#f5e5b5';ctx.fillRect(x+19,y+15,12,3);
   ctx.fillStyle='#5a8290';ctx.fillRect(x+11,y+28,28,12);ctx.fillStyle='#b9e5df';ctx.fillRect(x+15,y+30,20,5);
   ctx.globalAlpha=.35+.12*Math.sin(worldTime*2);ctx.fillStyle='#fff0b8';ctx.fillRect(x+20,y+25,7,2);ctx.globalAlpha=1;
  });
  place(44,19,22,44,(x,y)=>{ctx.fillStyle='#604b39';ctx.fillRect(x+9,y+9,5,33);ctx.fillStyle='#e5c88e';ctx.fillRect(x+2,y+3,19,14);ctx.fillStyle='#fff0b5';ctx.fillRect(x+5,y+6,13,7);ctx.globalAlpha=.5+.3*Math.sin(worldTime*3);ctx.fillStyle='#f4d58b';ctx.fillRect(x+8,y+8,7,4);ctx.globalAlpha=1});
 }else if(kind==='forest'){
  place(42,8,74,90,(x,y)=>{
   ctx.fillStyle='#172f2b';ctx.fillRect(x+28,y+43,19,43);ctx.fillStyle='#3a6047';ctx.fillRect(x+22,y+32,31,52);
   ctx.fillStyle='#1d493b';ctx.fillRect(x+5,y+21,64,35);ctx.fillRect(x+13,y+7,49,39);ctx.fillRect(x+22,y,33,28);
   ctx.fillStyle='#3b7954';ctx.fillRect(x+13,y+16,49,28);ctx.fillRect(x+20,y+5,34,27);
   ctx.fillStyle='#8bbf79';ctx.fillRect(x+24,y+12,7,6);ctx.fillRect(x+45,y+27,9,5);
   ctx.globalAlpha=.35+.22*Math.sin(worldTime*2.2);ctx.fillStyle='#d4f3a3';ctx.fillRect(x+32,y+31,8,12);ctx.globalAlpha=1;
  });
 }else if(kind==='cave'){
  place(41,9,66,72,(x,y)=>{
   ctx.fillStyle='#26364f';ctx.fillRect(x+8,y+50,53,15);ctx.fillStyle='#516d8e';ctx.fillRect(x+13,y+43,42,10);
   const crystal=(cx,base,height,col,light)=>{ctx.fillStyle='#263e5b';ctx.fillRect(x+cx-5,y+base-height+4,12,height);ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x+cx,y+base-height);ctx.lineTo(x+cx+8,y+base-7);ctx.lineTo(x+cx+5,y+base);ctx.lineTo(x+cx-5,y+base);ctx.closePath();ctx.fill();ctx.fillStyle=light;ctx.fillRect(x+cx-1,y+base-height+7,2,height-13)};
   crystal(23,53,43,'#6fc4d2','#d4ffff');crystal(43,52,58,'#779bd1','#d9edff');crystal(56,55,30,'#72c7bd','#d6fff1');
   ctx.globalAlpha=.22+.14*Math.sin(worldTime*2.6);ctx.fillStyle='#9ceafa';ctx.beginPath();ctx.arc(x+42,y+27,30,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  });
 }else if(kind==='ruins'){
  place(41,8,76,80,(x,y)=>{
   ctx.fillStyle='#292b40';ctx.fillRect(x+4,y+62,68,9);
   for(const px of [8,55]){ctx.fillStyle='#4d4b61';ctx.fillRect(x+px,y+17,13,46);ctx.fillStyle='#928392';ctx.fillRect(x+px-3,y+13,19,7);ctx.fillStyle='#c3aeb0';ctx.fillRect(x+px,y+18,4,35);ctx.fillStyle='#38364d';ctx.fillRect(x+px+8,y+29,4,27)}
   ctx.fillStyle='#6f647c';ctx.fillRect(x+17,y+11,43,9);ctx.fillStyle='#b9a0a5';ctx.fillRect(x+21,y+8,35,5);
   ctx.fillStyle='#d2b0a7';ctx.fillRect(x+33,y+29,9,24);ctx.fillStyle='#473b57';ctx.fillRect(x+36,y+31,3,19);
   ctx.globalAlpha=.3+.16*Math.sin(worldTime*1.7);ctx.fillStyle='#d7a6bd';ctx.fillRect(x+34,y+25,7,4);ctx.globalAlpha=1;
  });
 }else{
  place(35,8,82,86,(x,y)=>{
   ctx.globalAlpha=.45;ctx.strokeStyle='#8ea9e9';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x+41,y+47,34,40,0,Math.PI,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
   ctx.fillStyle='#354a7a';ctx.fillRect(x+5,y+44,13,29);ctx.fillRect(x+64,y+44,13,29);
   ctx.fillStyle='#7895c6';ctx.fillRect(x+9,y+39,5,30);ctx.fillRect(x+68,y+39,5,30);
   ctx.fillStyle='#f5d991';ctx.beginPath();ctx.moveTo(x+41,y+10);ctx.lineTo(x+49,y+36);ctx.lineTo(x+41,y+49);ctx.lineTo(x+33,y+36);ctx.closePath();ctx.fill();
   ctx.fillStyle='#fff7d6';ctx.fillRect(x+39,y+19,4,16);
   const orbit=worldTime*1.1;ctx.fillStyle='#dce9ff';ctx.fillRect(x+41+Math.cos(orbit)*29,y+42+Math.sin(orbit)*22,4,4);
   ctx.fillStyle='#aebdf2';ctx.fillRect(x+41+Math.cos(orbit+Math.PI)*29,y+42+Math.sin(orbit+Math.PI)*22,3,3);
  });
 }
}
 if(!game.dungeon)drawRegionLandmarks();
 // Ambient pixel accents and a soft, restrained vignette.
 ctx.globalAlpha=.10;ctx.fillStyle='#fff4c9';
 for(let i=0;i<9;i++){const x=(i*137+Math.floor(worldTime*7))%vw,y=(i*83+Math.floor(worldTime*3))%vh;ctx.fillRect(x,y,2,2)}
 ctx.globalAlpha=1;
 const grad=ctx.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.2,vw/2,vh/2,Math.max(vw,vh)*.72);grad.addColorStop(0,'#0000');grad.addColorStop(1,'#101a2c44');ctx.fillStyle=grad;ctx.fillRect(0,0,vw,vh);
}
function drawPixelActor(x,y,kind,color,label){
 const sx=Math.round(x-cam.x),sy=Math.round(y-cam.y),step=3;
 ctx.fillStyle='#17253688';ctx.fillRect(sx-13,sy+8,26,6);
 // Hand-authored 16x16 character silhouettes: dark ink, layered cloth,
 // warm skin, distinct hair/armor and tiny specular pixels.
 const palettes={
  player:{'1':'#263248','2':'#4775a8','3':'#8eb7d8','4':'#f0c6a0','5':'#60423e','6':'#f1d58b','7':'#d8e5df','8':'#315276','9':'#fff0c6'},
  npc:{'1':'#29364a','2':color||'#8eb7a0','3':'#e4d5b2','4':'#edc5a5','5':'#5d4650','6':'#f3d58e','7':'#f8e7c4','8':'#263d50','9':'#fff1c9'},
  slime:{'1':'#23483e','2':'#6eaa77','3':'#b7e1a3','4':'#f4f3d7','5':'#39775e','6':'#e8f6ce'},
  wisp:{'1':'#28526a','2':'#63b8c9','3':'#c6f0e8','4':'#fff8d9','5':'#397d9a','6':'#e5ffff'},
  golem:{'1':'#35445d','2':'#7186a5','3':'#b6c5d8','4':'#f4d58b','5':'#536c8d','6':'#dce9f5'},
  wraith:{'1':'#3a3152','2':'#987aa8','3':'#d8b9d8','4':'#fff0c8','5':'#66527d','6':'#f4d8ef'},
  knight:{'1':'#30394c','2':'#9b7c83','3':'#d7b9a8','4':'#f4d58b','5':'#596b84','6':'#e3d5c9'},
  boss:{'1':'#302746','2':'#87506f','3':'#d68c9e','4':'#fff0c8','5':'#573d65','6':'#f3b7c7','7':'#9d789e'}
 };
 const sprites={
  player:['......5555......','.....555555.....','....55111155....','....51444415....','....51474415....','.....144441.....','......1111......','.....122221.....','....12222221....','....12266221....','....12222221....','.....122221.....','.....1.11.1.....','....11....11....','...111....111...','..111......111..'],
  npc:['......5555......','.....555555.....','....55111155....','....51444415....','....51474415....','.....144441.....','......1111......','.....122221.....','....12222221....','....12266221....','....12222221....','.....122221.....','.....1.11.1.....','....11....11....','...111....111...','..111......111..'],
  slime:['................','.....111111.....','...1122222211...','..122233333221..','.122233222332221.','.122222222222221.','..122222222221..','...1111111111...','....11....11....','................','................','................','................','................','................','................'],
  wisp:['.......11.......','.....112211.....','...1122222211...','..122233333221..','..122222222221..','...1122222211...','.....112211.....','.......11.......','......1441......','.......11.......','................','................','................','................','................','................'],
  golem:['....11111111....','...1222222221...','..122233333221..','..122244222221..','.12222222222221.','.12222222222221.','..122222222221..','...1222222221...','..112222222211..','..122222222221..','..122222222221..','...1222222221...','..1111....1111..','.1111......1111.','................','................'],
  wraith:['......1111......','....11222211....','...12223333221...','..1222244222221..','...1222222221...','....12222221....','.....122221.....','....12222221....','...1222222221...','..122222222221..','..122222222221..','.12222222222221.','..1111....1111..','...11......11...','................','................'],
  knight:['.....111111.....','....12222221....','...12223332221...','...1222442221....','....12222221....','..111122222111..','.122222222222221.','.122222222222221.','..111122222111..','....12222221....','.....122221.....','.....122221.....','....11....11....','...111....111...','..111......111..','................'],
  boss:['.....111111.....','...1122222211...','..122233333221..','.122224222222221.','.122222622222221.','..122222222221..','..112222222211..','.122222222222221.','12222222222222221','12222222222222221','.122222222222221.','..122222222221..','..1111....1111..','.1111......1111.','................','................']
 };
 const palette=palettes[kind]||palettes.npc,baseRows=sprites[kind]||sprites.npc;
 const playerMoving=kind==='player'&&(Math.abs(stick.x)+Math.abs(stick.y)>.08||keys.arrowup||keys.arrowdown||keys.arrowleft||keys.arrowright||keys.w||keys.a||keys.s||keys.d||!!tapTarget);
 const walkFrame=playerMoving?Math.floor(worldTime*10)%2:0,direction=kind==='player'?player.facing:'down';
 const rows=baseRows.map((row,index)=>{
  row=row.padEnd(16,'.').slice(0,16);
  if(kind==='player'&&direction==='up'&&index>=2&&index<=5)return ['....55555555....','...5511111155...','...5144444415...','....14444441....'][index-2];
  if(kind==='player'&&walkFrame&&index===13)return '...11......11...';
  if(kind==='player'&&walkFrame&&index===14)return '..111......111..';
  if(kind==='player'&&walkFrame&&index===15)return '.111........111.';
  if(kind==='player'&&!walkFrame&&index===13)return '....11....11....';
  return row;
 });
 const bob=(kind==='player'&&playerMoving||kind==='npc'||kind==='slime'||kind==='wisp')&&Math.sin(worldTime*(kind==='slime'||kind==='wisp'?7:9)+(x+y))>.5?1:0;
 // A subtle ground shadow and two-frame feet make every character feel planted.
 for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++){
  const px=direction==='left'&&kind==='player'?rows[yy].length-1-xx:xx,k=rows[yy][xx];
  if(k!=='.'&&palette[k]){
   ctx.fillStyle=palette[k];ctx.fillRect(sx-24+px*step,sy-39+yy*step+bob,step,step);
  }
 }
 if(kind==='player'){
  // Directional eye glint and a small belt buckle keep the hero readable at phone scale.
  if(direction!=='up'){ctx.fillStyle='#263248';const eyeX=direction==='left'?sx-12:direction==='right'?sx+8:sx-8;ctx.fillRect(eyeX,sy-23+bob,3,3);ctx.fillStyle='#fff0c6';ctx.fillRect(eyeX+1,sy-23+bob,1,1)}
  ctx.fillStyle='#f7df9b';ctx.fillRect(sx-2,sy-8+bob,4,3);
  if(attackTimer>0){const f=face();ctx.fillStyle='#f8e7ad';ctx.fillRect(sx+f.x*13-2,sy-9+f.y*13,5,5);ctx.strokeStyle='#fff0c6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx+f.x*17,sy-9+f.y*17,10,-.8,.8);ctx.stroke()}
 }
 if(kind==='boss'){
  ctx.globalAlpha=.22+.12*Math.sin(worldTime*3);ctx.fillStyle='#e58eb2';ctx.beginPath();ctx.arc(sx,sy-18,27,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 }
 if(label){ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#1c2c40';ctx.strokeText(label,sx,sy-44);ctx.fillStyle='#fff0d0';ctx.fillText(label,sx,sy-44)}
}
function actor(x,y,color,kind,label){drawPixelActor(x,y,kind,color,label)}
function drawTreasureChest(x,y,opened){const sx=Math.round(x-cam.x),sy=Math.round(y-cam.y);ctx.fillStyle='#17253688';ctx.fillRect(sx-13,sy+8,26,5);ctx.fillStyle=opened?'#594c43':'#765039';ctx.fillRect(sx-11,sy-7,22,15);ctx.fillStyle=opened?'#8b7660':'#bd8950';ctx.fillRect(sx-12,sy-10,24,7);ctx.fillStyle='#e4c879';ctx.fillRect(sx-2,sy-8,4,10);ctx.fillStyle='#f7e6a8';ctx.fillRect(sx-1,sy-6,2,3);ctx.fillStyle='#3b2d32';ctx.fillRect(sx-10,sy+5,20,2);if(!opened){ctx.globalAlpha=.35+.2*Math.sin(worldTime*3);ctx.fillStyle='#ffe8a1';ctx.fillRect(sx+10,sy-13,3,3);ctx.globalAlpha=1}}
function drawLoreStone(x,y){const sx=Math.round(x-cam.x),sy=Math.round(y-cam.y),pulse=.5+.5*Math.sin(worldTime*2.1);ctx.fillStyle='#17253688';ctx.fillRect(sx-13,sy+8,26,5);ctx.fillStyle='#3a4c68';ctx.fillRect(sx-10,sy-18,20,26);ctx.fillStyle='#7f96b3';ctx.fillRect(sx-7,sy-21,14,5);ctx.fillStyle='#c5d5e8';ctx.fillRect(sx-5,sy-16,10,19);ctx.fillStyle='#536d8c';ctx.fillRect(sx-3,sy-12,6,13);ctx.globalAlpha=.45+.4*pulse;ctx.fillStyle='#e5f2ff';ctx.fillRect(sx-1,sy-12,2,9);ctx.fillRect(sx-5,sy-7,10,2);ctx.globalAlpha=1;ctx.fillStyle='#d7e8f6';ctx.fillRect(sx-2,sy-27,4,3);}
function drawVaultPortal(x,y,active=true){const sx=Math.round(x-cam.x),sy=Math.round(y-cam.y),pulse=.5+.5*Math.sin(worldTime*2.4);ctx.fillStyle='#11152caa';ctx.fillRect(sx-20,sy+8,40,7);ctx.globalAlpha=.25+.18*pulse;ctx.fillStyle='#8da9ff';ctx.beginPath();ctx.ellipse(sx,sy-12,25,34,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=active?'#c9d5ff':'#68739c';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(sx,sy-12,17,27,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#eef0ff';ctx.fillRect(sx-2,sy-28,4,30);ctx.fillStyle='#8ea9f5';ctx.fillRect(sx-8,sy-10,16,3);ctx.fillStyle='#fff';ctx.fillRect(sx-1,sy-25,2,12)}
function drawStarShrine(x,y,awakened){const sx=Math.round(x-cam.x),sy=Math.round(y-cam.y),pulse=.5+Math.sin(worldTime*2.8)*.18;ctx.fillStyle='#17253688';ctx.fillRect(sx-17,sy+9,34,6);ctx.fillStyle=awakened?'#c7a96d':'#596b88';ctx.fillRect(sx-14,sy+1,28,9);ctx.fillStyle=awakened?'#f5d58a':'#9bb9d6';ctx.fillRect(sx-11,sy-3,22,4);ctx.fillStyle=awakened?'#fff0bd':'#b9e9f0';ctx.beginPath();ctx.moveTo(sx,sy-31-pulse*3);ctx.lineTo(sx+8,sy-20);ctx.lineTo(sx,sy-9);ctx.lineTo(sx-8,sy-20);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(sx-1,sy-25,2,8);if(!awakened){ctx.globalAlpha=.45+pulse*.35;ctx.strokeStyle='#d8f4ff';ctx.beginPath();ctx.arc(sx,sy-20,13+pulse*5,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#1c2c40';ctx.strokeText('Star Shrine',sx,sy-40);ctx.fillStyle='#fff0d0';ctx.fillText('Star Shrine',sx,sy-40)}
function drawAtmosphere(){
 const kind=region().kind,colors={
  village:['#f4d58b','#e9a8ad'],forest:['#d9ef9a','#9ce8bd'],cave:['#a8e9f4','#7bb8e8'],ruins:['#e4c5a8','#b99ab9'],astral:['#fff0b5','#b9c8ff']
 }[kind]||['#fff0c0','#d7e7ff'];
 ctx.save();
 // Small, deterministic world-space motes give each region its own living atmosphere.
 for(let i=0;i<20;i++){
  const wx=(i*197+43)%(MAP_W*TILE),wy=(i*127+71)%(MAP_H*TILE);
  const sx=wx-cam.x,sy=wy-cam.y;
  if(sx<-12||sy<-12||sx>vw+12||sy>vh+12)continue;
  const phase=worldTime*(kind==='astral'?1.25:kind==='cave'?.62:kind==='ruins'?.38:.9)+i*1.71;
  const drift=Math.sin(phase*.7+i)*5,alpha=.22+.42*(.5+.5*Math.sin(phase));
  ctx.globalAlpha=alpha;ctx.fillStyle=colors[i%2];
  if(kind==='astral'){
   ctx.fillRect(Math.round(sx+drift)-1,Math.round(sy+Math.cos(phase)*4)-1,3,3);
   if(i%4===0){ctx.fillRect(sx+drift-4,sy-1,9,1);ctx.fillRect(sx+drift,sy-5,1,9)}
  }else if(kind==='cave'){
   ctx.beginPath();ctx.moveTo(sx+drift,sy-4);ctx.lineTo(sx+3+drift,sy);ctx.lineTo(sx+drift,sy+4);ctx.lineTo(sx-3+drift,sy);ctx.closePath();ctx.fill();
  }else if(kind==='ruins'){
   ctx.fillRect(Math.round(sx+drift),Math.round(sy+Math.cos(phase)*3),2,3);
  }else{
   ctx.fillRect(Math.round(sx+drift),Math.round(sy+Math.cos(phase)*4),2,2);
   if(kind==='forest'&&i%3===0){ctx.fillRect(sx+drift-2,sy,6,1);ctx.fillRect(sx+drift,sy-2,1,5)}
  }
 }
 ctx.globalAlpha=1;
 const tint=kind==='cave'?'#75c8ef':kind==='astral'?'#9b9eff':kind==='ruins'?'#c58d9b':kind==='forest'?'#8bd39a':'#f0d39a';
 const glow=ctx.createRadialGradient(vw*.5,vh*.48,Math.min(vw,vh)*.12,vw*.5,vh*.48,Math.max(vw,vh)*.72);
 glow.addColorStop(0,'#00000000');glow.addColorStop(1,tint+'24');
 ctx.fillStyle=glow;ctx.fillRect(0,0,vw,vh);
 ctx.restore();
}
function draw(){
 ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake=Math.max(0,shake-.5)}
 drawWorld();drawAtmosphere();
 for(const d of drops){const bob=Math.sin(worldTime*4+d.phase)*3;ctx.fillStyle=d.type==='crystal'?'#a5eff0':d.type==='potion'?'#e99aa7':'#a8d58a';ctx.fillRect(Math.round(d.x-cam.x)-4,Math.round(d.y-cam.y)-4+bob,8,8);ctx.fillStyle='#fff6';ctx.fillRect(Math.round(d.x-cam.x)-1,Math.round(d.y-cam.y)-5+bob,2,3)}
 for(const n of npcs){if(n.role==='chest')drawTreasureChest(n.x,n.y,!!game.flags['chest'+n.index]);else if(n.role==='shrine')drawStarShrine(n.x,n.y,!!game.flags['shrine'+n.index]);else if(n.role==='lore')drawLoreStone(n.x,n.y);else if(n.role==='vaultGate'||n.role==='vaultExit')drawVaultPortal(n.x,n.y,true);else if(n.role==='vaultChest')drawTreasureChest(n.x,n.y,!!game.flags.vaultCache);else drawPixelActor(n.x,n.y,'npc',n.color,n.name)}
 if(game.flags.arielle&&player.region!==4)drawPixelActor(companion.x,companion.y,'npc','#8bd9e7','Arielle');
 for(const shot of hostileShots){const sx=shot.x-cam.x,sy=shot.y-cam.y;ctx.fillStyle='#f5b1db';ctx.fillRect(sx-4,sy-4,8,8);ctx.fillStyle='#fff';ctx.fillRect(sx-1,sy-1,2,2)}
 for(const e of enemies){drawPixelActor(e.x,e.y,e.boss?'boss':e.kind,e.color||'#9b8bb7');const sx=e.x-cam.x,sy=e.y-cam.y;if(e.boss&&e.windup>0){const len=Math.hypot(e.windupDirX||0,e.windupDirY||0)||1;ctx.save();ctx.strokeStyle='#f4a6d8';ctx.globalAlpha=.35+.45*Math.sin(worldTime*24);ctx.lineWidth=3;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+(e.windupDirX/len)*Math.min(vw,340),sy+(e.windupDirY/len)*Math.min(vw,340));ctx.stroke();ctx.restore()}rounded(sx-19,sy-35,38,5,1,'#1a2639');rounded(sx-19,sy-35,38*e.hp/e.maxHp,5,1,e.boss?'#e08c9b':'#83c18d')}
 drawPixelActor(player.x,player.y,'player',invulnerable>0?'#c8e8ff':'#6d91c8');
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.strokeStyle=p.color;ctx.lineWidth=p.kind==='burst'?4:2;ctx.beginPath();ctx.arc(p.x-cam.x,p.y-cam.y,p.r||8,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1;
 for(const f of floating){ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillStyle=f.red?'#ffb0aa':'#f6df9e';ctx.fillText(f.text,f.x-cam.x,f.y-cam.y)}
 ctx.restore();
}

function frame(t){const dt=Math.min(.045,Math.max(0,(t-last)/1000));last=t;try{update(dt);musicUpdate(dt);if(gameStarted)draw()}catch(error){drawEmergencyScene(error)}requestAnimationFrame(frame)}
$('newGame').onclick=()=>startGame(true);$('continueGame').onclick=()=>startGame(false);$('continueGame').disabled=!localStorage.getItem('asteria-save-v2')&&!localStorage.getItem('asteria-save');
const saved=!!(localStorage.getItem('asteria-save-v2')||localStorage.getItem('asteria-save'));$('continueGame').style.opacity=saved?'1':'.45';
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys={};stick.x=0;stick.y=0;attackHeld=false;tapTarget=null;if(gameStarted)save(true);if(audioCtx&&audioCtx.state==='running')audioCtx.suspend().catch(()=>{})}else{last=performance.now()}});
addEventListener('pagehide',()=>{if(gameStarted)save(true)});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
requestAnimationFrame(frame);
})();