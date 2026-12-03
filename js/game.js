"use strict";
(() => {

/* ============================================================
   Helpers — Blitz3D-style trig works in degrees
   ============================================================ */
const RAD = Math.PI/180;
const sinD = a => Math.sin(a*RAD), cosD = a => Math.cos(a*RAD);
const rnd = (a,b) => a + Math.random()*(b-a);          // Rnd(a,b)
const rand = (a,b) => b===undefined ? 1+Math.floor(Math.random()*a) : a+Math.floor(Math.random()*(b-a+1)); // Rand(n) / Rand(a,b)
const wrap = a => ((a%360)+360)%360;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const $ = id => document.getElementById(id);

/* ============================================================
   Constants from the source
   ============================================================ */
const MAX_ITEMS = 10;                 // Items.bb: Const MaxItemAmount% = 10
const TICKS = 70;                     // FPSfactor = ElapsedTime*70
const EYE = 0.6;                      // MouseLook: camera is 0.6 above the collider centre
const COLLIDER_Y = 0.30;              // EntityRadius Collider, 0.15, 0.30
const RADIUS = 0.15;
const MOUSE_INC = 0.3, MOUSE_SENS = 0.0, MOUSE_SMOOTH = 1.0;   // mouselook_x_inc, default options


/* ============================================================
   Renderer glue — WebGL2 via js/engine.js
   ============================================================ */
const view = $('view');
const TANV = Math.tan(73.74*RAD/2);          // Blitz CameraZoom 1 on a 4:3 view => 73.7 deg vertical
let ASPECT = 16/9, ROOM = null, LightVolume = 1, TempLightVolume = 1;
const SPAWN = { x:14.0, y:2.75, z:4.0 };      // Main.bb:8452  r\obj + (3584, 704, 1024)*RoomScale

/* ============================================================
   Item templates (names / tempnames / behaviour from Items.bb + Main.bb)
   ============================================================ */
const TPL = {
  key1:{name:'Level 1 Key Card',tn:'key1',icon:'key1',w:.20,snd:'hard'},
  key3:{name:'Level 3 Key Card',tn:'key3',icon:'key3',w:.20,snd:'hard'},
  vest:{name:'Ballistic Vest',tn:'vest',icon:'vest',w:.46,snd:'soft'},
  finevest:{name:'Heavy Ballistic Vest',tn:'finevest',icon:'vest',w:.52,snd:'soft'},
  veryfinevest:{name:'Bulky Ballistic Vest',tn:'veryfinevest',icon:'vest',w:.56,snd:'soft'},
  hazmatsuit:{name:'Hazmat Suit',tn:'hazmatsuit',icon:'hazmat',w:.55,snd:'soft'},
  firstaid:{name:'First Aid Kit',tn:'firstaid',icon:'firstaid',w:.42,snd:'hard'},
  finefirstaid:{name:'Small First Aid Kit',tn:'finefirstaid',icon:'firstaid',w:.28,snd:'hard'},
  firstaid2:{name:'Blue First Aid Kit',tn:'firstaid2',icon:'firstaid2',w:.30,snd:'hard'},
  veryfinefirstaid:{name:'Strange Bottle',tn:'veryfinefirstaid',icon:'bottle',w:.22,snd:'hard'},
  gasmask:{name:'Gas Mask',tn:'gasmask',icon:'gasmask',w:.38,snd:'soft'},
  eyedrops:{name:'ReVision Eyedrops',tn:'eyedrops',icon:'eyedrops',w:.18,snd:'hard'},
  eyedropsred:{name:'RedVision Eyedrops',tn:'eyedrops',icon:'eyedropsred',w:.18,snd:'hard'},
  fineeyedrops:{name:'Eyedrops',tn:'fineeyedrops',icon:'eyedrops',w:.18,snd:'hard'},
  scp500:{name:'SCP-500-01',tn:'scp500',icon:'pill',w:.14,snd:'soft'},
  doc173:{name:'Document SCP-173',tn:'paper',icon:'paper',doc:'doc173',w:.32,snd:'paper'},
  bat:{name:'9V Battery',tn:'bat',icon:'bat9',w:.16,snd:'hard'},
  killbat:{name:'Strange Battery',tn:'killbat',icon:'batstrange',w:.18,snd:'hard'},
};
const MODEL = {   // CreateItemTemplate(name, tempname, objpath, invimg, imgpath, scale, texture)
  key1:['GFX/items/keycard.x',0.0004,'GFX/items/keycard1.jpg'], key3:['GFX/items/keycard.x',0.0004,'GFX/items/keycard3.jpg'],
  vest:['GFX/items/vest.x',0.02,'GFX/items/Vest.png'], finevest:['GFX/items/vest.x',0.022,'GFX/items/Vest.png'], veryfinevest:['GFX/items/vest.x',0.025,'GFX/items/Vest.png'],
  hazmatsuit:['GFX/items/hazmat.b3d',0.013,null],
  firstaid:['GFX/items/firstaid.x',0.05,null], finefirstaid:['GFX/items/firstaid.x',0.03,null], firstaid2:['GFX/items/firstaid.x',0.03,'GFX/items/firstaidkit2.jpg'],
  veryfinefirstaid:['GFX/items/eyedrops.b3d',0.002,'GFX/items/bottle.jpg'],
  gasmask:['GFX/items/gasmask.b3d',0.02,null],
  eyedrops:['GFX/items/eyedrops.b3d',0.0012,'GFX/items/eyedrops.jpg'], eyedropsred:['GFX/items/eyedrops.b3d',0.0012,'GFX/items/eyedropsred.jpg'], fineeyedrops:['GFX/items/eyedrops.b3d',0.0012,'GFX/items/eyedrops.jpg'],
  scp500:['GFX/items/pill.b3d',0.0001,null],
  doc173:['GFX/items/paper.x',0.003,null],
  bat:['GFX/items/Battery/Battery.x',0.008,null], killbat:['GFX/items/Battery/Battery.x',0.01,'GFX/items/Battery/Strange Battery.jpg'],
};
const ASSETS = {
  hud_blinkicon:'GFX/BlinkIcon.png', hud_sprinticon:'GFX/sprinticon.png', hud_sneakicon:'GFX/sneakicon.png', hud_hand:'GFX/handsymbol.png',
  key1:'GFX/items/INVkey1.jpg', key3:'GFX/items/INVkey3.jpg', vest:'GFX/items/INVvest.jpg', hazmat:'GFX/items/INVhazmat.jpg',
  firstaid:'GFX/items/INVfirstaid.jpg', firstaid2:'GFX/items/INVfirstaid2.jpg', bottle:'GFX/items/INVbottle.jpg', gasmask:'GFX/items/INVgasmask.jpg',
  eyedrops:'GFX/items/INVeyedrops.jpg', eyedropsred:'GFX/items/INVeyedropsred.jpg', pill:'GFX/items/INVpill.jpg', paper:'GFX/items/INVpaper.jpg',
  bat9:'GFX/items/Battery/INVbattery9v.jpg', batstrange:'GFX/items/Battery/INVbattery22900.jpg', doc173:'GFX/items/doc173.jpg',
};

/* ============================================================
   Game state (names follow the original globals)
   ============================================================ */

Object.assign(TPL, {
  key2:{name:'Level 2 Key Card',tn:'key2',icon:'key2',w:.20,snd:'hard'},
  key4:{name:'Level 4 Key Card',tn:'key4',icon:'key4',w:.20,snd:'hard'},
  key5:{name:'Level 5 Key Card',tn:'key5',icon:'key5',w:.20,snd:'hard'},
  card:{name:'Playing Card',tn:'misc',icon:'card',w:.20,snd:'hard'},
  mastercard:{name:'Mastercard',tn:'misc',icon:'mastercard',w:.20,snd:'hard'},
  quarter:{name:'Quarter',tn:'25ct',icon:'coin',w:.10,snd:'hard'},
  electronics:{name:'Electronical components',tn:'misc',icon:'electronics',w:.30,snd:'hard'},
  nav0:{name:'S-NAV 300 Navigator',tn:'nav',nav:0,icon:'navigator',w:.30,snd:'hard'},
  nav1:{name:'S-NAV Navigator',tn:'nav',nav:1,icon:'navigator',w:.30,snd:'hard'},
  nav2:{name:'S-NAV 310 Navigator',tn:'nav',nav:2,icon:'navigator',w:.30,snd:'hard'},
  nav3:{name:'S-NAV Navigator Ultimate',tn:'nav',nav:3,icon:'navigator',w:.30,snd:'hard'},
  bat18:{name:'18V Battery',tn:'18vbat',icon:'bat18',w:.20,snd:'hard'},
  supergasmask:{name:'Gas Mask',tn:'gasmask',sup:true,icon:'gasmask',w:.38,snd:'soft'},
  hazmatsuit2:{name:'Hazmat Suit',tn:'hazmatsuit',sup:true,icon:'hazmat',w:.55,snd:'soft'},
  supereyedrops:{name:'Eyedrops',tn:'supereyedrops',icon:'eyedrops',w:.18,snd:'hard'},
});
Object.assign(MODEL, {
  key2:['GFX/items/keycard.x',0.0004,'GFX/items/keycard2.jpg'], key4:['GFX/items/keycard.x',0.0004,'GFX/items/keycard4.jpg'], key5:['GFX/items/keycard.x',0.0004,'GFX/items/keycard5.jpg'],
  card:['GFX/items/keycard.x',0.0004,'GFX/items/card.jpg'], mastercard:['GFX/items/keycard.x',0.0004,'GFX/items/mastercard.jpg'],
  quarter:['GFX/items/key.b3d',0.0005,'GFX/items/coin.png'], electronics:['GFX/items/electronics.x',0.0011,null],
  nav0:['GFX/items/navigator.x',0.0008,null], nav1:['GFX/items/navigator.x',0.0008,null], nav2:['GFX/items/navigator.x',0.0008,null], nav3:['GFX/items/navigator.x',0.0008,null],
  bat18:['GFX/items/Battery/Battery.x',0.01,'GFX/items/Battery/Battery 18V.jpg'],
  supergasmask:['GFX/items/gasmask.b3d',0.021,null], hazmatsuit2:['GFX/items/hazmat.b3d',0.013,null],
  supereyedrops:['GFX/items/eyedrops.b3d',0.0012,'GFX/items/eyedrops.jpg'],
});
Object.assign(ASSETS, {
  key2:'GFX/items/INVkey2.jpg', key4:'GFX/items/INVkey4.jpg', key5:'GFX/items/INVkey5.jpg', card:'GFX/items/INVcard.jpg', mastercard:'GFX/items/INVmastercard.jpg',
  coin:'GFX/items/INVcoin.jpg', electronics:'GFX/items/INVelectronics.jpg', navigator:'GFX/items/INVnavigator.jpg', bat18:'GFX/items/Battery/INVbattery18v.jpg',
  hud_hand2:'GFX/handsymbol2.png', hud_blinkmeter:'GFX/BlinkMeter.jpg', hud_staminameter:'GFX/StaminaMeter.jpg',
  navframe:'GFX/items/Navigator.png', navb0:'GFX/navigator/roomborder0.png', navb1:'GFX/navigator/roomborder1.png', navb2:'GFX/navigator/roomborder2.png', navb3:'GFX/navigator/roomborder3.png', navbat:'GFX/navigator/batterymeter.png',
});
Object.assign(TPL, {
  scp714:{name:'SCP-714',tn:'scp714',icon:'inv714',w:.30,snd:'hard'},
  scp1025:{name:'SCP-1025',tn:'scp1025',icon:'inv1025',doc:'doc1025',w:.30,snd:'paper'},
  scp860:{name:'SCP-860',tn:'scp860',icon:'invkey',w:.10,snd:'hard'},
  scp1123:{name:'SCP-1123',tn:'1123',icon:'inv1123',w:.20,snd:'hard'},
  scp1499:{name:'SCP-1499',tn:'scp1499',icon:'inv1499',w:.30,snd:'soft'},
  nvgoggles:{name:'Night Vision Goggles',tn:'nvgoggles',icon:'invnv',w:.30,snd:'hard'},
  emptycup:{name:'Empty Cup',tn:'emptycup',icon:'invcup',w:.15,snd:'hard'},
  radio:{name:'Radio Transceiver',tn:'radio',icon:'invradio',w:.30,snd:'hard'},
  clipboard:{name:'Clipboard',tn:'clipboard',icon:'invclip',w:.30,snd:'paper'},
  badge:{name:"Emily Ross' Badge",tn:'badge',icon:'invbadge',doc:'docbadge',w:.05,snd:'paper'},
  doc372:{name:'Document SCP-372',tn:'paper',icon:'paper',doc:'doc372',w:.32,snd:'paper'},
  doc939:{name:'Document SCP-939',tn:'paper',icon:'paper',doc:'doc939',w:.32,snd:'paper'},
  scp427:{name:'SCP-427',tn:'scp427',icon:'inv427',w:.30,snd:'hard'},
  hand:{name:'Severed Hand',tn:'hand',icon:'invhand',w:.20,snd:'hard'}, hand2:{name:'Black Severed Hand',tn:'hand2',icon:'invhand2',w:.20,snd:'hard'},
  pill:{name:'Pill',tn:'pill',icon:'invpillwhite',w:.30,snd:'soft'},
  scp500death:{name:'Upgraded pill',tn:'scp500death',icon:'invpill',w:.30,snd:'soft'},
  leaflet:{name:'Leaflet',tn:'paper',icon:'paper',doc:'leaflet',w:.32,snd:'paper'},
  drawing:{name:'Drawing',tn:'paper',icon:'paper',doc:'doc1048',w:.32,snd:'paper'},
  doc1048:{name:'Document SCP-1048',tn:'paper',icon:'paper',doc:'doc1048',w:.32,snd:'paper'},
  doc1048a:{name:'Incident Report SCP-1048-A',tn:'paper',icon:'paper',doc:'doc1048a',w:.32,snd:'paper'},
  doc714:{name:'Document SCP-714',tn:'paper',icon:'paper',doc:'doc714',w:.32,snd:'paper'},
  doc427:{name:'Document SCP-427',tn:'paper',icon:'paper',doc:'doc427',w:.32,snd:'paper'},
  doc1123:{name:'Document SCP-1123',tn:'paper',icon:'paper',doc:'doc1123',w:.32,snd:'paper'},
  doc1162:{name:'Document SCP-1162',tn:'paper',icon:'paper',doc:'doc1162',w:.32,snd:'paper'},
  doc1499:{name:'Document SCP-1499',tn:'paper',icon:'paper',doc:'doc1499',w:.32,snd:'paper'},
  doc500:{name:'Document SCP-500',tn:'paper',icon:'paper',doc:'doc500',w:.32,snd:'paper'},
  doc012:{name:'Document SCP-012',tn:'paper',icon:'paper',doc:'doc012',w:.32,snd:'paper'},
});
Object.assign(MODEL, {
  scp714:['GFX/items/scp714.b3d',0.3,null], scp1025:['GFX/items/scp1025.b3d',0.1,null], scp860:['GFX/items/key.b3d',0.001,null],
  scp1123:['GFX/items/HGIB_Skull1.b3d',0.015,null], scp1499:['GFX/items/SCP-1499.b3d',0.023,null], scp427:['GFX/items/427.b3d',0.001,null], hand:['GFX/items/severedhand.b3d',0.04,null], hand2:['GFX/items/severedhand.b3d',0.04,'GFX/items/shand2.png'], pill:['GFX/items/pill.b3d',0.0001,null], scp500death:['GFX/items/pill.b3d',0.0001,null], nvgoggles:['GFX/items/NVG.b3d',0.02,null],
  emptycup:['GFX/items/cup.x',0.04,null], radio:['GFX/items/radio.x',1.0,null], clipboard:['GFX/items/clipboard.b3d',0.003,null],
  badge:['GFX/items/badge.x',0.0001,'GFX/items/badge1_tex.jpg'],
  doc372:['GFX/items/paper.x',0.003,null], doc939:['GFX/items/paper.x',0.003,null], doc1048:['GFX/items/paper.x',0.003,null], drawing:['GFX/items/paper.x',0.003,null], leaflet:['GFX/items/paper.x',0.003,null], doc1048a:['GFX/items/paper.x',0.003,null],
  doc714:['GFX/items/paper.x',0.003,null], doc427:['GFX/items/paper.x',0.003,null], doc1123:['GFX/items/paper.x',0.003,null], doc1162:['GFX/items/paper.x',0.003,null],
  doc1499:['GFX/items/paper.x',0.003,null], doc500:['GFX/items/paper.x',0.003,null], doc012:['GFX/items/paper.x',0.003,null],
});
Object.assign(ASSETS, {
  inv714:'GFX/items/INV714.jpg', inv1025:'GFX/items/INV1025.jpg', invkey:'GFX/items/INVkey.jpg', inv1123:'GFX/items/INV1123.jpg', inv1499:'GFX/items/INVscp1499.jpg', inv427:'GFX/items/INVscp427.jpg', invhand:'GFX/items/INVhand.jpg', invhand2:'GFX/items/INVhand2.jpg', invpill:'GFX/items/INVpill.jpg', invpillwhite:'GFX/items/INVpillwhite.jpg',
  invnv:'GFX/items/INVnightvision.jpg', invcup:'GFX/items/INVcup.jpg', invradio:'GFX/items/INVradio.jpg', invclip:'GFX/items/INVclipboard.jpg', invbadge:'GFX/items/INVbadge.jpg',
  doc1025:'GFX/items/1025/1025_0.jpg', docbadge:'GFX/items/badge1.jpg',
  doc372:'GFX/items/doc372.jpg', doc939:'GFX/items/doc939.jpg', doc1048:'GFX/items/doc1048.jpg', leaflet:'GFX/items/leaflet.jpg', doc1048a:'GFX/items/doc1048a.jpg', doc714:'GFX/items/doc714.jpg', doc427:'GFX/items/doc427.jpg',
  doc1123:'GFX/items/doc1123.jpg', doc1162:'GFX/items/doc1162.jpg', doc1499:'GFX/items/doc1499.png', doc500:'GFX/items/doc500.png', doc012:'GFX/items/doc012.jpg',
});

const S = {};
let items = [];                 // world items
const Inventory = new Array(MAX_ITEMS).fill(null);
let F = 1;                      // FPSfactor
let started = false, locked = false, fallbackLook = false;
let nowMs = 0;
const keys = {}, hit = {};      // KeyDown / KeyHit
const stick = { up:false, dn:false, l:false, r:false };   // virtual joystick -> same inputs as WASD
let touchMode = false;
let mouseHit1 = false, mouseHit2 = false, lastHit1 = 0, doubleClick = false;
let rawDX = 0, rawDY = 0;
let lastItemId = 0;
let ClosestItem = null;
let flashT = 0, hitT = 0;

function resetState(){
  Object.assign(S, {
    x:SPAWN.x, y:SPAWN.y, z:SPAWN.z, yaw:0, pitch:0, mx1:0, my1:0, DropSpeed:0,
    Stamina:100, StaminaEffect:1, StaminaEffectTimer:0,
    Injuries:0, Bloodloss:0, Infect:0, DeathTimer:0,
    Crouch:0, CrouchState:0, CurrSpeed:0, Shake:0,
    BLINKFREQ:560, BlinkTimer:560, BlinkEffect:1, BlinkEffectTimer:0, EyeStuck:0, EyeIrritation:0,
    BlurTimer:0, BlurVolume:0, CameraShake:0, CurrCameraZoom:0,
    KillTimer:0, KillAnim:0, HeadDropSpeed:0, headY:0,
    HeartBeatRate:0, HeartBeatVolume:0, HeartBeatTimer:0,
    WearingGasMask:0, WearingHazmat:0, WearingVest:0,
    Msg:'', MsgTimer:0, DeathMSG:'', InvOpen:false, SelectedItem:null,
    GodMode:false, Debug:false, deadShown:false, zoneTimer:0, camY:SPAWN.y+EYE, up:0, roll:0,
    SuperMan:false, SuperManTimer:0, invertMouse:false
  });
  Inventory.fill(null);
  items = [];
  // place the demo items on the floor in front of the spawn point
  const put = (t,x,z)=>{ const tp=TPL[t]; const g = Eng.groundAt(x, SPAWN.y-0.5, z, 12); items.push({ id:++lastItemId, t:tp, name:tp.name, x, z, y:(g?g.y:SPAWN.y-0.3)+0.01, vy:0, yaw:rand(0,359), picked:false, state:0, dist:99 }); };
  for(const [t,x,z] of ITEM_SPOTS) put(t,x,z);
  if(DOOR_MODELS['Door01.x']) resetDoors(); init914(); initSpecials(); scpInit(); initNav(); clearDecals(); hideMsg();
}

/* ============================================================
   Message / HUD helpers
   ============================================================ */
function setMsg(t, ticks){ S.Msg = t; S.MsgTimer = ticks; }
function hideMsg(){ S.Msg=''; S.MsgTimer=0; }

/* ============================================================
   Audio — the game's own .ogg files (SFX/…), synth only as a fallback
   ============================================================ */
let AC = null, master = null, noiseB = null;
function audio(){
  if(AC) return AC;
  AC = Eng.audio.init(); if(!AC) return null; master = Eng.audio.master;
  noiseB = AC.createBuffer(1, AC.sampleRate*1.5, AC.sampleRate);
  const d = noiseB.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
  return AC;
}
function noiseBurst(dur, vol, freq, type='lowpass', q=0.8, attack=.003){
  if(!audio()) return;
  const src = AC.createBufferSource(); src.buffer = noiseB; src.playbackRate.value = rnd(.85,1.15);
  const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = AC.createGain(); const t = AC.currentTime;
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(vol,t+attack); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t, rnd(0,.6), dur+.05);
}
function tone(f0, f1, dur, vol, type='sine'){
  if(!audio()) return;
  const o = AC.createOscillator(); o.type = type; const g = AC.createGain(); const t = AC.currentTime;
  o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+.02);
}

const synth = {
  step(vol, run){ noiseBurst(run?.09:.12, vol*(run?.34:.22), run?520:360, 'lowpass', .7); tone(run?90:70, 40, .08, vol*.1); },
  pick(kind){ if(kind==='paper') noiseBurst(.12,.16,3000,'highpass'); else if(kind==='soft') noiseBurst(.1,.22,900,'lowpass'); else { noiseBurst(.05,.2,2400,'bandpass',2); tone(900,500,.05,.05,'square'); } },
  beat(vol){ tone(60,38,.13,vol*.9); setTimeout(()=>tone(52,34,.16,vol*.7),190); },
  breath(vol){ noiseBurst(.7,vol*.28,700,'bandpass',.6,.25); },
  shot(){ noiseBurst(.18,.5,3000,'highpass'); tone(140,40,.2,.45,'sawtooth'); },
  bullethit(){ noiseBurst(.12,.4,500,'lowpass'); tone(90,30,.2,.4); },
  drip(){ tone(1400,500,.06,.05); },
  zap(){ noiseBurst(.3,.3,1500,'bandpass',3); tone(300,60,.3,.25,'square'); },
};
const smp = (p, vol=1, rate=1) => Eng.audio.play(p, { vol, rate });
const sfx = {
  step(vol, run, metal){ const f = (metal ? (run?'RunMetal':'StepMetal') : (run?'Run':'Step')) + rand(1,8); if(!smp('SFX/Step/'+f+'.ogg', vol*(run?.9:.7))) synth.step(vol, run); },
  pick(kind){ const n = kind==='soft' ? 2 : 0; if(!smp('SFX/Interact/PickItem'+n+'.ogg', .8)) synth.pick(kind); },
  beat(vol){ if(!smp('SFX/Character/D9341/Heartbeat.ogg', Math.min(vol,1))) synth.beat(vol); },
  breath(vol){ const g = S.WearingGasMask || S.WearingHazmat; if(!smp('SFX/Character/D9341/breath'+rand(0,4)+(g?'gas':'')+'.ogg', Math.min(vol*1.2,1))) synth.breath(vol); },
  shot(){ if(!smp('SFX/General/Gunshot.ogg', .7)) synth.shot(); },
  bullethit(){ if(!smp('SFX/General/BulletHit.ogg', .8)) synth.bullethit(); },
  damage(){ if(!smp('SFX/Character/D9341/Damage1.ogg', .9)) synth.bullethit(); },
  drip(){ if(!smp('SFX/Character/D9341/BloodDrip'+rand(0,3)+'.ogg', .5)) synth.drip(); },
  zap(){ synth.zap(); },
  use(){ if(!smp('SFX/Interact/PickItem0.ogg', .5, .9)) noiseBurst(.08,.15,1800,'bandpass',1.5); },
  done(){ },
};

/* ============================================================
   Port of: CurveValue (Main.bb 10598)
   ============================================================ */
function curve(n, old, s){
  if(F === 0) return old;
  return n < old ? Math.max(old + (n-old)*(1/s*F), n) : Math.min(old + (n-old)*(1/s*F), n);
}

/* ============================================================
   Port of: Kill / Shoot / damage
   ============================================================ */
function kill(){
  if(S.GodMode) return;
  if(S.KillTimer >= 0){
    S.KillAnim = rand(0,1);
    S.KillTimer = Math.min(-1, S.KillTimer);
    S.HeadDropSpeed = 0; S.headY = S.camY; S.headP = 0; S.hx = S.x; S.hz = S.z; S.headYaw = S.yaw;
    sfx.damage();
    S.SelectedItem = null; S.InvOpen = false; showInv(false);
  }
}
// NPCs.bb: Function Shoot(...) — damage model with/without vest, verbatim ranges
function shoot(hitProb){
  sfx.shot(); LightVolume = TempLightVolume*1.2;   // NPCs.bb Shoot: muzzle light
  if(S.GodMode) return;
  if(Math.random() <= hitProb){
    S.jolt = [rnd(-3,3), rnd(-3,3)];   // TurnEntity Camera, Rnd(-3,3), Rnd(-3,3), 0 (lasts the one frame it is rendered)
    let m = '';
    if(S.WearingVest > 0){
      if(S.WearingVest === 1){
        switch(rand(8)){
          case 1: case 2: case 3: case 4: case 5: S.BlurTimer=500; S.Stamina=0; m='A bullet penetrated your vest, making you gasp.'; S.Injuries+=rnd(.1,.5); break;
          case 6: S.BlurTimer=500; m='A bullet hit your left leg.'; S.Injuries+=rnd(.8,1.2); break;
          case 7: S.BlurTimer=500; m='A bullet hit your right leg.'; S.Injuries+=rnd(.8,1.2); break;
          case 8: S.BlurTimer=500; S.Stamina=0; m='A bullet struck your neck, making you gasp.'; S.Injuries+=rnd(1.2,1.6); break;
        }
      } else {
        if(rand(10) === 1){ S.BlurTimer=500; S.Stamina-=1; m='A bullet hit your chest. The vest absorbed some of the damage.'; S.Injuries+=rnd(.8,1.1); }
        else { m='A bullet hit your chest. The vest absorbed most of the damage.'; S.Injuries+=rnd(.1,.5); }
      }
      if(S.Injuries >= 5 && rand(3) === 1) kill();
    } else {
      switch(rand(6)){
        case 1: S.DeathMSG='Subject killed by a single gunshot in the test room.'; kill(); break;
        case 2: S.BlurTimer=500; m='A bullet hit your left leg.'; S.Injuries+=rnd(.8,1.2); break;
        case 3: S.BlurTimer=500; m='A bullet hit your right leg.'; S.Injuries+=rnd(.8,1.2); break;
        case 4: S.BlurTimer=500; m='A bullet hit your right shoulder.'; S.Injuries+=rnd(.8,1.2); break;
        case 5: S.BlurTimer=500; m='A bullet hit your left shoulder.'; S.Injuries+=rnd(.8,1.2); break;
        case 6: S.BlurTimer=500; m='A bullet hit your right shoulder.'; S.Injuries+=rnd(2.5,4.0); break;
      }
    }
    if(S.MsgTimer < 64*4 && m){ setMsg(m, TICKS*6); }
    S.Injuries = Math.min(S.Injuries, 4.0);
    sfx.bullethit();
  }
}

/* ============================================================
   Inventory helpers — Items.bb
   ============================================================ */
const hasTn = (tn) => Inventory.some(i=>i && i.t.tn===tn);
const isVest = i => i && (i.t.tn==='vest'||i.t.tn==='finevest');
const isHaz  = i => i && i.t.tn==='hazmatsuit';

function removeItem(it){
  for(let n=0;n<MAX_ITEMS;n++) if(Inventory[n]===it){ Inventory[n]=null; break; }
  if(S.SelectedItem === it){
    switch(it.t.tn){
      case 'scp427': S.I427=0; break;
      case 'scp1499': S.Wearing1499=0; break;
      case 'scp714': S.Wearing714=0; break;
      case 'nvgoggles': S.NV=0; $('nvov').style.display='none'; break;
      case 'gasmask': S.WearingGasMask=0; break;
      case 'vest': case 'finevest': S.WearingVest=0; break;
      case 'hazmatsuit': S.WearingHazmat=0; break;
    }
    S.SelectedItem = null;
  }
  items = items.filter(x=>x!==it);
}

// Items.bb: PickItem
function pickItem(it){
  let full = true;
  for(let n=0;n<MAX_ITEMS;n++) if(!Inventory[n]){ full=false; break; }
  if(S.WearingHazmat > 0){ setMsg('You cannot pick up any items while wearing a hazmat suit.', TICKS*5); return; }
  if(full){ setMsg('You cannot carry any more items.', TICKS*5); return; }
  let slot = Inventory.indexOf(null);
  switch(it.t.tn){
    case '1123': trigger1123(); return;
    case 'killbat':
      flashT = 1; sfx.zap();
      S.DeathMSG = 'Subject D-9341 found dead inside SCP-914\'s output booth next to what appears to be an ordinary nine-volt battery. The subject is covered in severe electrical burns, and assumed to be killed via an electrical shock caused by the battery. The battery has been stored for further study.';
      kill(); break;
    case 'veryfinevest':
      setMsg('The vest is too heavy to pick up.', TICKS*6); return;
    case 'firstaid': case 'finefirstaid': case 'firstaid2': it.state = 0; break;
    case 'hazmatsuit': {
      let can = true;
      for(const o of Inventory){ if(!o) continue;
        if(o.t.tn==='hazmatsuit'){ can=false; break; }
        if(o.t.tn==='vest'||o.t.tn==='finevest'){ can = 2; break; } }
      if(can===false){ setMsg('You are not able to wear two hazmat suits at the same time.', TICKS*5); return; }
      if(can===2){ setMsg('You are not able to wear a vest and a hazmat suit at the same time.', TICKS*5); return; }
      S.SelectedItem = it; break; }
    case 'vest': case 'finevest': {
      let can = true;
      for(const o of Inventory){ if(!o) continue;
        if(o.t.tn==='vest'||o.t.tn==='finevest'){ can=false; break; }
        if(o.t.tn==='hazmatsuit'){ can = 2; break; } }
      if(can===false){ setMsg('You are not able to wear two vests at the same time.', TICKS*5); return; }
      if(can===2){ setMsg('You are not able to wear a vest and a hazmat suit at the same time.', TICKS*5); return; }
      S.SelectedItem = it; break; }
  }
  if(S.KillTimer < 0) return;
  sfx.pick(it.t.snd);
  it.picked = true;
  Inventory[slot] = it;
}

// Items.bb: DropItem
function dropItem(it, sound=true){
  if(S.WearingHazmat > 0){ setMsg('You cannot drop any items while wearing a hazmat suit.', TICKS*5); return; }
  if(sound) sfx.pick(it.t.snd);
  const yaw = S.yaw + rnd(-20,20);
  it.x = S.x + (-sinD(S.yaw))*0.1; it.z = S.z + cosD(S.yaw)*0.1;
  it.y = S.camY - 0.1; it.vy = 0; it.picked = false; it.yaw = rand(0,359);
  for(let z=0;z<MAX_ITEMS;z++) if(Inventory[z]===it) Inventory[z]=null;
  switch(it.t.tn){
    case 'scp427': S.I427=0; break;
    case 'scp1499': S.Wearing1499=0; break;
    case 'scp714': S.Wearing714=0; break;
    case 'nvgoggles': S.NV=0; $('nvov').style.display='none'; break;
    case 'gasmask': S.WearingGasMask=0; break;
    case 'hazmatsuit': S.WearingHazmat=0; break;
    case 'vest': case 'finevest': S.WearingVest=0; break;
  }
}


/* ============================================================
   Port of: MovePlayer (Main.bb 4041) — stamina, sprint, crouch, injuries, bloodloss, gravity + collision
   ============================================================ */
function movePlayer(){
  let Sprint = 1.0, Speed = 0.018, temp;
  const sprintKey = keys.ShiftLeft || keys.ShiftRight;
  const dead = S.KillTimer < 0;
  if(S.SuperMan){
    Speed *= 3;
    S.SuperManTimer = (S.SuperManTimer||0) + F;
    S.CameraShake = sinD(S.SuperManTimer/5.0) * (S.SuperManTimer/1500.0);
    if(S.SuperManTimer > 70*50){
      S.DeathMSG = 'A Class D jumpsuit found in [DATA REDACTED]. Upon further examination, the jumpsuit was found to be filled with 12.5 kilograms of blue ash-like substance. Chemical analysis of the substance remains non-conclusive. Most likely related to SCP-914.';
      kill();
    } else S.BlurTimer = 500;
  }

  if(S.DeathTimer > 0){ S.DeathTimer -= F; if(S.DeathTimer < 1) S.DeathTimer = -1; }
  else if(S.DeathTimer < 0) kill();

  // stamina regen (faster when standing still)
  if(S.CurrSpeed > 0) S.Stamina = Math.min(S.Stamina + 0.15*F/1.25, 100);
  else S.Stamina = Math.min(S.Stamina + 0.15*F*1.25, 100);
  if(S.WearingGasMask === 2 || S.WearingHazmat === 2) S.Stamina = Math.min(100, S.Stamina + (100.0-S.Stamina)*0.01*F);   // Main.bb ~4504: super gas mask / super hazmat suit

  if(S.StaminaEffectTimer > 0) S.StaminaEffectTimer -= F/70;
  else if(S.StaminaEffect !== 1.0) S.StaminaEffect = 1.0;

  // out-of-breath sounds while holding sprint
  if(sprintKey && !dead){
    if(S.Stamina < 50){ S._breathT = (S._breathT||0) - F; if(S._breathT <= 0){ sfx.breath(Math.min((70-S.Stamina)/70,1)); S._breathT = S.Stamina<5 ? 55 : 90; } }
  }

  if(hasTn('finevest')) S.Stamina = Math.min(S.Stamina, 60);
  if(S.Wearing714) S.Stamina = Math.min(S.Stamina, 10);

  if(Math.abs(S.CrouchState - S.Crouch) < 0.001) S.CrouchState = S.Crouch;
  else S.CrouchState = curve(S.Crouch, S.CrouchState, 10.0);

  const mvUp = keys.KeyW||stick.up, mvDn = keys.KeyS||stick.dn, mvL = keys.KeyA||stick.l, mvR = keys.KeyD||stick.r;
  if(S.NoClip && !dead){ const sp = ((keys.ShiftLeft||keys.ShiftRight) ? 0.3 : 0.09)*F, fw = (mvUp?1:0) - (mvDn?1:0), sd = (mvL?1:0) - (mvR?1:0), cp = cosD(S.pitch), vv = (keys.Space?1:0) - ((keys.KeyC||keys.ControlLeft)?1:0);
    S.x += (-sinD(S.yaw)*cp*fw + -cosD(S.yaw)*sd)*sp; S.z += (cosD(S.yaw)*cp*fw + -sinD(S.yaw)*sd)*sp; S.y += (-sinD(S.pitch)*fw + vv)*sp;
    S.DropSpeed = 0; S.CurrSpeed = 0; S.camY = S.y + 0.6; return; }
  if(!dead && (mvUp || mvDn || mvL || mvR || S.ForceMove > 0)){
    if(S.Crouch === 0 && sprintKey && S.Stamina > 0.0){
      Sprint = 2.5;
      S.Stamina -= F * 0.4 * S.StaminaEffect;
      if(S.Stamina <= 0) S.Stamina = -20.0;
    }
    if(S.SelectedItem){
      const tn = S.SelectedItem.t.tn;
      if(tn==='firstaid'||tn==='finefirstaid'||tn==='firstaid2') Sprint = 0;
    }
    temp = (S.Shake % 360);
    S.Shake = (S.Shake + F * Math.min(Sprint, 1.5) * 7) % 720;
    if(temp < 180 && (S.Shake % 360) >= 180 && S.KillTimer >= 0){
      const run = Sprint !== 1.0;
      { const g = Eng.groundAt(S.x, S.y, S.z, 1); sfx.step(1.0 - S.Crouch*0.6, run, g && Eng.stepClass(g.surf) === 1); S.PSV = Math.max(run ? 4.0 : 2.5 - S.Crouch*0.6, S.PSV || 0); }
    }
  }

  if(hit.KeyC || hit.ControlLeft){ if(!dead) S.Crouch = S.Crouch ? 0 : 1; }

  if(S.ForceMove > 0) Speed *= S.ForceMove;
  let temp2 = (Speed * Sprint) / (1.0 + S.CrouchState);
  temp2 = temp2 / Math.max((S.Injuries + 3.0)/3.0, 1.0);
  if(S.Injuries > 0.5) temp2 = temp2 * Math.min((sinD(S.Shake/2) + 1.2), 1.0);

  let moving = false, angle = 0;
  if(!dead){
    if(mvDn){ moving = true; angle = 180; if(mvL) angle = 135; if(mvR) angle = -135; }
    else if(mvUp){ moving = true; angle = 0; if(mvL) angle = 45; if(mvR) angle = -45; }
    else { if(mvL){ angle = 90; moving = true; } if(mvR){ angle = -90; moving = true; } }
    if(!moving && S.ForceMove > 0){ moving = true; angle = S.ForceAngle || 0; }
  }
  S.ForceMove = 0;
  angle = wrap(S.yaw + angle + 90.0);

  if(moving) S.CurrSpeed = curve(temp2, S.CurrSpeed, 20.0);
  else S.CurrSpeed = Math.max(curve(0.0, S.CurrSpeed - 0.1, 1.0), 0.0);

  if(!dead){
    const P = [S.x, S.y, S.z];
    let fl = Eng.moveCollider(P, cosD(angle) * S.CurrSpeed * F, 0, sinD(angle) * S.CurrSpeed * F).floor;
    const g = Eng.groundAt(P[0], P[1], P[2], 1.0);
    if(fl || (g && P[1] - g.y < 0.33 && S.DropSpeed <= 0)){
      if(S.DropSpeed < -0.07){ const gg = g || {surf:-1}; sfx.step(1.0, false, Eng.stepClass(gg.surf) === 1); }
      S.DropSpeed = 0;
    } else S.DropSpeed = Math.min(Math.max(S.DropSpeed - 0.006 * F, -2.0), 0.0);
    if(S.DropSpeed !== 0) fl = Eng.moveCollider(P, 0, S.DropSpeed * F, 0).floor;
    S.x = P[0]; S.y = P[1]; S.z = P[2];
  }

  // --- injuries -> bloodloss (Main.bb 4296-4339)
  if(S.Injuries > 1.0){
    const prev = S.Bloodloss;
    S.BlurTimer = Math.max(Math.max(sinD(nowMs/100.0)*S.Bloodloss*30.0, S.Bloodloss*2*(2.0-S.CrouchState)), S.BlurTimer);
    if(!S.I427 && !(S.T427 >= 70*360)) S.Bloodloss = Math.min(S.Bloodloss + (Math.min(S.Injuries,3.5)/300.0)*F, 100);
    if(prev <= 60 && S.Bloodloss > 60){ setMsg('You are feeling faint from the amount of blood you have lost.', TICKS*4); }
  }
  if(S.Bloodloss > 0){
    if(rnd(0,200) < Math.min(S.Injuries,4.0)){ sfx.drip(); bloodDrip(); }
    if(S.Injuries <= 1.0) S.Bloodloss = Math.max(0, S.Bloodloss - 0.02*F);   // port addition: once the bleeding has stopped the blood loss wears off (the original never lowers it again)
    S.CurrCameraZoom = Math.max(S.CurrCameraZoom, (sinD(nowMs/20.0)+1.0)*S.Bloodloss*0.2);
    if(S.Bloodloss > 60) S.Crouch = 1;
    if(S.Bloodloss >= 100){ if(!S.DeathMSG) S.DeathMSG = 'Subject bled out in the test room.'; kill(); S.HeartBeatVolume = 0; }
    else if(S.Bloodloss > 80.0){
      S.HeartBeatRate = Math.max(150-(S.Bloodloss-80)*5, S.HeartBeatRate);
      S.HeartBeatVolume = Math.max(S.HeartBeatVolume, 0.75+(S.Bloodloss-80.0)*0.0125);
    } else if(S.Bloodloss > 35.0){
      S.HeartBeatRate = Math.max(70+S.Bloodloss, S.HeartBeatRate);
      S.HeartBeatVolume = Math.max(S.HeartBeatVolume, (S.Bloodloss-35.0)/60.0);
    }
  }

  if(hit.Space) S.BlinkTimer = 0;
  if(keys.Space && S.BlinkTimer < -10) S.BlinkTimer = -10;

  if(S.HeartBeatVolume > 0){
    if(S.HeartBeatTimer <= 0){ sfx.beat(S.HeartBeatVolume); S.HeartBeatTimer = 70.0*(60.0/Math.max(S.HeartBeatRate,1.0)); }
    else S.HeartBeatTimer -= F;
    S.HeartBeatVolume = Math.max(S.HeartBeatVolume - F*0.05, 0);
  }
}


/* ============================================================
   Port of: MouseLook (Main.bb 4370)
   ============================================================ */
function mouseLook(){
  S.CameraShake = Math.max(S.CameraShake - (F/10), 0);
  S.CurrCameraZoom = Math.max(S.CurrCameraZoom - F, 0);
  if(S.KillTimer >= 0){
    const up = (sinD(S.Shake) / (20.0 + S.CrouchState*20.0)) * 0.6;
    const roll = Math.max(Math.min(sinD(S.Shake/2)*2.5*Math.min(S.Injuries+0.25,3.0), 8.0), -8.0);
    S.up = up; S.roll = roll;
    S.camY = S.y + up + EYE + S.CrouchState * -0.3;

    S.mx1 = curve(rawDX * (MOUSE_SENS + 0.6), S.mx1, (6.0/(MOUSE_SENS+1.0))*MOUSE_SMOOTH);
    S.my1 = curve(rawDY * (MOUSE_SENS + 0.6), S.my1, (6.0/(MOUSE_SENS+1.0))*MOUSE_SMOOTH);
    // arrow keys look (always available; essential when the browser blocks pointer-lock)
    if(keys.ArrowLeft)  S.mx1 -= 0.7*F; if(keys.ArrowRight) S.mx1 += 0.7*F;
    if(keys.ArrowUp)    S.my1 -= 0.5*F; if(keys.ArrowDown)  S.my1 += 0.5*F;
    const yawD = S.mx1 * MOUSE_INC / (1.0 + S.WearingVest);
    const pitchD = (S.invertMouse ? -S.my1 : S.my1) * MOUSE_INC / (1.0 + S.WearingVest);
    S.yaw = wrap(S.yaw - yawD);
    S.pitch = clamp(S.pitch + pitchD, -70, 70);
  } else {
    // death: Main.bb MouseLook Else-branch — the Head pivot falls, the camera follows it
    const floorY = S.y - COLLIDER_Y + 0.12;
    if(S.headY <= floorY + 0.01){ S.HeadDropSpeed = 0; }
    else {
      const sg = S.KillAnim === 0 ? 1 : -1, d = S.HeadDropSpeed * sg, cp = cosD(S.headP);
      S.hx += -sinD(S.headYaw)*cp*d; S.hz += cosD(S.headYaw)*cp*d; S.headY = Math.max(S.headY - sinD(S.headP)*d, floorY);
      S.headP = curve(S.KillAnim === 0 ? -90 : 90, S.headP, 20);
      S.pitch = curve(clamp(S.headP + (S.KillAnim === 0 ? -40 : 40), -90, 90), S.pitch, 40);
      S.HeadDropSpeed -= 0.002 * F;
    }
    S.camY = S.headY;
    S.pitch += (S.invertMouse ? -rawDY : rawDY) * 0.05 * F; S.yaw = wrap(S.yaw - rawDX * 0.15 * F);
    S.KillTimer -= F*0.8;
  }
  rawDX = 0; rawDY = 0;
}


/* ============================================================
   Port of: UpdateItems / ClosestItem
   ============================================================ */
function updateItems(){
  ClosestItem = null;
  const fx = -sinD(S.yaw), fz = cosD(S.yaw);
  let best = 99;
  for(const i of items){
    if(i.picked) continue;
    // gravity (Items.bb: DropSpeed - 0.0004*FPSfactor), collider radius 0.01
    const gr = Eng.groundAt(i.x, i.y + 0.02, i.z, 30), floorY = (gr ? gr.y : -50) + 0.01;
    if(i.y > floorY + 1e-4 || i.vy !== 0){
      i.vy -= 0.0004 * F; i.y += i.vy * F;
      if(i.y <= floorY){ i.y = floorY; i.vy = 0; }
    }
    const dx = i.x - S.x, dz = i.z - S.z, dy = i.y - S.camY;
    i.dist = Math.hypot(dx,dz,dy);
    if(i.dist < 1.2 && !S.InvOpen){
      // EntityInView(item, Camera): test against the full pitched view frustum
      const cp = cosD(S.pitch), sp = sinD(S.pitch);
      const depth = dx*fx*cp - dy*sp + dz*fz*cp;
      const side  = dx*cosD(S.yaw) + dz*sinD(S.yaw);
      const upv   = dx*fx*sp + dy*cp + dz*fz*sp;
      const inView = depth > 0.05 && Math.abs(side/depth) < TANV*ASPECT*1.05 && Math.abs(upv/depth) < TANV*1.05;
      if(inView && Eng.segClear(S.x,S.camY,S.z,i.x,i.y+0.03,i.z) && i.dist < best){ best = i.dist; ClosestItem = i; }
    }
    if(i.y < -35) { removeItem(i); }
  }
  if(ClosestItem && (mouseHit1 || hit.KeyE)) pickItem(ClosestItem);
}

/* ============================================================
   Port of: the item-use part of UpdateGUI (Main.bb ~5600-7100)
   ============================================================ */
function canUse(hazmatOk, gasOk, eyeOk){
  if(!hazmatOk && S.WearingHazmat){ setMsg("You can't use that item while wearing a hazmat suit.", TICKS*5); return false; }
  if(!gasOk && S.WearingGasMask){ setMsg("You can't use that item while wearing a gas mask.", TICKS*5); return false; }
  return true;
}
const heldUI = { shown:false };
function updateHeld(){
  const it = S.SelectedItem;
  let showProg = null;
  if(it && !S.InvOpen){
    const tn = it.t.tn;
    switch(tn){
      case 'firstaid': case 'finefirstaid': case 'firstaid2':
        if(S.Bloodloss === 0 && S.Injuries === 0){
          setMsg('You do not need to use a first aid kit right now.', TICKS*5); S.SelectedItem = null; break; }
        if(canUse(false,true,true)){
          S.CurrSpeed = curve(0, S.CurrSpeed, 5.0);
          S.Crouch = 1;
          it.state = Math.min(it.state + (F/5.0), 100);
          showProg = it.state;
          if(it.state === 100){
            if(tn === 'finefirstaid'){
              S.Bloodloss = 0; S.Injuries = Math.max(0, S.Injuries - 2.0);
              if(S.Injuries === 0) setMsg('You bandaged the wounds and took a painkiller. You feel fine.', TICKS*5);
              else if(S.Injuries > 1.0) setMsg('You bandaged the wounds and took a painkiller, but you were not able to stop the bleeding.', TICKS*5);
              else setMsg('You bandaged the wounds and took a painkiller, but you still feel sore.', TICKS*5);
              removeItem(it);
            } else {
              S.Bloodloss = Math.max(0, S.Bloodloss - rand(10,20));
              if(S.Injuries >= 2.5){ setMsg('The wounds were way too severe to staunch the bleeding completely.', TICKS*5); S.Injuries = Math.max(2.5, S.Injuries - rnd(.3,.7)); }
              else if(S.Injuries > 1.0){
                S.Injuries = Math.max(0.5, S.Injuries - rnd(.5,1.0));
                setMsg(S.Injuries > 1.0 ? 'You bandaged the wounds but were unable to staunch the bleeding completely.' : 'You managed to stop the bleeding.', TICKS*5);
              } else {
                if(S.Injuries > 0.5){ S.Injuries = 0.5; setMsg('You took a painkiller, easing the pain slightly.', TICKS*5); }
                else { S.Injuries = 0.5; setMsg('You took a painkiller, but it still hurts to walk.', TICKS*5); }
              }
              if(tn === 'firstaid2'){
                switch(rand(6)){
                  case 1: S.SuperMan = true; setMsg('You have becomed overwhelmedwithadrenalineholyshitWOOOOOO~!', TICKS*5); break;
                  case 2: setMsg('You suddenly find it very difficult to turn your head.', TICKS*5); S.invertMouse = !S.invertMouse; break;
                  case 3: S.BlurTimer = 5000; setMsg('You feel nauseated.', TICKS*5); break;
                  case 4: S.BlinkEffect = 0.6; S.BlinkEffectTimer = rand(20,30); break;
                  case 5: S.Bloodloss = 0; S.Injuries = 0; setMsg('You bandaged the wounds. The bleeding stopped completely and you feel fine.', TICKS*5); break;
                  case 6: setMsg('You bandaged the wounds and blood started pouring heavily through the bandages.', TICKS*5); S.Injuries = 3.5; break;
                }
              }
              removeItem(it);
            }
            sfx.done();
          }
        }
        break;
      case 'veryfinefirstaid':
        if(canUse(false,false,true)){
          switch(rand(5)){
            case 1: S.Injuries = 3.5; setMsg('You started bleeding heavily.', TICKS*7); break;
            case 2: S.Injuries = 0; S.Bloodloss = 0; setMsg('Your wounds are healing up rapidly.', TICKS*7); break;
            case 3: S.Injuries = Math.max(0, S.Injuries - rnd(.5,3.5)); S.Bloodloss = Math.max(0, S.Bloodloss - rnd(10,100)); setMsg('You feel much better.', TICKS*7); break;
            case 4: S.BlurTimer = 10000; S.Bloodloss = 0; setMsg('You feel nauseated.', TICKS*7); break;
            case 5: S.BlinkTimer = -10; S.Injuries = 2.5; setMsg('You started bleeding heavily.', TICKS*7); break; // original: pocket-dimension teleport, which this port has no room for
          }
          sfx.use(); removeItem(it);
        }
        break;
      case 'vest': case 'finevest':
        S.CurrSpeed = curve(0, S.CurrSpeed, 5.0);
        it.state = Math.min(it.state + (F/(2.0+(0.5*(tn==='finevest'?1:0)))), 100);
        showProg = it.state;
        if(it.state === 100){
          if(S.WearingVest > 0){ setMsg('You removed the vest.', TICKS*5); S.WearingVest = 0; dropItem(it); }
          else { S.WearingVest = tn==='vest' ? 1 : 2; setMsg(tn==='vest' ? 'You put on the vest and feel slightly encumbered.' : 'You put on the vest and feel heavily encumbered.', TICKS*5); sfx.pick('soft'); }
          it.state = 0; S.SelectedItem = null;
        }
        break;
      case 'hazmatsuit':
        if(S.WearingVest === 0){
          S.CurrSpeed = curve(0, S.CurrSpeed, 5.0);
          it.state = Math.min(it.state + (F/4.0), 100);
          showProg = it.state;
          if(it.state === 100){
            if(S.WearingHazmat > 0){ setMsg('You removed the hazmat suit.', TICKS*5); S.WearingHazmat = 0; dropItem(it); }
            else { S.WearingHazmat = it.t.sup ? 2 : 1; sfx.pick('soft'); setMsg('You put on the hazmat suit.', TICKS*5); S.WearingGasMask = 0; }
            it.state = 0; S.SelectedItem = null;
          }
        }
        break;
      case 'gasmask':
        if(S.WearingHazmat === 0){
          setMsg(S.WearingGasMask ? 'You removed the gas mask.' : (it.t.sup ? 'You put on the gas mask and you can breathe easier.' : 'You put on the gas mask.'), TICKS*5);
          S.WearingGasMask = S.WearingGasMask ? 0 : (it.t.sup ? 2 : 1);
          sfx.pick('soft');
        } else setMsg('You need to take off the hazmat suit in order to put on the gas mask.', TICKS*5);
        S.SelectedItem = null;
        break;
      case 'eyedrops':
        if(canUse(false,false,false)){ S.BlinkEffect = 0.6; S.BlinkEffectTimer = rand(20,30); S.BlurTimer = 200; sfx.use(); removeItem(it); }
        break;
      case 'fineeyedrops':
        if(canUse(false,false,false)){ S.BlinkEffect = 0.4; S.BlinkEffectTimer = rand(30,40); S.Bloodloss = Math.max(S.Bloodloss-1.0, 0); S.BlurTimer = 200; sfx.use(); removeItem(it); }
        break;
      case 'scp1025':
        if(!it.docSrc) it.docSrc = 'GFX/items/1025/1025_' + Math.floor(Math.random()*6) + '.jpg';
        if(!S.Wearing714){ const st = +it.docSrc.match(/1025_(\d)/)[1]; S.S1025[st] = Math.max(1, S.S1025[st]); }
        break;
      case '1123':
        use1123(); S.SelectedItem = null;
        break;
      case 'scp1499':
        if(S.WearingHazmat){ setMsg('You are not able to wear SCP-1499 and a hazmat suit at the same time.', TICKS*5); S.SelectedItem = null; break; }
        S.CurrSpeed = curve(0, S.CurrSpeed, 5.0); it.state = Math.min(it.state + F, 100); showProg = it.state;
        if(it.state === 100){ S.Wearing1499 = S.Wearing1499 ? 0 : 1; if(S.Wearing1499){ S.WearingGasMask = 0; S.NV = 0; $('nvov').style.display = 'none'; } sfx.pick('soft'); setMsg(S.Wearing1499 ? 'You put on SCP-1499.' : 'You removed SCP-1499.', TICKS*5); it.state = 0; S.SelectedItem = null; if(S.Wearing1499) enter1499(); }
        break;
      case 'scp427':
        S.I427 = S.I427 ? 0 : 1; setMsg(S.I427 ? 'You opened the locket.' : 'You closed the locket.', TICKS*5); S.SelectedItem = null; break;
      case 'pill': case 'scp500death':
        if(canUse(false,false,true)){ setMsg('You swallowed the pill.', TICKS*7); if(it.t.tn === 'scp500death' && !(S.T427 >= 70*360)) S.T427 = 70*360; sfx.use(); removeItem(it); }
        break;
      case 'scp714':
        S.Wearing714 = !S.Wearing714; setMsg(S.Wearing714 ? 'You put on the ring.' : 'You removed the ring.', TICKS*5); S.SelectedItem = null;
        break;
      case 'nvgoggles':
        if(S.WearingHazmat) setMsg('You need to take off the hazmat suit in order to put on the goggles.', TICKS*5);
        else { S.NV = S.NV ? 0 : 1; if(S.NV) S.WearingGasMask = 0; setMsg(S.NV ? 'You put on the goggles.' : 'You removed the goggles.', TICKS*5); $('nvov').style.display = S.NV ? 'block' : 'none'; }
        S.SelectedItem = null;
        break;
      case 'supereyedrops':
        if(canUse(false,false,false)){ S.BlinkEffect = 0.0; S.BlinkEffectTimer = 60; S.EyeStuck = 10000; S.BlurTimer = 1000; sfx.use(); removeItem(it); }
        break;
      case 'scp500':
        if(canUse(false,false,true)){
          setMsg(S.Infect > 0 ? 'You swallowed the pill. Your nausea is fading.' : 'You swallowed the pill.', TICKS*7);
          S.DeathTimer = 0; S.Infect = 0; S.Stamina = 100; S.S1025 = [0,0,0,0,0,0];
          if(S.StaminaEffect > 1.0){ S.StaminaEffect = 1.0; S.StaminaEffectTimer = 0; }
          sfx.use(); removeItem(it);
        }
        break;
      default: break;  // keycards, paper, battery: simply held up
    }
  }
  // un-held progress items reset (Main.bb ~7100)
  for(const o of items){ if(o!==S.SelectedItem){ const t=o.t.tn; if(t==='firstaid'||t==='finefirstaid'||t==='firstaid2'||t==='vest'||t==='finevest'||t==='hazmatsuit') o.state = 0; } }

  // put away (MouseHit2)
  if((mouseHit2 || hit.KeyQ) && S.SelectedItem && !S.InvOpen){
    const o = S.SelectedItem, tn = o.t.tn;
    if(tn==='firstaid'||tn==='finefirstaid'||tn==='firstaid2') o.state = 0;
    else if(tn==='vest'||tn==='finevest'){ o.state = 0; if(!S.WearingVest) dropItem(o,false); }
    else if(tn==='hazmatsuit'){ o.state = 0; if(!S.WearingHazmat) dropItem(o,false); }
    sfx.pick(o.t.snd);
    S.SelectedItem = null;
  }
  renderHeld(showProg);
}
function renderHeld(prog){
  const it = S.SelectedItem, el = $('held');
  if(!it || S.InvOpen || S.KillTimer<0){ el.style.display='none'; return; }
  el.style.display = 'block';
  const tpl = it.t;
  const isDoc = !!tpl.doc;
  $('helddoc').style.display = isDoc ? 'block' : 'none';
  const showIcon = !isDoc && (prog!==null || /^key\d$/.test(tpl.tn));
  $('heldic').style.display = showIcon ? 'block' : 'none';
  const dsrc = it.docSrc || ASSETS[tpl.doc]; if(isDoc && $('helddoc').dataset.k !== dsrc){ $('helddoc').src = dsrc; $('helddoc').dataset.k = dsrc; }
  if(showIcon && $('heldic').dataset.k !== tpl.icon){ $('heldic').src = ASSETS[tpl.icon]; $('heldic').dataset.k = tpl.icon; }
  const p = $('prog');
  if(prog !== null){ p.style.display='block'; p.firstElementChild.style.width = prog+'%'; } else p.style.display='none';
  if(!isDoc && !showIcon && prog===null) el.style.display='none';
}

/* ============================================================
   Port of: blink + eye effects (Main.bb ~3030)
   ============================================================ */
let darkA = 0, lagBlur = 0, lagDark = 0;
function updateBlink(){
  darkA = 0;
  if(S.BlinkEffectTimer > 0) S.BlinkEffectTimer -= F/70; else if(S.BlinkEffect !== 1.0) S.BlinkEffect = 1.0;
  if(S.EyeStuck > 0){ S.BlinkTimer = S.BLINKFREQ; S.EyeStuck = Math.max(S.EyeStuck-F,0); }
  if(S.BlinkTimer < 0){
    if(S.BlinkTimer > -5) darkA = Math.max(darkA, sinD(Math.abs(S.BlinkTimer*18.0)));
    else if(S.BlinkTimer > -15) darkA = 1.0;
    else darkA = Math.max(darkA, Math.abs(sinD(S.BlinkTimer*18.0)));
    if(S.BlinkTimer <= -20){ S.BLINKFREQ = rnd(455,665); S.BlinkTimer = S.BLINKFREQ; }
    S.BlinkTimer -= F;
  } else {
    S.BlinkTimer -= F * 0.6 * S.BlinkEffect;
    if(S.EyeIrritation > 0) S.BlinkTimer -= Math.min(S.EyeIrritation/100.0 + 1.0, 4.0) * F;
  }
}


/* ============================================================
   World update — one FPSfactor-scaled step
   ============================================================ */
function updateLightVolume(){
  // MapSystem.bb UpdateRooms: sum(intensity^2 * (HideDistance-dist)/HideDistance) / 4.5, min 1
  let t = 0; const HD = 15;
  for(const l of ROOM.lights){ const d = Math.hypot(l.x-S.x, l.y-S.y, l.z-S.z); if(d < HD) t += l.intensity*l.intensity*((HD-d)/HD); }
  TempLightVolume = Math.max(t/4.5, 1.0);
  LightVolume = curve(TempLightVolume, LightVolume, 50.0);
}
function updateWorld(){
  movePlayer();
  mouseLook();
  updateLightVolume();
  updateItems();
  if(D1499.in){ update1499(); } else {
  updateDoors();
  update914();
  update012();
  update205();
  update372();
  update1499();
  update939();
  updateIntro();updateLevers();update049();
  }
  updateScpFx();
  update1162();
  updateNav();
  updateHeld();
  updateBlink();
  // BlurVolume (Main.bb 3013)
  S.BlurVolume = Math.min(curve(0.0, S.BlurVolume, 20.0), 0.95);
  if(S.BlurTimer > 0){ S.BlurVolume = Math.max(Math.min(0.95, S.BlurTimer/1000.0), S.BlurVolume); S.BlurTimer = Math.max(S.BlurTimer - F, 0.0); }
  if(S.KillTimer < 0) S.BlurTimer = Math.abs(S.KillTimer*5);
  if(S.MsgTimer > 0) S.MsgTimer -= F;
  flashT = Math.max(flashT - F/20, 0);
  updateAmbient();
}
// RoomAmbience emitters (looped, attenuated like LoopSound2: gain = 1 - dist/range)
const AMB = [];
function updateAmbient(){
  for(const a of AMB){
    if(!a.h || !a.h.playing){ a.h = Eng.audio.play(a.file, { vol:0, loop:true }); if(!a.h) continue; }
    const d = Math.hypot(a.x-S.x, a.y-S.camY, a.z-S.z);
    a.h.gain.gain.value = Math.max(0, 1 - d/a.range) * 0.8;
  }
}

/* ============================================================
   Renderer: hands the state to the WebGL engine (the world itself is the real 173 room mesh)
   ============================================================ */
function render(){
  const r = view.getBoundingClientRect(); const sc = Math.min(1, 1280/Math.max(r.width,1), 720/Math.max(r.height,1)) * Math.min(window.devicePixelRatio||1, 2);
  Eng.resize(Math.round(r.width*Math.min(sc,1.0)) || 960, Math.round(r.height*Math.min(sc,1.0)) || 540);
  ASPECT = (r.width||16)/(r.height||9);
  const zoom = Math.min(1.0 + S.CurrCameraZoom/400.0, 1.1);
  const cam = Eng.camera;
  const dead = S.KillTimer < 0, jl = S.jolt || [0,0]; S.jolt = null;
  cam.pos = dead ? [S.hx, S.camY, S.hz] : [S.x, S.camY, S.z];
  cam.yaw = S.yaw + rnd(-S.CameraShake,S.CameraShake) + jl[1]; cam.pitch = S.pitch + rnd(-S.CameraShake,S.CameraShake) + jl[0]; cam.roll = S.roll;
  cam.zoom = zoom; cam.fovy = 73.74;
  const fn = 0.5*LightVolume, ff = 6.0*LightVolume;          // options.ini: camera fog near/far
  const nvF = S.NV ? 2.4 : 1; cam.fog = [fn, ff*nvF]; cam.far = Math.min(ff*nvF*1.5, 44);
  const list = [];
  for(const it of items){
    if(it.picked || !it.mdl) continue;
    list.push({ mdl: it.mdl, M: Eng.mat.trs([it.x, it.y, it.z], it.yaw, 0, 0, [it.sc,it.sc,it.sc]), amb: 0.5, dir: 0.5 });
  }
  pushDoors(list);
  push914(list);
  push012(list);
  push205(list);
  push372(list);
  push939(list);
  pushIntro(list);pushLevers(list);push049(list);
  if(INTRO.on && !INTRO.free){ cam.fog = [60, 120]; cam.far = 130; }
  if(D1499.in){ list.length = 0; push1499(list); cam.fog = [40, 80]; cam.far = 90; cam.fogc = [96/255, 97/255, 104/255]; Eng.sky = D1499.sky; } else { cam.fogc = null; Eng.sky = null; }
  Eng.drawList = list;
  let dk = darkA; if(navHeld()) dk = Math.max(dk, 0.5); if(S.NV) dk = 0;
  if(S.KillTimer < 0) dk = Math.max(dk, Math.min(Math.abs(S.KillTimer/400.0), 1.0));
  Eng.post.roll = 0; Eng.post.scale = 1; Eng.post.blur = lagBlur; Eng.post.dark = lagDark; Eng.post.gamma = S.NV ? 0.45 : 0.85;
  Eng.render(D1499.in ? D1499.room : ROOM);
  lagBlur = S.BlurVolume; lagDark = dk;   // original sets these alphas after RenderWorld2, so they apply next frame
}

/* ============================================================
   DOM HUD
   ============================================================ */
const blinkm = $('blinkm'), stamm = $('stamm');
function buildMeter(el, n){ el.innerHTML=''; for(let i=0;i<n;i++){ const b=document.createElement('i'); el.appendChild(b);} }
buildMeter(blinkm, 19); buildMeter(stamm, 19);
function setMeter(el, frac, red){
  const n = el.children.length, on = Math.max(0, Math.floor(n*frac));
  for(let i=0;i<n;i++) el.children[i].style.visibility = i<on ? 'visible':'hidden';
  el.classList.toggle('low', !!red);
}
const OH = { bl:[], st:[] };
function ohudSeg(el, arr, n, src){ while(arr.length < n){ const im = document.createElement('img'); im.style.left = 'calc(' + (2 + 10*arr.length) + '*var(--u))'; im.src = src; el.appendChild(im); arr.push(im); } arr.forEach((im,i) => { im.style.display = i < n ? 'block' : 'none'; }); }
function updateOHud(){
  const st = $('stage'), u = st.clientHeight/1080;
  if(OH.u !== u){ OH.u = u; st.style.setProperty('--u', u + 'px'); }
  if(!OH.ready && ASSETS.hud_blinkicon){ OH.ready = true; $('oblinki').src = ASSETS.hud_blinkicon; }
  ohudSeg($('oblink'), OH.bl, Math.floor(Math.max(0, 202*(S.BlinkTimer/S.BLINKFREQ))/10), ASSETS.hud_blinkmeter);
  ohudSeg($('ostam'), OH.st, Math.floor(Math.max(0, 202*(S.Stamina/100))/10), ASSETS.hud_staminameter);
  const ic = S.Crouch ? ASSETS.hud_sneakicon : ASSETS.hud_sprinticon;
  if($('ostami').dataset.k !== ic){ $('ostami').src = ic; $('ostami').dataset.k = ic; }
  $('oblinkb').style.outline = S.EyeIrritation > 0 ? 'calc(4*var(--u)) solid #c80000' : '';
}
function updateHUD(){
  updateOHud();
  setMeter(blinkm, clamp(S.BlinkTimer/S.BLINKFREQ,0,1), S.BlinkTimer < 150);
  setMeter(stamm, clamp(S.Stamina/100,0,1), S.Stamina <= 0);
  const ic = S.Crouch ? 'hud_sneakicon' : 'hud_sprinticon';
  if($('stamic').dataset.k !== ic){ $('stamic').src = ASSETS[ic]; $('stamic').dataset.k = ic; }
  const m = $('msg'); const a = S.MsgTimer > 0 ? clamp(S.MsgTimer/(TICKS*1.0),0,1) : 0;
  m.textContent = S.MsgTimer > 0 ? S.Msg : ''; m.style.opacity = a;
  const h = $('hand'), pn = $('pickname');
  if(ClosestItem && !S.InvOpen && S.KillTimer>=0){ handAtItem(h); pn.style.display = touchMode ? 'block' : 'none'; pn.textContent = ClosestItem.name; }
  else if(ClosestButton && !S.InvOpen && S.KillTimer>=0){ handAtButton(h); pn.style.display='none'; }
  else if((handWants914 || handWants1162 || handWants1048) && !S.InvOpen && S.KillTimer>=0){ handCentre(h); pn.style.display='none'; }
  else { h.style.display='none'; pn.style.display='none'; }
  $('cross').style.display = (ClosestItem || S.SelectedItem) ? 'none' : 'block';
  const v = $('visor');
  if(S.WearingHazmat){ v.style.display='block'; v.className='haz'; } else if(S.WearingGasMask){ v.style.display='block'; v.className=''; } else v.style.display='none';
  $('flash').style.opacity = flashT*0.8; $('hit').style.opacity = hitT;
  $('helpbar').style.display = S.InvOpen ? 'none' : 'block';
  if(S.Debug){
    const d = $('dbg'); d.style.display='block';
    d.textContent =
`Injuries:   ${S.Injuries.toFixed(2)}
Bloodloss:  ${S.Bloodloss.toFixed(2)}
Stamina:    ${S.Stamina.toFixed(1)}
CurrSpeed:  ${S.CurrSpeed.toFixed(4)}  (x70 = ${(S.CurrSpeed*70).toFixed(2)} u/s)
CrouchState:${S.CrouchState.toFixed(2)}
BlinkTimer: ${S.BlinkTimer.toFixed(0)} / ${S.BLINKFREQ.toFixed(0)}
BlurVolume: ${S.BlurVolume.toFixed(2)}
Vest/Haz/Gas: ${S.WearingVest}/${S.WearingHazmat}/${S.WearingGasMask}
FPSfactor:  ${F.toFixed(2)}   pos ${S.x.toFixed(2)}, ${S.y.toFixed(2)}, ${S.z.toFixed(2)}  LV ${LightVolume.toFixed(2)}
${S.GodMode ? 'GOD MODE' : ''}`;
  } else $('dbg').style.display='none';
}

/* ============================================================
   Inventory UI (layout/interaction from DrawGUI/UpdateGUI)
   ============================================================ */
const slotsEl = $('slots'), dragEl = $('drag');
const slotEls = [];
for(let n=0;n<MAX_ITEMS;n++){
  const d = document.createElement('div'); d.className='slot'; d.dataset.n = n;
  d.innerHTML = '<img alt=""><div class="nm"></div>'; slotsEl.appendChild(d); slotEls.push(d);
}
let drag = null;     // {item, from}
function showInv(open){
  $('inv').style.display = open ? 'block' : 'none';
  if(open) renderInv();
}
function wornFor(it){
  if(!it) return false;
  const t = it.t.tn;
  return (t==='vest'&&S.WearingVest===1) || (t==='finevest'&&S.WearingVest===2) || (t==='hazmatsuit'&&S.WearingHazmat===(it.t.sup?2:1)) || (t==='gasmask'&&S.WearingGasMask===(it.t.sup?2:1)) || (t==='scp714'&&S.Wearing714) || (t==='nvgoggles'&&S.NV) || (t==='scp1499'&&S.Wearing1499);
}
function renderInv(){
  for(let n=0;n<MAX_ITEMS;n++){
    const it = Inventory[n], el = slotEls[n], img = el.firstChild;
    if(it && !(drag && drag.item===it && !el.classList.contains('hover'))){ img.src = ASSETS[it.t.icon]; img.style.display='block'; el.lastChild.textContent = it.name; }
    else { img.style.display='none'; el.lastChild.textContent = it? it.name : ''; }
    el.classList.toggle('worn', wornFor(it));
  }
}
function slotAt(e){ const t = document.elementFromPoint(e.clientX,e.clientY); const s = t && t.closest && t.closest('.slot'); return s ? +s.dataset.n : -1; }
slotsEl.addEventListener('pointermove', e=>{ const n = slotAt(e); slotEls.forEach((el,i)=>el.classList.toggle('hover', i===n && !!Inventory[i])); });
slotsEl.addEventListener('mouseleave', ()=>slotEls.forEach(el=>el.classList.remove('hover')));
function useDoubleClick(){ return doubleClick; }
$('inv').addEventListener('pointerdown', e=>{
  if(e.button!==0) return;
  const now = performance.now(); doubleClick = (now - lastHit1) < 800; lastHit1 = now;
  const n = slotAt(e);
  if(n>=0 && Inventory[n]) slotEls.forEach((el,i)=>el.classList.toggle('hover', i===n));   // name label on touch
  if(n<0 || !Inventory[n]) return;
  S.SelectedItem = Inventory[n];
  if(doubleClick){
    if(S.WearingHazmat > 0 && S.SelectedItem.t.tn !== 'hazmatsuit'){ setMsg('You cannot use any items while wearing a hazmat suit.', TICKS*5); S.SelectedItem = null; doubleClick=false; return; }
    sfx.pick(S.SelectedItem.t.snd);
    toggleInv(false, true); doubleClick = false; return;
  }
  drag = { item: S.SelectedItem, from: n };
  dragEl.src = ASSETS[drag.item.t.icon]; dragEl.style.display='block';
  moveDrag(e); renderInv();
});
function moveDrag(e){ const r = $('stage').getBoundingClientRect(); dragEl.style.left = (e.clientX - r.left - dragEl.offsetWidth/2)+'px'; dragEl.style.top = (e.clientY - r.top - dragEl.offsetHeight/2)+'px'; }
window.addEventListener('pointermove', e=>{ if(drag) moveDrag(e); });
window.addEventListener('pointerup', e=>{
  if(e.pointerType==='touch') slotEls.forEach(el=>el.classList.remove('hover'));
  if(!drag || e.button!==0) return;
  const it = drag.item, n = slotAt(e), hovered = document.elementFromPoint(e.clientX,e.clientY);
  const inInv = hovered && hovered.closest && hovered.closest('#slots');
  dragEl.style.display = 'none'; drag = null;
  if(!S.InvOpen){ renderInv(); return; }
  if(n >= 0){
    if(Inventory[n] === it){ S.SelectedItem = null; }
    else if(!Inventory[n]){ for(let z=0;z<MAX_ITEMS;z++) if(Inventory[z]===it) Inventory[z]=null; Inventory[n] = it; S.SelectedItem = null; sfx.pick('hard'); }
    else { combineItems(it, Inventory[n]); S.SelectedItem = null; }
  } else if(!inInv){
    const tn = it.t.tn;
    if(tn==='vest'||tn==='finevest'||tn==='hazmatsuit'){ setMsg('Double click on this item to take it off.', TICKS*5); S.SelectedItem = null; }
    else { dropItem(it); S.SelectedItem = null; toggleInv(false, false); }
  } else { S.SelectedItem = null; }
  renderInv();
});

window.addEventListener('pointercancel', ()=>{ if(drag){ dragEl.style.display='none'; drag=null; S.SelectedItem=null; renderInv(); } });

function toggleInv(open, keepSelected){
  if(open === S.InvOpen) return;
  S.InvOpen = open;
  showInv(open);
  if(open){ if(document.pointerLockElement) document.exitPointerLock(); S.mx1 = S.my1 = 0; }
  else { lockPointer(); S.mx1 = S.my1 = 0; rawDX = rawDY = 0; }
  if(!keepSelected) S.SelectedItem = null;
}
// Main.bb 3145 — Tab is blocked while a vest/hazmat is half-donned
function tryToggleInv(){
  if(S.KillTimer < 0) return;
  let w = '', v = 0;
  if(S.SelectedItem){ w = S.SelectedItem.t.tn; v = S.SelectedItem.state; }
  if((w!=='vest'&&w!=='finevest'&&w!=='hazmatsuit') || v===0 || v===100) toggleInv(!S.InvOpen, false);
}

/* ============================================================
   Input / pointer lock / screens
   ============================================================ */
function lockPointer(){
  if(!started || S.KillTimer<0 || touchMode) return;
  try{
    const p = view.requestPointerLock && view.requestPointerLock();
    if(p && p.catch) p.catch(()=>{ fallbackLook = true; });
  }catch(e){ fallbackLook = true; }
}
document.addEventListener('pointerlockchange', ()=>{
  locked = document.pointerLockElement === view;
  if(started && !conOpen && !locked && !S.InvOpen && S.KillTimer>=0 && !fallbackLook) showPause(true);
  else showPause(false);
});
document.addEventListener('pointerlockerror', ()=>{ fallbackLook = true; showPause(false); showLockHint(); });
function showLockHint(){ setMsg('Mouse capture is blocked here: drag with the left mouse button to look (or use the arrow keys).', TICKS*8); }

function startGame(){
  audio(); if(AC && AC.state==='suspended') AC.resume();
  started = true;
  $('start').style.display='none'; $('pause').style.display='none';
  $('stage').classList.add('playing');
  if(touchMode){
    fallbackLook = true;
    try{ const el = document.documentElement; (el.requestFullscreen||el.webkitRequestFullscreen||function(){}).call(el); }catch(e){}
    try{ screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(()=>{}); }catch(e){}
  } else {
    lockPointer();
    setTimeout(()=>{ if(!document.pointerLockElement){ fallbackLook = true; showLockHint(); } }, 400);
  }
}
$('go').addEventListener('click', startGame);
function pauseOn(){ return $('pause').style.display === 'flex'; }
function showPause(on){
  const el = $('pause'); if(!!on === (el.style.display === 'flex')) return;
  if(on){
    const D = window.__difficulty;
    $('pl1').textContent = 'Difficulty: ' + (D ? D.name : 'Safe'); $('pl2').textContent = 'Save: ' + (window.__saveName || 'untitled'); $('pl3').textContent = 'Map seed: ' + (MAP ? MAP.seed : '');
    pauseView('main'); el.style.display = 'flex';
    try{ if(document.pointerLockElement) document.exitPointerLock(); }catch(e){}
  } else el.style.display = 'none';
}
function pauseView(v){
  $('pmain').style.display = v === 'main' ? 'block' : 'none'; $('popts').style.display = v === 'opts' ? 'block' : 'none'; $('pquit').style.display = v === 'quit' ? 'block' : 'none';
  $('ptitle').textContent = v === 'opts' ? 'OPTIONS' : v === 'quit' ? 'QUIT?' : 'PAUSED';
  for(const id of ['pl1','pl2','pl3']) $(id).style.display = v === 'main' ? 'block' : 'none';
}
function pauseResume(){ showPause(false); lockPointer(); if(AC && AC.state==='suspended') AC.resume(); }
$('resume').addEventListener('click', pauseResume);
$('popt').addEventListener('click', ()=>pauseView('opts'));
$('pqt').addEventListener('click', ()=>pauseView('quit'));
$('pback1').addEventListener('click', ()=>pauseView('main')); $('pback2').addEventListener('click', ()=>pauseView('main'));
$('pquit2').addEventListener('click', ()=>{ location.href = location.pathname; });
$('pvol').addEventListener('input', e=>{ try{ Eng.audio.master.gain.value = e.target.value/100 * 0.9; }catch(_){} });
document.addEventListener('keydown', e=>{
  if(e.code === 'Escape' && started && !conOpen && S.KillTimer >= 0 && !S.InvOpen && (fallbackLook || pauseOn())){ e.preventDefault(); if(pauseOn()) pauseResume(); else showPause(true); }
});
{ const ref = document.querySelector('[data-act=reset]'); if(ref){ const b = document.createElement('button'); b.className = 'tb sm'; b.textContent = 'MENU'; b.style.cssText = 'right:22.5cqw;top:3.2cqw'; b.addEventListener('click', ()=>{ if(pauseOn()) pauseResume(); else showPause(true); }); ref.parentNode.insertBefore(b, ref); } }
$('respawn').addEventListener('click', respawn);
function respawn(){
  resetState(); $('stage').classList.remove('isdead'); $('dead').style.display='none'; showInv(false); $('held').style.display='none';
  lockPointer();
}

const BLOCK = new Set(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ControlLeft','AltLeft','AltRight']);
window.addEventListener('keydown', e=>{
  if(BLOCK.has(e.code) || (e.code==='F3')) e.preventDefault();
  if(!e.repeat){ hit[e.code] = true; }
  keys[e.code] = true;
  if(!started || conOpen) return;
  if(e.code==='Tab' && !e.repeat) tryToggleInv();
  if(e.code==='F3' && !e.repeat) S.Debug = !S.Debug;
  if(e.code==='KeyG' && !e.repeat){ S.GodMode = !S.GodMode; setMsg(S.GodMode ? 'GODMODE ON' : 'GODMODE OFF', TICKS*3); }
  if(e.code==='KeyH' && !e.repeat && S.KillTimer>=0 && !S.InvOpen){ shoot(1.0); }
  if(e.code==='KeyR' && !e.repeat) respawn();
  if((e.code==='AltLeft' || e.code==='AltRight') && !e.repeat && S.KillTimer>=0){ S.NoClip = !S.NoClip; S.DropSpeed = 0; setMsg(S.NoClip ? 'NOCLIP ON' : 'NOCLIP OFF', TICKS*2); }
});
window.addEventListener('keyup', e=>{ keys[e.code] = false; });
window.addEventListener('blur', ()=>{ for(const k in keys) keys[k]=false; });
window.addEventListener('mousemove', e=>{
  if(!started || S.InvOpen || touchMode) return;
  if(locked){ rawDX += e.movementX; rawDY += e.movementY; }
  else if(fallbackLook && (e.buttons & 1)){ rawDX += e.movementX; rawDY += e.movementY; dragMoved += Math.abs(e.movementX)+Math.abs(e.movementY); }
});
let dragMoved = 0, downOnView = false;
view.addEventListener('mousedown', e=>{
  if(!started || S.InvOpen || touchMode) return;
  dragMoved = 0; downOnView = true;
  if(e.button===0){ if(locked) mouseHit1 = true; }
  if(e.button===2) mouseHit2 = true;
});
window.addEventListener('mouseup', e=>{
  const wasDown = downOnView; if(e.button===0) downOnView = false;
  if(!started || S.InvOpen || locked || !wasDown) return;
  if(e.button===0 && fallbackLook && dragMoved < 6 && e.target===view) mouseHit1 = true;
});
view.addEventListener('contextmenu', e=>e.preventDefault());
document.addEventListener('contextmenu', e=>e.preventDefault());

/* ============================================================
   Touch controls: floating joystick (left), look drag (right), buttons
   ============================================================ */
const stageEl = $('stage'), tlayer = $('touch'), sbase = $('stickbase'), sknob = $('stickknob');
let stickId = null, stickC = null, lookId = null, lookLast = null, lookT = 0, lookMoved = 0;
function setTouchMode(on){
  if(touchMode === on) return;
  touchMode = on; stageEl.classList.toggle('touch', on); document.body.classList.toggle('touchmode', on);
  if(on) fallbackLook = true;
}
try{ if(window.matchMedia && matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0) setTouchMode(true); }catch(e){}
window.addEventListener('pointerdown', e=>{ if(e.pointerType === 'touch') setTouchMode(true); }, true);
function rel(e){ const r = stageEl.getBoundingClientRect(); return { x:e.clientX-r.left, y:e.clientY-r.top, w:r.width, h:r.height }; }
function stickReset(){ stick.up = stick.dn = stick.l = stick.r = false; sbase.style.display = 'none'; stickId = null; }
tlayer.addEventListener('pointerdown', e=>{
  if(e.pointerType !== 'touch' || !started || S.InvOpen || S.KillTimer < 0) return;
  e.preventDefault(); try{ tlayer.setPointerCapture(e.pointerId); }catch(_){}
  const p = rel(e);
  if(p.x < p.w*0.45 && stickId === null){
    stickId = e.pointerId; stickC = { x:p.x, y:p.y };
    sbase.style.display = 'block'; sbase.style.left = p.x+'px'; sbase.style.top = p.y+'px'; sknob.style.transform = 'translate(-50%,-50%)';
  } else if(lookId === null){
    lookId = e.pointerId; lookLast = { x:e.clientX, y:e.clientY }; lookT = performance.now(); lookMoved = 0;
  }
});
tlayer.addEventListener('pointermove', e=>{
  if(e.pointerId === stickId){
    const p = rel(e), R = p.w*0.07;
    let dx = p.x - stickC.x, dy = p.y - stickC.y; const m = Math.hypot(dx,dy);
    if(m > R){ dx *= R/m; dy *= R/m; }
    sknob.style.transform = 'translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px))';
    const nx = dx/R, ny = dy/R, T = 0.35;
    stick.up = ny < -T; stick.dn = ny > T; stick.l = nx < -T; stick.r = nx > T;
  } else if(e.pointerId === lookId){
    const dx = e.clientX - lookLast.x, dy = e.clientY - lookLast.y;
    lookLast = { x:e.clientX, y:e.clientY }; lookMoved += Math.abs(dx) + Math.abs(dy);
    if(S.KillTimer >= 0){ rawDX += dx*1.5; rawDY += dy*1.5; }
  }
});
function touchEnd(e){
  if(e.pointerId === stickId) stickReset();
  if(e.pointerId === lookId){
    if(e.type === 'pointerup' && lookMoved < 10 && performance.now() - lookT < 350) mouseHit1 = true;   // tap = pick up
    lookId = null;
  }
}
tlayer.addEventListener('pointerup', touchEnd); tlayer.addEventListener('pointercancel', touchEnd);
document.querySelectorAll('.tb').forEach(b=>{
  const a = b.dataset.act, hold = { sprint:'ShiftLeft', blink:'Space' }[a];
  b.addEventListener('pointerdown', e=>{
    e.preventDefault(); e.stopPropagation(); try{ b.setPointerCapture(e.pointerId); }catch(_){}
    b.classList.add('on');
    if(!started) return;
    if(hold){ keys[hold] = true; if(a === 'blink') hit.Space = true; }
    else if(a === 'inv') tryToggleInv();
    else if(a === 'pick') hit.KeyE = true;
    else if(a === 'put') hit.KeyQ = true;
    else if(a === 'crouch') hit.KeyC = true;
    else if(a === 'shot'){ if(S.KillTimer >= 0 && !S.InvOpen) shoot(1.0); }
    else if(a === 'reset') respawn();
    else if(a === 'console') setConsole(!conOpen);
  });
  const up = ()=>{ b.classList.remove('on'); if(hold) keys[hold] = false; };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
});

/* ============================================================
   Main loop
   ============================================================ */
let last = performance.now();
function frame(t){
  requestAnimationFrame(frame);
  const dt = Math.min((t-last)/1000, 0.1); last = t; nowMs = t;
  const paused = !started || conOpen || S.InvOpen || pauseOn() || (!locked && !fallbackLook);
  F = paused ? 0 : clamp(dt*70, 0.2, 5.0);
  if(started){
    if(F > 0) updateWorld(); else renderHeld(null);
    if(S.KillTimer < -250 && !S.deadShown){
      S.deadShown = true; $('stage').classList.add('isdead'); stickReset();
      $('deadmsg').textContent = S.DeathMSG || 'Subject deceased.'; $('deadseed').textContent = 'Map seed: ' + (MAP ? MAP.seed : '');
      $('dead').style.display = 'flex';
      if(document.pointerLockElement) document.exitPointerLock();
    }
  }
  render();
  updateHUD();
  if(S.InvOpen) renderInv();
  mouseHit1 = false; mouseHit2 = false;
  for(const k in hit) delete hit[k];
}


/* ============================================================
   Developer console (` or F4) — commands act on the live game state
   ============================================================ */
let conOpen = false;
const conEl = $('con'), conLog = $('conlog'), conIn = $('conin');
const conHist = []; let conHi = 0;
function conPrint(t, cls){ const d = document.createElement('div'); if(cls) d.className = cls; d.textContent = t; conLog.appendChild(d); conLog.scrollTop = conLog.scrollHeight; }
function setConsole(on){
  if(on === conOpen || !started) return;
  conOpen = on; conEl.classList.toggle('open', on);
  if(on){
    for(const k in keys) keys[k] = false;
    if(document.pointerLockElement) document.exitPointerLock();
    $('pause').style.display = 'none';
    if(!conLog.childElementCount) conPrint('SCP:CB web console — type "help"', 'ok');
    setTimeout(()=>conIn.focus(), 0);
  } else { conIn.blur(); if(!touchMode) lockPointer(); }
}
/* ============================================================
   Doors — port of Main.bb: Type Doors / CreateDoor (dir 0) / UpdateDoors / UseDoor
   Real models: GFX/map/Door01.x, DoorFrame.x, Button.x, ButtonKeycard.x.
   Door positions/states are the CreateDoor calls of Case "start" in MapSystem.bb.
   ============================================================ */
const DOORS = [];
let ClosestButton = null, ClosestDoor = null;
const DOOR_MODELS = {};
const K_ = 8/2048;
// MapSystem.bb CreateRoom "start" (rooms.ini [start] = GFX/map/173_opt.rmesh), room origin = (0,0,0).
// fields: CreateDoor(x, y, z, angle, big, dopen) + the flags set right after it. `test` marks my only deviations.
const DOOR_SPECS = [
  { name:'containment door', x:4000*K_, y:384*K_, z:1696*K_, angle:90, big:1, open:true,  locked:false, key:0, buttons:'none' },
  { name:'door (west corridor)', x:2704*K_, y:384*K_, z:624*K_, angle:90, big:0, open:false, locked:false, key:3, buttons:'both', test:'keycard 3 + buttons (source: none)' },
  { name:'door (open, locked)', x:1392*K_, y:384*K_, z:64*K_, angle:90, big:0, open:true, locked:true, key:0, buttons:'both' },
  { name:'door (west end)', x:-640*K_, y:384*K_, z:64*K_, angle:90, big:0, open:false, locked:false, key:0, buttons:'both', test:'unlocked (source: locked)' },
  { name:'door (control room)', x:1280*K_, y:384*K_, z:312*K_, angle:180, big:0, open:true, locked:true, key:0, buttons:'moved', single:true },
  { name:'door (chamber floor)', x:0, y:0, z:1184*K_, angle:0, big:0, open:false, locked:true, key:0, buttons:'both' },
];
const wrap360 = a => ((a % 360) + 360) % 360;
function play2(path, x, y, z, range=10, vol=1){             // Main.bb PlaySound2(snd, Camera, entity, range, vol)
  const dx = x-S.x, dy = y-S.camY, dz = z-S.z, d = Math.hypot(dx,dy,dz);
  if(d >= range) return null;
  const side = (dx*cosD(S.yaw) + dz*sinD(S.yaw)) / Math.max(d, 0.01);
  return Eng.audio.play(path, { vol: (1 - d/range)*vol, pan: clamp(side, -1, 1) });
}
async function loadDoors(){
  const k = Eng.RoomScale;
  for(const n of ['Door01.x','DoorFrame.x','Button.x','ButtonKeycard.x','ContDoorLeft.x','ContDoorRight.x','heavydoor1.x','heavydoor2.x','elevatordoor.b3d']) DOOR_MODELS[n] = await Eng.loadModel('GFX/map/'+n, ['GFX/map']);
  const b = DOOR_MODELS['Door01.x'].bbox, Wd = b[3]-b[0], Hd = b[4]-b[1], Dd = b[5]-b[2];
  DOOR_MODELS.slab = [204.0*k/Wd, 312.0*k/Hd, 16.0*k/Dd];       // ScaleEntity d\obj, 204*RoomScale/MeshWidth, ...
  resetDoors();
}
function frontOf(yaw){ const q = yaw*RAD; return [Math.sin(q), -Math.cos(q)]; }   // buttons face local -z
function resetDoors(){
  DOORS.length = 0; Eng.boxes.length = 0;
  for(const sp of DOOR_SPECS){
    const d = { name:sp.name, x:sp.x, y:sp.y, z:sp.z, angle:sp.angle, dir:(sp.dir !== undefined ? sp.dir : sp.big), open:sp.open, openstate:0, off:0, zo:0, fastopen:0, keycard:sp.key, locked:sp.locked, timer:0, timerstate:0, single:!!sp.single, btn:[], test:sp.test, tag:sp.tag };
    d.mdl = sp.big === 1 ? [DOOR_MODELS['ContDoorLeft.x'], DOOR_MODELS['ContDoorRight.x']] : sp.big === 2 ? [DOOR_MODELS['heavydoor1.x'], DOOR_MODELS['heavydoor2.x']] : sp.big === 3 ? [DOOR_MODELS['elevatordoor.b3d'], DOOR_MODELS['elevatordoor.b3d']] : [DOOR_MODELS['Door01.x'], DOOR_MODELS['Door01.x']];
    d.scale = sp.big === 1 ? [55*Eng.RoomScale, 55*Eng.RoomScale, 55*Eng.RoomScale] : (sp.big === 2 || sp.big === 3) ? [Eng.RoomScale, Eng.RoomScale, Eng.RoomScale] : DOOR_MODELS.slab;
    d.elev = 0; d.off2 = 0;
    const a = sp.angle*RAD, rx = Math.cos(a), rz = Math.sin(a), fx = -Math.sin(a), fz = Math.cos(a);
    const loc = (lx, ly, lz) => [d.x + rx*lx + fx*lz, d.y + ly, d.z + rz*lx + fz*lz];
    if(sp.btnDefs){ d.btn = sp.btnDefs.map(b => ({ p:b.p, yaw:b.yaw, n:frontOf(b.yaw) })); }
    else if(sp.buttons === 'both'){
      d.btn = [ { p: loc(0.6, 0.7, -0.1), yaw: sp.angle, n: frontOf(sp.angle) }, { p: loc(-0.6, 0.7, 0.1), yaw: sp.angle+180, n: frontOf(sp.angle+180) } ];
    } else if(sp.buttons === 'moved'){   // PositionEntity buttons[0/1] to (x+1120, z+328 / z+296) — parent rotation keeps their yaws
      d.btn = [ { p:[1120*K_, d.y+0.7, 328*K_], yaw: sp.angle, n: frontOf(sp.angle) }, { p:[1120*K_, d.y+0.7, 296*K_], yaw: sp.angle+180, n: frontOf(sp.angle+180) } ];
    }
    d.boxes = [Eng.addBox(0,0,0,0,0,0), Eng.addBox(0,0,0,0,0,0)];
    if(d.single) d.boxes[1].on = false;
    if(d.open){ for(let i = 0; i < 400 && d.openstate < 180; i++) stepDoor(d, 1, true); }   // created open: let it finish sliding
    else d.zo = (d.dir === 0 || d.dir === 4) ? DOOR_ZO : 0;
    d.timer = sp.timer || 0; d.uid = sp.uid; d.linkUid = sp.linkUid; d.cp = sp.cp || 0;
    DOORS.push(d); doorBoxes(d);
  }
  for(const d of DOORS) if(d.linkUid) d.link = DOORS.find(q => q.uid === d.linkUid);
}
const DOOR_ZO = 8.0 * (8/2048);                       // MoveEntity d\obj, 0, 0, 8*RoomScale when closed (dir 0)
function slabMatrix(d, i){
  const a = d.angle*RAD, rx = Math.cos(a), rz = Math.sin(a), fx = -Math.sin(a), fz = Math.cos(a);
  if(d.dir === 2 || d.dir === 3){ const s = i ? -1 : 1, o = (i && d.dir === 2) ? d.off2 : d.off; return Eng.mat.trs([d.x + s*rx*o, d.y, d.z + s*rz*o], d.angle + (i ? 180 : 0), 0, 0, d.scale); }
  if(d.dir === 0 || d.dir === 4){
    const s = i ? -1 : 1;
    return Eng.mat.trs([d.x + s*(rx*d.off + fx*d.zo), d.y, d.z + s*(rz*d.off + fz*d.zo)], d.angle + (i ? 180 : 0), 0, 0, d.scale);
  }
  const s = i ? -1 : 1;                                // big door: both halves keep the frame's yaw, move in opposite directions
  return Eng.mat.trs([d.x + s*rx*d.off, d.y, d.z + s*rz*d.off], d.angle, 0, 0, d.scale);
}
function doorBoxes(d){
  for(let i = 0; i < 2; i++){
    const b = d.boxes[i]; if(d.single && i) { b.on = false; continue; }
    const M = slabMatrix(d, i), bb = d.mdl[i].bbox; let lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9];
    for(const x of [bb[0], bb[3]]) for(const y of [bb[1], bb[4]]) for(const z of [bb[2], bb[5]]){
      const p = Eng.mat.xfPoint(M, x, y, z); for(let c = 0; c < 3; c++){ lo[c] = Math.min(lo[c], p[c]); hi[c] = Math.max(hi[c], p[c]); }
    }
    b.x0 = lo[0]; b.y0 = lo[1]; b.z0 = lo[2]; b.x1 = hi[0]; b.y1 = hi[1]; b.z1 = hi[2]; b.on = true;
  }
}
function doorSfx(d, open){
  if(d.cp){ play2('SFX/Door/DoorCheckpoint.ogg', d.x, d.y+0.6, d.z); return; }
  const f = d.dir === 3 ? 'SFX/Door/Elevator' + (open ? 'Open' : 'Close') + rand(1,3) + '.ogg' : d.dir === 2 ? 'SFX/Door/Door2' + (open ? 'Open' : 'Close') + rand(1,3) + '.ogg' : d.dir === 1 ? 'SFX/Door/BigDoor' + (open ? 'Open' : 'Close') + rand(1,2) + '.ogg' : 'SFX/Door/Door' + (open ? 'Open' : 'Close') + rand(1,3) + '.ogg';
  play2(f, d.x, d.y+0.6, d.z);
}
// Main.bb UseDoor (dir 0 / keycard / locked branches)
function useDoor(d, showmsg=true, playsfx=true){
  const kmsg = () => { const kc = S.Msg.includes('The keycard') || S.Msg.includes('A keycard with'); return !kc || S.MsgTimer < TICKS*3; };
  if(d.keycard > 0){
    if(!S.SelectedItem){ if(showmsg && kmsg()) setMsg('A keycard is required to operate this door.', TICKS*7); return; }
    const m = /^key(\d)$/.exec(S.SelectedItem.t.tn), lvl = m ? +m[1] : -1;
    if(lvl === -1){ if(showmsg && kmsg()) setMsg('A keycard is required to operate this door.', TICKS*7); return; }
    else if(lvl >= d.keycard){
      S.SelectedItem = null;
      if(showmsg){
        if(d.locked){ smp('SFX/Interact/KeycardUse2.ogg', .9); setMsg('The keycard was inserted into the slot but nothing happened.', TICKS*7); return; }
        smp('SFX/Interact/KeycardUse1.ogg', .9); setMsg('The keycard was inserted into the slot.', TICKS*7);
      }
    } else {
      S.SelectedItem = null;
      if(showmsg){ smp('SFX/Interact/KeycardUse2.ogg', .9); setMsg(d.locked ? 'The keycard was inserted into the slot but nothing happened.' : 'A keycard with security clearance '+d.keycard+' or higher is required to operate this door.', TICKS*7); }
      return;
    }
  } else if(d.locked){
    if(showmsg){
      if(!(d.elev > 0)){ smp('SFX/Interact/Button2.ogg', .9); setMsg(d.open ? 'You pushed the button but nothing happened.' : 'The door appears to be locked.', TICKS*5); }
      else if(d.elev === 1) setMsg('You called the elevator.', TICKS*5);
      else if(d.elev === 3) setMsg('The elevator is already on this floor.', TICKS*5);
      else if(S.Msg !== 'You called the elevator.'){ if(S.Msg === 'You already called the elevator.' || S.MsgTimer < TICKS*3){ const r = rand(1,10); if(r === 1) setMsg('Stop spamming the button.', TICKS*7); else if(r === 2) setMsg('Pressing it harder does not make the elevator come faster.', TICKS*7); else if(r === 3) setMsg('If you continue pressing this button I will generate a Memory Access Violation.', TICKS*7); else setMsg('You already called the elevator.', TICKS*7); } }
    }
    return;
  }
  d.open = !d.open;
  if(playsfx) doorSfx(d, d.open);
  if(d.open) d.timerstate = d.timer;
  if(d.link && d.link.open !== d.open){ d.link.open = d.open; if(d.open) d.link.timerstate = d.link.timer; }
}
function stepDoor(d, f, silent){          // Main.bb UpdateDoors, movement part (Case 0 and Case 1)
  const K = d.fastopen + 1;
  if(d.open){
    if(d.openstate < 180){
      if(d.dir === 1){ d.openstate = Math.min(180, d.openstate + f*0.8); d.off += sinD(d.openstate) * f / 180.0; }
      else if(d.dir === 3){ d.openstate = Math.min(180, d.openstate + f*2*K); d.off += sinD(d.openstate) * (d.fastopen*2+1) * f / 162.0; }
      else if(d.dir === 2){ d.openstate = Math.min(180, d.openstate + f*2*K); d.off += sinD(d.openstate) * K * f / 85.0; d.off2 += sinD(d.openstate) * (d.fastopen*2+1) * f / 120.0; }
      else if(d.dir === 4){ d.openstate = Math.min(180, d.openstate + f*1.4); d.off += sinD(d.openstate) * f / 114.0; }   // SCP-914 booth doors
      else { d.openstate = Math.min(180, d.openstate + f*2*K); d.off += sinD(d.openstate) * (d.fastopen*2+1) * f / 80.0; }
    } else {
      d.fastopen = 0;
      if(d.timerstate > 0){ d.timerstate = Math.max(0, d.timerstate - f); if(d.timerstate === 0 && !silent){ d.open = false; doorSfx(d, false); } }
    }
  } else if(d.openstate > 0){
    if(d.dir === 1){ d.openstate = Math.max(0, d.openstate - f*0.8); d.off -= sinD(d.openstate) * f / 180.0; }
    else if(d.dir === 3){ d.openstate = Math.max(0, d.openstate - f*2*K); d.off -= sinD(d.openstate) * K * f / 162.0; }
    else if(d.dir === 2){ d.openstate = Math.max(0, d.openstate - f*2*K); d.off -= sinD(d.openstate) * K * f / 85.0; d.off2 -= sinD(d.openstate) * K * f / 120.0; }
    else if(d.dir === 4){ d.openstate = Math.max(0, d.openstate - f*1.4); d.off -= sinD(d.openstate) * f / 114.0; }
    else { d.openstate = Math.max(0, d.openstate - f*2*K); d.off -= sinD(d.openstate) * f * K / 80.0; }
    if(d.openstate <= 0){ d.fastopen = 0; d.off = 0; d.off2 = 0; d.zo = (d.dir === 0 || d.dir === 4) ? DOOR_ZO : 0; }
  } else { d.fastopen = 0; d.off = 0; d.zo = (d.dir === 0 || d.dir === 4) ? DOOR_ZO : 0; }
}
function updateDoors(){
  ClosestButton = null; ClosestDoor = null; E939.pressed = null;
  const alive = S.KillTimer >= 0 && !S.InvOpen && !conOpen;
  let bestD = 99;
  for(const d of DOORS){
    if((d.openstate >= 180 || d.openstate <= 0) && alive){
      for(const b of d.btn){
        if(Math.abs(S.x-b.p[0]) < 1.0 && Math.abs(S.z-b.p[2]) < 1.0){
          const hd = Math.hypot(S.x-b.p[0], S.z-b.p[2]);
          if(hd < 0.7){
            const dx = b.p[0]-S.x, dy = b.p[1]-S.camY, dz = b.p[2]-S.z, dd = Math.hypot(dx,dy,dz);
            const front = (S.x-b.p[0])*b.n[0] + (S.z-b.p[2])*b.n[1] > 0;      // EntityPick(temp, 0.6) only reaches the button from its front
            if(dd <= 0.6 && front && hd < bestD){ bestD = hd; ClosestButton = b; ClosestDoor = d; }
          }
        }
      }
    }
    stepDoor(d, F, false);
    doorBoxes(d);
  }
  if(ClosestButton && (mouseHit1 || hit.KeyE)){
    mouseHit1 = false;
    play2('SFX/Interact/Button.ogg', ClosestButton.p[0], ClosestButton.p[1], ClosestButton.p[2]);
    E939.pressed = ClosestDoor; useDoor(ClosestDoor, true);
  }
}
function pushDoors(list){
  const k = Eng.RoomScale, A = 0.5, D = 0.5;
  for(const d of DOORS){
    if(Math.abs(d.x - S.x) > 26 || Math.abs(d.z - S.z) > 26) continue;
    if(d.dir !== 1) list.push({ mdl:DOOR_MODELS['DoorFrame.x'], M:Eng.mat.trs([d.x,d.y,d.z], d.angle,0,0,[k,k,k]), amb:A, dir:D });
    list.push({ mdl:d.mdl[0], M:slabMatrix(d, 0), amb:A, dir:D });
    if(!d.single) list.push({ mdl:d.mdl[1], M:slabMatrix(d, 1), amb:A, dir:D });
    d.btn.forEach(b => list.push({ mdl:DOOR_MODELS[d.keycard > 0 ? 'ButtonKeycard.x' : 'Button.x'], M:Eng.mat.trs(b.p, b.yaw, 0, 0, [.03,.03,.03]), amb:A, dir:D }));
  }
}
// DrawGUI: hand icon at the button's direction relative to the view
function handAt(h, px, py, pz, src){
  if(h.dataset.s !== src){ h.src = src; h.dataset.s = src; }
  const dx = px-S.x, dy = py-S.camY, dz = pz-S.z;
  const yTo = Math.atan2(-dx, dz)/RAD, pTo = Math.atan2(-dy, Math.hypot(dx,dz))/RAD;
  let yv = wrap360(S.yaw - yTo), pv = wrap360(S.pitch - pTo);
  if(yv > 90 && yv <= 180) yv = 90; if(yv > 180 && yv < 270) yv = 270;
  if(pv > 90 && pv <= 180) pv = 90; if(pv > 180 && pv < 270) pv = 270;
  h.style.display = 'block';
  h.style.transform = `translate(${(sinD(yv)*100/3).toFixed(2)}cqw, ${(-sinD(pv)*100/ASPECT/3).toFixed(2)}cqw)`;
}
function handAtItem(h){ handAt(h, ClosestItem.x, ClosestItem.y, ClosestItem.z, ASSETS.hud_hand2); }
function handCentre(h){ if(h.dataset.s !== ASSETS.hud_hand){ h.src = ASSETS.hud_hand; h.dataset.s = ASSETS.hud_hand; } h.style.display = 'block'; h.style.transform = ''; }
function handAtButton(h){
  const b = ClosestButton, dx = b.p[0]-S.x, dy = b.p[1]-S.camY, dz = b.p[2]-S.z;
  if(h.dataset.s !== ASSETS.hud_hand){ h.src = ASSETS.hud_hand; h.dataset.s = ASSETS.hud_hand; }
  const yTo = Math.atan2(-dx, dz)/RAD, pTo = Math.atan2(-dy, Math.hypot(dx,dz))/RAD;
  let yv = wrap360(S.yaw - yTo), pv = wrap360(S.pitch - pTo);
  if(yv > 90 && yv <= 180) yv = 90; if(yv > 180 && yv < 270) yv = 270;
  if(pv > 90 && pv <= 180) pv = 90; if(pv > 180 && pv < 270) pv = 270;
  h.style.display = 'block';
  h.style.transform = `translate(${(sinD(yv)*100/3).toFixed(2)}cqw, ${(-sinD(pv)*100/ASPECT/3).toFixed(2)}cqw)`;
}
function doorCmd(a){
  if(!a.length) return DOORS.map((d,i) => `${i}: ${d.name}  ${d.open ? 'open' : 'closed'}${d.locked ? ' LOCKED' : ''}  key ${d.keycard}  at ${d.x.toFixed(1)}, ${d.z.toFixed(1)}`).join('\n');
  const list = a[0] === 'all' ? DOORS : [DOORS[+a[0]]];
  if(list.some(d => !d)) throw 'usage: door [<n>|all] [open|close|toggle|lock|unlock]  (no args: list)';
  const m = (a[1] || 'toggle').toLowerCase();
  for(const d of list){
    if(m === 'open') d.open = true; else if(m === 'close') d.open = false; else if(m === 'toggle') d.open = !d.open;
    else if(m === 'lock') d.locked = true; else if(m === 'unlock') d.locked = false; else throw 'usage: door [<n>|all] [open|close|toggle|lock|unlock]';
  }
  return 'ok';
}

/* ============================================================
   Map generator — port of MapSystem.bb CreateMap(): hallway random walk on a MapWidth x MapHeight grid,
   forced ROOM1/ROOM4/ROOM2C passes, shape + angle selection per cell, doors at the cell boundaries.
   Differences: only generic zone-1 templates (static meshes, no FillRoom scripting), the start room sits at world (0,0)
   and the grid is shifted to it, and every opening that has no neighbouring room gets a LOCKED door (user request).
   ============================================================ */
const MAP_SIZE = 18, SPACING = 8;                     // options.ini "map size = 18", RoomSpacing 8
const ROOM_SET = {                                    // rooms.ini zone-1 templates [file, commonness]
  R1:  [['endroom',100]],
  R2:  [['room2',45],['room2_2',40],['room2_3',35],['room2_4',30],['room2_5',35]],
  R2C: [['room2C',40],['room2c2',30]],
  R3:  [['room3',100],['room3_2',100],['room3_3',20]],
  R4:  [['room4',100],['room4_2',80]],
};
// HCZ (zone 2) and EZ (zone 3) generic templates from rooms.ini [file, commonness]
const ROOM_SET_Z = [ROOM_SET, {
  R1:  [['endroom2',100]],
  R2:  [['tunnel',100],['tunnel2',70],['room2pipes',50],['room2pit',75],['room2pipes2',70],['room2tesla_hcz',100]],
  R2C: [['room2Ctunnel',40]],
  R3:  [['room3pit',100],['room3tunnel',100],['room3z2',100]],
  R4:  [['room4pit',100],['4tunnels',100]],
}, {
  R1:  [['endroom',100]],
  R2:  [['room2z3',75],['room2offices',30],['room2offices2',20],['room2offices3',20],['room2toilets',30],['room2tesla',100],['room2z3_2',25]],
  R2C: [['room2Cz3',100]],
  R3:  [['room3z3',100]],
  R4:  [['room4z3',100]],
}];
// openings by shape and angle (derived from CreateMap's angle choice + the shouldSpawnDoor tables)
const OPENINGS = {
  R1:  { 0:'N', 90:'E', 180:'S', 270:'W' },
  R2:  { 0:'NS', 180:'NS', 90:'EW', 270:'EW' },
  R2C: { 0:'NE', 90:'ES', 180:'SW', 270:'WN' },
  R3:  { 0:'NEW', 90:'NES', 180:'ESW', 270:'NSW' },
  R4:  { 0:'NESW' },
};
let MAP = null;
function generateMap(seedStr){
  const W = MAP_SIZE, H = MAP_SIZE;
  let seed = 0, shift = 0;                            // Main.bb GenerateSeedNumber
  for(const ch of String(seedStr)){ seed = (seed ^ (ch.charCodeAt(0) << shift)) | 0; shift = (shift+1) % 24; }
  let st = seed >>> 0;
  const rnd = () => { st = (st + 0x6D2B79F5) >>> 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const Rand = (a, b) => b === undefined ? 1 + Math.floor(rnd()*a) : a + Math.floor(rnd()*(b-a+1));
  const SZ = W + 6, M = new Int16Array(SZ*SZ);
  const mt = (x, y) => (x < -2 || y < -2 || x > W+2 || y > H+2) ? 0 : M[(y+3)*SZ + x+3];
  const set = (x, y, v) => { M[(y+3)*SZ + x+3] = v; };
  const bit = v => v > 1 ? 1 : v;                     // Min(MapTemp,1)
  const GetZone = y => Math.min(Math.floor((W - y)/W*3), 2);

  let x = Math.floor(W/2), y = H - 2, temp = 0, i, x2, y2, tempheight, height;
  for(i = y; i <= H-1; i++) set(x, i, 1);
  do {
    let width = Rand(10, 15);
    if(x > W*0.6) width = -width; else if(x > W*0.4) x = x - Math.trunc(width/2);
    if(x + width > W-3) width = W-3-x; else if(x + width < 2) width = -x+2;
    x = Math.min(x, x + width); width = Math.abs(width);
    for(i = x; i <= x + width; i++) set(Math.min(i, W), y, 1);
    height = Rand(3, 4);
    if(y - height < 1) height = y-1;
    const yhall = Rand(4, 5);
    if(GetZone(y-height) !== GetZone(y-height+1)) height--;
    for(i = 1; i <= yhall; i++){
      x2 = Math.max(Math.min(Rand(x, x + width-1), W-2), 2);
      while(mt(x2, y-1) || mt(x2-1, y-1) || mt(x2+1, y-1)) x2++;
      if(x2 < x + width){
        if(i === 1){ tempheight = height; x2 = Rand(2) === 1 ? x : x + width; } else tempheight = Rand(1, height);
        for(y2 = y - tempheight; y2 <= y; y2++) set(x2, y2, GetZone(y2) !== GetZone(y2+1) ? 255 : 1);
        if(tempheight === height) temp = x2;
      }
    }
    x = temp; y = y - height;
  } while(!(y < 2));

  const R1 = [0,0,0], R2 = [0,0,0], R2C = [0,0,0], R3 = [0,0,0], R4 = [0,0,0];
  for(y = 1; y <= H-1; y++){
    const zone = GetZone(y);
    for(x = 1; x <= W-1; x++){
      if(mt(x,y) > 0){
        temp = bit(mt(x+1,y)) + bit(mt(x-1,y)) + bit(mt(x,y+1)) + bit(mt(x,y-1));
        if(mt(x,y) < 255) set(x, y, temp);
        switch(mt(x,y)){
          case 1: R1[zone]++; break;
          case 2: if(bit(mt(x+1,y)) + bit(mt(x-1,y)) === 2) R2[zone]++; else if(bit(mt(x,y+1)) + bit(mt(x,y-1)) === 2) R2[zone]++; else R2C[zone]++; break;
          case 3: R3[zone]++; break;
          case 4: R4[zone]++; break;
        }
      }
    }
  }
  // force more room1s
  for(i = 0; i <= 2; i++){
    temp = -R1[i] + 5;
    if(temp > 0){
      const y0 = Math.floor(H/3)*(2-i) + 1, y1 = (Math.floor(H/3)*((2-i)+1.0)) - 2;
      outer1: for(y = y0; y <= y1; y++){
        for(x = 2; x <= W-2; x++){
          if(mt(x,y) === 0 && bit(mt(x+1,y)) + bit(mt(x-1,y)) + bit(mt(x,y+1)) + bit(mt(x,y-1)) === 1){
            if(mt(x+1,y)){ x2 = x+1; y2 = y; } else if(mt(x-1,y)){ x2 = x-1; y2 = y; } else if(mt(x,y+1)){ x2 = x; y2 = y+1; } else { x2 = x; y2 = y-1; }
            let placed = false;
            if(mt(x2,y2) > 1 && mt(x2,y2) < 4){
              if(mt(x2,y2) === 2){
                if(bit(mt(x2+1,y2)) + bit(mt(x2-1,y2)) === 2 || bit(mt(x2,y2+1)) + bit(mt(x2,y2-1)) === 2){ R2[i]--; R3[i]++; placed = true; }
              } else { R3[i]--; R4[i]++; placed = true; }
              if(placed){ set(x2, y2, mt(x2,y2)+1); set(x, y, 1); R1[i]++; temp--; }
            }
          }
          if(temp === 0) break outer1;
        }
      }
    }
  }
  // force more room4s and room2Cs
  for(i = 0; i <= 2; i++){
    let zone, temp2;
    if(i === 2){ zone = 2; temp2 = Math.floor(H/3); }
    else if(i === 1){ zone = Math.floor(H/3) + 1; temp2 = Math.round(H*(2/3) - 1); }
    else { zone = Math.round(H*(2/3) + 1); temp2 = H-2; }
    if(R4[i] < 1){
      temp = 0;
      outer4: for(y = zone; y <= temp2; y++){
        for(x = 2; x <= W-2; x++){
          if(mt(x,y) === 3){
            if(!(mt(x+1,y) | mt(x+1,y+1) | mt(x+1,y-1) | mt(x+2,y))){ set(x+1, y, 1); temp = 1; }
            else if(!(mt(x-1,y) | mt(x-1,y+1) | mt(x-1,y-1) | mt(x-2,y))){ set(x-1, y, 1); temp = 1; }
            else if(!(mt(x,y+1) | mt(x+1,y+1) | mt(x-1,y+1) | mt(x,y+2))){ set(x, y+1, 1); temp = 1; }
            else if(!(mt(x,y-1) | mt(x+1,y-1) | mt(x-1,y-1) | mt(x,y-2))){ set(x, y-1, 1); temp = 1; }
            if(temp === 1){ set(x, y, 4); R4[i]++; R3[i]--; R1[i]++; break outer4; }
          }
        }
      }
    }
    if(R2C[i] < 1){
      temp = 0; zone++; temp2--;
      outer2: for(y = zone; y <= temp2; y++){
        for(x = 3; x <= W-3; x++){
          if(mt(x,y) === 1){
            if(mt(x-1,y) > 0){
              if(mt(x,y-1)+mt(x,y+1)+mt(x+2,y) === 0){
                if(mt(x+1,y-2)+mt(x+2,y-1)+mt(x+1,y-1) === 0){ set(x,y,2); set(x+1,y,2); set(x+1,y-1,1); temp = 1; }
                else if(mt(x+1,y+2)+mt(x+2,y+1)+mt(x+1,y+1) === 0){ set(x,y,2); set(x+1,y,2); set(x+1,y+1,1); temp = 1; }
              }
            } else if(mt(x+1,y) > 0){
              if(mt(x,y-1)+mt(x,y+1)+mt(x-2,y) === 0){
                if(mt(x-1,y-2)+mt(x-2,y-1)+mt(x-1,y-1) === 0){ set(x,y,2); set(x-1,y,2); set(x-1,y-1,1); temp = 1; }
                else if(mt(x-1,y+2)+mt(x-2,y+1)+mt(x-1,y+1) === 0){ set(x,y,2); set(x-1,y,2); set(x-1,y+1,1); temp = 1; }
              }
            } else if(mt(x,y-1) > 0){
              if(mt(x-1,y)+mt(x+1,y)+mt(x,y+2) === 0){
                if(mt(x-2,y+1)+mt(x-1,y+2)+mt(x-1,y+1) === 0){ set(x,y,2); set(x,y+1,2); set(x-1,y+1,1); temp = 1; }
                else if(mt(x+2,y+1)+mt(x+1,y+2)+mt(x+1,y+1) === 0){ set(x,y,2); set(x,y+1,2); set(x+1,y+1,1); temp = 1; }
              }
            } else if(mt(x,y+1) > 0){
              if(mt(x-1,y)+mt(x+1,y)+mt(x,y-2) === 0){
                if(mt(x-2,y-1)+mt(x-1,y-2)+mt(x-1,y-1) === 0){ set(x,y,2); set(x,y-1,2); set(x-1,y-1,1); temp = 1; }
                else if(mt(x+2,y-1)+mt(x+1,y-2)+mt(x+1,y-1) === 0){ set(x,y,2); set(x,y-1,2); set(x+1,y-1,1); temp = 1; }
              }
            }
            if(temp === 1){ R2C[i]++; R2[i]++; break outer2; }
          }
        }
      }
    }
  }

  // ---- create the rooms (grid y runs south, like the game)
  const pick = (shape, zn = 0) => { const set_ = ROOM_SET_Z[zn][shape]; let tot = 0; for(const t of set_) tot += t[1]; const r = Rand(tot); let acc = 0; for(const t of set_){ acc += t[1]; if(r > acc - t[1] && r <= acc) return t[0]; } return set_[0][0]; };
  const rooms = []; const at = {};
  let startRoom = null;
  for(y = H-1; y >= 1; y--){
    for(x = 1; x <= W-2; x++){
      const v = mt(x,y);
      if(v === 255){ const cp = y > H/2 ? 'checkpoint1' : 'checkpoint2'; const r = { x, y, shape:'R2', angle:0, zone: cp === 'checkpoint1' ? 0 : 1, tpl: cp, sp: cp, cp:true }; rooms.push(r); at[x+','+y] = r; }
      else if(v > 0){
        const n = bit(mt(x+1,y)) + bit(mt(x-1,y)) + bit(mt(x,y+1)) + bit(mt(x,y-1));
        let shape, angle = 0;
        if(n === 1){
          shape = 'R1';
          if(mt(x,y+1)) angle = 180; else if(mt(x-1,y)) angle = 270; else if(mt(x+1,y)) angle = 90;
        } else if(n === 2){
          if(mt(x-1,y) > 0 && mt(x+1,y) > 0){ shape = 'R2'; angle = Rand(2) === 1 ? 90 : 270; }
          else if(mt(x,y-1) > 0 && mt(x,y+1) > 0){ shape = 'R2'; angle = Rand(2) === 1 ? 180 : 0; }
          else {
            shape = 'R2C';
            if(mt(x-1,y) > 0 && mt(x,y+1) > 0) angle = 180; else if(mt(x+1,y) > 0 && mt(x,y+1) > 0) angle = 90; else if(mt(x-1,y) > 0 && mt(x,y-1) > 0) angle = 270;
          }
        } else if(n === 3){
          shape = 'R3';
          if(!mt(x,y-1)) angle = 180; else if(!mt(x-1,y)) angle = 90; else if(!mt(x+1,y)) angle = 270;
        } else shape = 'R4';
        const r = { x, y, shape, angle, zone: GetZone(y), tpl: pick(shape, GetZone(y)) };
        if(shape === 'R1' && !startRoom){ r.start = true; startRoom = r; }       // MapRoom(ROOM1,0) = "start"
        rooms.push(r); at[x+','+y] = r;
      }
    }
  }
  // ---- CreateMap zone-1 special rooms: MapRoom(type,index) = name, SetRoom() slides to the next free slot
  const byShape = { R1: rooms.filter(r => r.shape === 'R1'), R2: rooms.filter(r => r.shape === 'R2' && !r.cp), R2C: rooms.filter(r => r.shape === 'R2C'), R3: rooms.filter(r => r.shape === 'R3'), R4: rooms.filter(r => r.shape === 'R4') };
  const MR = { R1:{}, R2:{}, R2C:{}, R3:{}, R4:{} };
  MR.R1[0] = 'start';
  const SetRoom = (name, type, pos, minp, maxp) => {
    if(maxp < minp) return false;
    let looped = false;
    while(MR[type][pos] !== undefined){ pos++; if(pos > maxp){ if(!looped){ pos = minp + 1; looped = true; } else return false; } }
    MR[type][pos] = name; return true;
  };
  const fl = Math.floor;
  let mn = 1, mx = R1[0] - 1;
  SetRoom('roompj', 'R1', fl(0.1*R1[0]), mn, mx);
  SetRoom('914', 'R1', fl(0.3*R1[0]), mn, mx);
  SetRoom('room1archive', 'R1', fl(0.5*R1[0]), mn, mx);
  SetRoom('room205', 'R1', fl(0.6*R1[0]), mn, mx);
  MR.R2C[0] = 'lockroom';
  mn = 1; mx = R2[0] - 1;
  MR.R2[0] = 'room2closets';
  for(const [n, f] of [['room2testroom2',0.1],['room2scps',0.2],['room2storage',0.3],['room2gw_b',0.4],['room2sl',0.5],['room012',0.55],['room2scps2',0.6],['room1123',0.7],['room2elevator',0.85]]) SetRoom(n, 'R2', fl(f*R2[0]), mn, mx);
  MR.R3[fl((0.2 + rnd()*0.6)*R3[0])] = 'room3storage';
  MR.R2C[fl(0.5*R2C[0])] = 'room1162';
  MR.R4[fl(0.3*R4[0])] = 'room4info';
  SetRoom('room2ccont', 'R2C', fl(0.8*R2C[0]), 1, R2C[0] - 1);
  const SPFILE = { '914':'machineroom', start:null, lockroom:'lockroom', room1162:'room1162', room4info:'room4info', room3storage:'room3storage', roompj:'roompj', room1archive:'room1archive', room205:'room205', room1123:'1123' };
  let r914 = null;
  for(const shp of Object.keys(MR)){
    for(const idx of Object.keys(MR[shp])){
      const nm = MR[shp][idx], r = byShape[shp][+idx];
      if(!r || nm === 'start') continue;
      r.sp = nm; r.tpl = SPFILE[nm] || nm;
      if(nm === '914'){ r.is914 = true; r914 = r; }
    }
  }
  { let seen = 0; for(const r of byShape.R3){ if(!r || r.sp) continue; if(++seen === 2){ r.tpl = 'room3pit'; r.pit = true; break; } } }   // room3pit (zone1=2 in rooms.ini)
  const x0 = startRoom.x, y0 = startRoom.y;
  for(const r of rooms){
    r.wx = (r.x - x0)*SPACING; r.wz = (r.y - y0)*SPACING;
    r.file = r.start ? 'GFX/map/173_opt.rmesh' : 'GFX/map/' + r.tpl + '_opt.rmesh';
    r.open = OPENINGS[r.shape][r.angle];
  }
  // ---- doors: one per connected pair at the east/south boundary (CreateMap), plus a LOCKED one on every opening that leads nowhere
  const doors = []; const D = { N:[0,-1], E:[1,0], S:[0,1], W:[-1,0] };
  const mk = (name, px, pz, angle, locked) => doors.push({ name, x:px, y:0, z:pz, angle, big:0, open: locked ? false : Math.max(Rand(-3, 1), 0) === 1, locked, key:0, buttons:'both' });
  let lockedCount = 0;
  for(const r of rooms){
    for(const dir of r.open){
      const nb = at[(r.x + D[dir][0]) + ',' + (r.y + D[dir][1])];
      const tag = '(' + r.x + ',' + r.y + ')';
      const px = r.wx + D[dir][0]*SPACING/2, pz = r.wz + D[dir][1]*SPACING/2, ang = (dir === 'E' || dir === 'W') ? 90 : 0;
      if(nb && nb.open.includes({N:'S',S:'N',E:'W',W:'E'}[dir])){ if(dir === 'E' || dir === 'S') mk('door ' + tag + ' ' + dir, px, pz, ang, false); }
      else { mk('door ' + tag + ' ' + dir + ' (leads nowhere, locked)', px, pz, ang, true); lockedCount++; }
    }
  }
  // the start room's own mesh already has a locked door at its south end (CreateDoor in Case "start"), no boundary door needed there
  return { seed: String(seedStr), W, H, rooms, doors, at, start: startRoom, r914, lockedCount, grid: (xx, yy) => mt(xx, yy) };
}
function mapAscii(m){
  const out = [];
  for(let y = 0; y < m.H; y++){
    let row = '';
    for(let x = 0; x < m.W; x++){
      const r = m.at[x+','+y];
      row += !r ? '  ' : r.start ? 'S ' : r.is914 ? '9 ' : ({R1:'1', R2:'2', R2C:'C', R3:'3', R4:'4'}[r.shape]) + ' ';
    }
    out.push(row);
  }
  return out.join('\n');
}

/* ============================================================
   Decals — CreateDecal (Main.bb 10771) for floor sprites: DecalTextures ids as in LoadDecals (decal1..7 = ids 0..6, blooddrop1/2 = ids 15/16).
   ============================================================ */
const DECAL_FILES = { 0:'GFX/decal1.png', 1:'GFX/decal2.png', 2:'GFX/decal3.png', 3:'GFX/decal4.png', 4:'GFX/decal5.png', 5:'GFX/decal6.png', 6:'GFX/decal7.png', 15:'GFX/blooddrop1.png', 16:'GFX/blooddrop2.png' };
function addDecal(id, x, y, z, size, alpha, yaw){
  const f = DECAL_FILES[id]; if(!f || !Eng.has(f)) return null;
  return Eng.addDecal(f, x, y, z, size, yaw === undefined ? rand(0,359) : yaw, alpha === undefined ? 1 : alpha);
}
function clearDecals(){ Eng.decals.length = 0; }
// MovePlayer: while bleeding, drops land on the floor below the player (EntityPick(pvt, 0.3))
function bloodDrip(){
  const x = S.x + rnd(-0.05, 0.05), z = S.z + rnd(-0.05, 0.05);
  const g = Eng.groundAt(x, S.y - 0.05, z, 0.3); if(!g) return;
  addDecal(rand(15,16), x, g.y + 0.005, z, rnd(0.03, 0.08)*Math.min(S.Injuries, 3.0), 1.0);
}

/* ============================================================
   S-NAV Navigator — port of the "navigator"/"nav" case of UpdateGUI (Main.bb ~6617), MapFound updates (Main.bb ~7694),
   battery drain (state - 0.005*FPSfactor, only while held), the 9V battery combine (Main.bb ~5510) and the held darkening (Main.bb 3125).
   Images: GFX/items/Navigator.png (magenta = transparent), GFX/navigator/roomborder0-3.png, batterymeter.png.
   ============================================================ */
const NAV = { cv:null, g:null, img:{}, found:new Set(), vis:false, loading:false };
function navMask(url){
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for(let i = 0; i < p.length; i += 4) if(p[i] === 255 && p[i+1] === 0 && p[i+2] === 255) p[i+3] = 0;
      g.putImageData(d, 0, 0); res(c);
    };
    im.onerror = () => res(null); im.src = url;
  });
}
function initNav(){
  NAV.found.clear();
  if(NAV.cv || NAV.loading) return;
  NAV.loading = true;
  (async () => {
    const names = { frame:'navframe', b0:'navb0', b1:'navb1', b2:'navb2', b3:'navb3', bat:'navbat' };
    for(const [k, a] of Object.entries(names)) NAV.img[k] = ASSETS[a] ? await navMask(ASSETS[a]) : null;
    const cv = document.createElement('canvas'); cv.id = 'navcv';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;display:none;image-rendering:pixelated';
    $('stage').appendChild(cv); NAV.cv = cv; NAV.g = cv.getContext('2d');
    NAV.loading = false;
  })();
}
function navHeld(){ const it = S.SelectedItem; return (it && it.t.tn === 'nav' && !S.InvOpen && S.KillTimer >= 0) ? it : null; }

function updateNav(){
  // MapFound(...) = 1 for every room within 12 m (Main.bb UpdateRooms loop)
  if(typeof MAP !== 'undefined' && MAP){
    for(const r of MAP.rooms) if(Math.abs(S.x - r.wx) < 12.0 && Math.abs(S.z - r.wz) < 12.0) NAV.found.add(r.x + ',' + r.y);
  }
  const it = navHeld();
  if(!NAV.cv){ return; }
  if(!it){ if(NAV.vis){ NAV.cv.style.display = 'none'; NAV.vis = false; } return; }
  if(it.t.nav === 3) it.state = 101;                       // Ultimate: infinite power, no battery
  else if(it.state <= 100) it.state = Math.max(0, it.state - F*0.005);
  const cv = NAV.cv, st = $('stage'), W = st.clientWidth, H = st.clientHeight;
  if(cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
  if(!NAV.vis){ cv.style.display = 'block'; NAV.vis = true; }
  const g = NAV.g, sc = H/768, GW = W/sc, GH = 768;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  g.setTransform(sc, 0, 0, sc, 0, 0); g.imageSmoothingEnabled = false;
  const fr = NAV.img.frame; if(!fr) return;
  const w = 287, h = 256;
  const x = GW - fr.width*0.5 + 20, y = GH - fr.height*0.4 - 85;
  const xx = x - fr.width/2, yy = y - fr.height/2 + 85;
  g.drawImage(fr, xx, yy);
  const name = it.name, red = name === 'S-NAV Navigator', full = name === 'S-NAV 310 Navigator' || name === 'S-NAV Navigator Ultimate';
  const col = red ? 'rgb(100,0,0)' : 'rgb(30,30,30)';
  g.font = 'bold 15px "Courier New", monospace'; g.textBaseline = 'top';
  if(it.state > 0){
    // map cells (clip = DrawImageRect NavBG, xx+80, yy+70, 270, 230)
    g.save(); g.beginPath(); g.rect(xx + 80, yy + 70, 270, 230); g.clip();
    if(typeof MAP !== 'undefined' && MAP){
      const pcx = Math.round(S.x/SPACING), pcz = Math.round(S.z/SPACING);
      for(const r of MAP.rooms){
        const cx = Math.round(r.wx/SPACING), cz = Math.round(r.wz/SPACING);
        if(Math.abs(cx - pcx) > 6 || Math.abs(cz - pcz) > 6) continue;
        if(!(NAV.found.has(r.x + ',' + r.y) || full)) continue;
        const dx = x - (r.wx - S.x)*3, dy = y + (r.wz - S.z)*3;
        const none = (ox, oy) => !MAP.at[(r.x + ox) + ',' + (r.y + oy)];
        if(none(1, 0))  g.drawImage(NAV.img.b3, dx - 12, dy - 12);
        if(none(-1, 0)) g.drawImage(NAV.img.b1, dx - 12, dy - 12);
        if(none(0, -1)) g.drawImage(NAV.img.b0, dx - 12, dy - 12);
        if(none(0, 1))  g.drawImage(NAV.img.b2, dx - 12, dy - 12);
      }
    }
    g.restore();
    g.strokeStyle = col; g.lineWidth = 1; g.strokeRect(xx + 80 + .5, yy + 70 + .5, 270, 230);
    g.fillStyle = col; g.strokeStyle = col;
    if((performance.now() % 1000) > 300){
      if(!full) g.fillText('MAP DATABASE OFFLINE', x - w/2 + 10, y - h/2 + 10);
      const yv = S.yaw - 90;
      const x1 = x + cosD(yv)*6, y1 = y - sinD(yv)*6, x2 = x + cosD(yv-140)*5, y2 = y - sinD(yv-140)*5, x3 = x + cosD(yv+140)*5, y3 = y - sinD(yv+140)*5;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.stroke();
    }
    if(it.state <= 100){
      const xt = x - w/2 + 196, yt = y - h/2 + 10;
      g.strokeRect(xt + .5, yt + .5, 80, 20);
      for(let i = 1; i <= Math.ceil(it.state/10); i++) if(NAV.img.bat) g.drawImage(NAV.img.bat, xt + i*8 - 6, yt + 4);
    }
  }
}

// UpdateGUI: combining a battery with a navigator (dragging one inventory item onto another)
function combineItems(a, b){
  const ta = a.t.tn, tb = b.t.tn;
  if(tb === 'nav'){
    if(ta === 'bat'){
      if(b.t.nav === 3){ setMsg('There seems to be no place for batteries in this navigator.', TICKS*5); return; }
      sfx.pick(a.t.snd); removeItem(a); b.state = 100; setMsg("You replaced the navigator's battery.", TICKS*5); return;
    }
    if(ta === '18vbat'){
      setMsg(b.t.nav === 3 ? 'There seems to be no place for batteries in this navigator.' : 'The battery does not fit inside this navigator.', TICKS*5); return;
    }
  }
  if(tb === 'nvgoggles'){
    if(ta === 'bat'){ sfx.pick(a.t.snd); removeItem(a); b.state = 1000; b.nvInit = true; setMsg("You replaced the goggles' battery.", TICKS*5); return; }
    if(ta === '18vbat'){ setMsg('There seems to be no place for batteries in these night vision goggles.', TICKS*5); return; }
  }
  setMsg('You cannot combine these two items.', TICKS*5);
}

/* ============================================================
   SCP-914 — port of FillRoom Case "914" (MapSystem.bb), UpdateEvents.bb Case "914" and Main.bb Use914.
   The room is GFX/map/machineroom_opt.rmesh (rooms.ini [914]); key/knob are GFX/map/914key.x / 914knob.x.
   ============================================================ */
let M914 = null;
const M914_MODELS = {};
let mouseDown1Real = false;
window.addEventListener('mousedown', e => { if(e.button === 0) mouseDown1Real = true; });
window.addEventListener('mouseup', e => { if(e.button === 0) mouseDown1Real = false; });
window.addEventListener('blur', () => { mouseDown1Real = false; });

function r914xf(R, lx, lz){ const a = R.angle*RAD, c = Math.cos(a), s = Math.sin(a); return [R.wx + lx*c - lz*s, R.wz + lx*s + lz*c]; }
// three doors of the room, exactly the CreateDoor calls of the FillRoom block (units of RoomScale, room-local)
function make914Doors(R){
  const k = 8/2048, A = R.angle, P = (lx, lz) => r914xf(R, lx*k, lz*k);
  const [ix, iz] = P(-624, 528), [ox, oz] = P(816, 528), [bx, bz] = P(0, -368), b0 = P(-496, -272), b1 = P(432, -368 - 192);
  return [
    { name:'SCP-914 intake door', tag:'914in',  x:ix, y:0, z:iz, angle:A+180, big:0, dir:4, open:true, locked:false, key:0, buttons:'none', single:true },
    { name:'SCP-914 output door', tag:'914out', x:ox, y:0, z:oz, angle:A+180, big:0, dir:4, open:true, locked:false, key:0, buttons:'none', single:true },
    { name:'SCP-914 door (keycard 2)', tag:'914main', x:bx, y:0, z:bz, angle:A, big:1, open:false, locked:false, key:2, buttons:'none',
      btnDefs:[ { p:[b0[0], 0.7, b0[1]], yaw:A+180 }, { p:[b1[0], 0.7, b1[1]], yaw:A+270 } ] },
  ];
}
async function load914(){
  for(const n of ['914key.x', '914knob.x']){
    const m = await Eng.loadModel('GFX/map/' + n, ['GFX/map']);
    const b = m.bbox, k = Eng.RoomScale;
    m.rad = 0.5*Math.max(b[3]-b[0], b[4]-b[1], b[5]-b[2])*k;
    M914_MODELS[n] = m;
  }
}
function init914(){
  M914 = null;
  const R = (typeof MAP !== 'undefined' && MAP) ? MAP.r914 : null;
  if(!R || !M914_MODELS['914key.x']) return;
  const k = 8/2048, P = (lx, ly, lz) => { const p = r914xf(R, lx*k, lz*k); return [p[0], ly, p[1]]; };
  M914 = { R, es:0, es2:0, key:0, knob:0, grab:null, hover:null,
    kp:P(0, 190*k, 374), np:P(0, 230*k, 374), p2:P(-712, 0.5, 640), p3:P(728, 0.5, 640),
    d:{ in:DOORS.find(d => d.tag === '914in'), out:DOORS.find(d => d.tag === '914out'), main:DOORS.find(d => d.tag === '914main') }, chn:null, setting:'' };
  const fa = P(960, 112*k, -40); spawnItem('firstaid', fa[0], fa[1], fa[2]).yaw = R.angle + 90;
}
function spawnItem(key, x, y, z, state){
  const tp = TPL[key];
  const it = { id:++lastItemId, t:tp, name:tp.name, x, z, y, vy:0, yaw:rand(0,359), picked:false, state:(state !== undefined ? state : (tp.nav !== undefined ? (tp.nav === 3 ? 101 : 100) : 0)), dist:99 };
  const m = tp.mdlData; if(m){ it.mdl = m.mdl; it.sc = m.sc; }
  items.push(it); return it;
}
const norm180 = a => { a = wrap360(a); return a > 180 ? a - 360 : a; };
function inViewOf(p, rad){                                  // EntityInView(obj, Camera) for a small object
  const dx = p[0]-S.x, dy = p[1]-S.camY, dz = p[2]-S.z, fx = -sinD(S.yaw), fz = cosD(S.yaw), cp = cosD(S.pitch), sp = sinD(S.pitch);
  const depth = dx*fx*cp - dy*sp + dz*fz*cp, side = dx*cosD(S.yaw) + dz*sinD(S.yaw), upv = dx*fx*sp + dy*cp + dz*fz*sp;
  return depth > 0.02 && Math.abs(side/depth) < TANV*ASPECT*1.1 && Math.abs(upv/depth) < TANV*1.1;
}
function rayHit(p, rad, maxT){                             // EntityPick(Camera, 1.0) against a small mesh (sphere stand-in)
  const fx = -sinD(S.yaw)*cosD(S.pitch), fy = -sinD(S.pitch), fz = cosD(S.yaw)*cosD(S.pitch);
  const ox = p[0]-S.x, oy = p[1]-S.camY, oz = p[2]-S.z, t = ox*fx + oy*fy + oz*fz;
  if(t < 0 || t > maxT) return false;
  const px = ox - fx*t, py = oy - fy*t, pz = oz - fz*t;
  return Math.hypot(px, py, pz) < rad;
}
let handWants914 = false;
function update914(){
  handWants914 = false;
  const m = M914; if(!m) return;
  const R = m.R, d = m.d;
  if(!(Math.abs(S.x - R.wx) < 4 && Math.abs(S.z - R.wz) < 4)) return;            // If PlayerRoom = e\room
  if(S.KillTimer < 0 || S.InvOpen || (typeof conOpen !== 'undefined' && conOpen)){ m.grab = null; if(m.es === 0) return; }
  const alive = S.KillTimer >= 0 && !S.InvOpen && !(typeof conOpen !== 'undefined' && conOpen);
  if(d.main.open) m.es2 = 1;

  // pick key / knob
  const kr = Math.max(M914_MODELS['914key.x'].rad, 0.06), nr = Math.max(M914_MODELS['914knob.x'].rad, 0.06);
  m.hover = null;
  if(alive){
    const hk = rayHit(m.kp, kr, 1.0), hn = rayHit(m.np, nr, 1.0);
    if(hk && hn) m.hover = Math.hypot(m.kp[0]-S.x, m.kp[1]-S.camY, m.kp[2]-S.z) < Math.hypot(m.np[0]-S.x, m.np[1]-S.camY, m.np[2]-S.z) ? 'key' : 'knob';
    else if(hk) m.hover = 'key'; else if(hn) m.hover = 'knob';
    if(m.hover){ handWants914 = true; if(mouseHit1) m.grab = m.hover; }
  }
  let down = mouseDown1Real || mouseHit1;
  if(touchMode){ if(mouseHit1 && !m.hover) m.grab = null; down = m.grab !== null; }
  if(!alive) down = false;
  if(down){
    if(m.grab === 'key'){
      if(m.es === 0){
        handWants914 = true;
        m.key -= S.mx1 * 2.5;
        let angle = wrap360(m.key);
        if(angle < 90) m.key = 361.0; else if(angle < 180) m.key = 180;
        if(angle < 181 && angle > 90){
          for(const it of items){                                      // original tests |dx| < 200 (metres, no RoomScale) — kept as is
            if(!it.picked && Math.abs(it.x - (R.wx - 712.0*8/2048)) < 200.0 && Math.abs(it.y - 648.0*8/2048) < 104.0){
              m.es = 1;
              m.chn = play2('SFX/SCP/914/Refining.ogg', m.np[0], m.np[1], m.np[2], 10);
              play2('SFX/SCP/914/DoorClose.ogg', d.out.x, 0.7, d.out.z, 10);
              break;
            }
          }
        }
      }
    } else if(m.grab === 'knob'){
      if(m.es === 0){
        handWants914 = true;
        m.knob -= S.mx1 * 2.5;
        const angle = wrap360(m.knob);
        if(angle > 90){ if(angle < 180) m.knob = 90.0; else if(angle < 270) m.knob = 270; }
      }
    }
  } else m.grab = null;

  let setting = '';
  if(m.grab !== 'knob'){
    let angle = wrap360(m.knob);
    if(angle < 22.5){ angle = 0; setting = '1:1'; }
    else if(angle < 67.5){ angle = 40; setting = 'coarse'; }
    else if(angle < 180){ angle = 90; setting = 'rough'; }
    else if(angle > 337.5){ angle = -1; setting = '1:1'; }
    else if(angle > 292.5){ angle = -40; setting = 'fine'; }
    else { angle = -90; setting = 'very fine'; }
    m.knob = curve(angle, norm180(m.knob), 20);
  }
  for(const w of ['key', 'knob']){
    if(m.grab === w){
      const p = w === 'key' ? m.kp : m.np;
      if(!inViewOf(p) || Math.hypot(p[0]-S.x, p[1]-S.camY, p[2]-S.z) > 1.0) m.grab = null;
    }
  }

  if(m.es > 0){
    m.es += F;
    d.out.open = false;
    if(m.es > 70*2){
      if(d.in.open) play2('SFX/SCP/914/DoorClose.ogg', d.in.x, 0.7, d.in.z, 10);
      d.in.open = false;
    }
    if(Math.hypot(S.x - m.p2[0], S.z - m.p2[2]) < 170.0*8/2048){
      if(setting === 'rough' || setting === 'coarse'){
        if(m.es > 70*2.6 && m.es - F < 70*2.6) Eng.audio.play('SFX/SCP/914/PlayerDeath.ogg', { vol:1 });
      }
      if(m.es > 70*3){
        switch(setting){
          case 'rough':
            S.KillTimer = Math.min(-1, S.KillTimer); S.BlinkTimer = -10;
            if(m.chn && m.chn.stop) try{ m.chn.stop(); }catch(e){}
            S.DeathMSG = '"A heavily mutilated corpse found inside the output booth of SCP-914. DNA testing identified the corpse as Class D Subject D-9341. The subject had obviously been "refined" by SCP-914 on the "Rough" setting, but we are still confused as to how he ended up inside the intake booth and who or what wound the key."';
            break;
          case 'coarse': case '1:1': case 'fine': case 'very fine':
            S.BlinkTimer = -10;
            if(m.es - F < 70*3) Eng.audio.play('SFX/SCP/914/PlayerUse.ogg', { vol:1 });
            break;
        }
      }
    }
    if(m.es > 6*70) m.key = curveAngle(0, norm180(m.key), 10.0); else m.key = 180;
    if(m.es > 12*70){
      for(const it of items.slice()){
        if(!it.picked && Math.hypot(it.x - m.p2[0], it.z - m.p2[2]) < 180.0*8/2048) use914(it, setting, m.p3[0], m.p3[1], m.p3[2]);
      }
      if(Math.hypot(S.x - m.p2[0], S.z - m.p2[2]) < 160.0*8/2048){
        switch(setting){
          case 'coarse': S.Injuries = 4.0; setMsg('You notice countless small incisions all around your body. They are bleeding heavily.', TICKS*8); break;
          case '1:1': S.invertMouse = !S.invertMouse; break;
          case 'fine': case 'very fine': S.SuperMan = true; break;
        }
        S.BlurTimer = 1000;
        S.x = m.p3[0]; S.z = m.p3[2]; S.y = m.p3[1] + 1.0; S.DropSpeed = 0;
      }
      d.in.open = true; d.out.open = true;
      m.key = 0; m.es = 0;
      play2('SFX/SCP/914/DoorOpen.ogg', d.in.x, 0.7, d.in.z, 10);
      play2('SFX/SCP/914/DoorOpen.ogg', d.out.x, 0.7, d.out.z, 10);
    }
  }
}
function curveAngle(val, old, smooth){                          // Main.bb CurveAngle
  const diff = ((val - old + 540) % 360) - 180;
  return old + diff / (smooth / F);
}
function push914(list){
  const m = M914; if(!m) return;
  if(Math.abs(m.R.wx - S.x) > 26 || Math.abs(m.R.wz - S.z) > 26) return;
  const k = Eng.RoomScale, A = m.R.angle;
  list.push({ mdl:M914_MODELS['914key.x'],  M:Eng.mat.trs(m.kp, A, 0, m.key,  [k,k,k]), amb:0.5, dir:0.5 });
  list.push({ mdl:M914_MODELS['914knob.x'], M:Eng.mat.trs(m.np, A, 0, m.knob, [k,k,k]), amb:0.5, dir:0.5 });
}

// Main.bb Use914 — items of this port. y/x/z = the output pivot.
function itemKey914(it){ return Object.keys(TPL).find(k => TPL[k] === it.t); }
function use914(it, setting, X, Y, Z){
  const k = itemKey914(it), rr = setting === 'rough' || setting === 'coarse';
  const mk = key => spawnItem(key, X, Y, Z), rm = () => { if(rr){ const g = Eng.groundAt(X, Y + 1.0, Z, 2.0); addDecal(0, X, (g ? g.y : Y - 0.45) + 0.005, Z, rnd(0.2, 0.25), rnd(0.8, 1.0)); } removeItem(it); }, mv = () => { it.x = X; it.y = Y; it.z = Z; it.vy = 0; };
  const swap = key => { mk(key); rm(); };
  const R = n => Math.floor(Math.random()*n) + 1;
  switch(k){
    case 'gasmask': case 'supergasmask':
      if(rr) rm(); else if(setting === '1:1') mv(); else swap('supergasmask'); break;
    case 'vest':
      if(rr) rm(); else if(setting === '1:1') mv(); else swap(setting === 'fine' ? 'finevest' : 'veryfinevest'); break;
    case 'hazmatsuit': case 'hazmatsuit2':
      if(rr) rm(); else swap(setting === '1:1' ? 'hazmatsuit' : 'hazmatsuit2'); break;
    case 'firstaid': case 'firstaid2':
      if(rr) rm(); else if(setting === '1:1') swap(R(2) === 1 ? 'firstaid2' : 'firstaid');
      else swap(setting === 'fine' ? 'finefirstaid' : 'veryfinefirstaid'); break;
    case 'key1': case 'key2': case 'key3': case 'key4': case 'key5': {
      if(rr){ rm(); break; }
      if(setting === '1:1'){ swap('card'); break; }
      let out;
      if(k === 'key1') out = R(5) === 1 ? 'mastercard' : 'key2';
      else if(k === 'key2') out = R(4) === 1 ? 'mastercard' : 'key3';
      else if(k === 'key3') out = R(15) === 1 ? 'key4' : 'card';
      else if(k === 'key4') out = R(4) === 1 ? 'mastercard' : 'key5';
      else out = 'mastercard';                                 // Key Card Omni does not exist in this port
      swap(out); break; }
    case 'card': case 'quarter':
      if(rr) rm(); else swap(setting === '1:1' ? 'key1' : 'key2'); break;
    case 'mastercard':
      if(setting === 'rough') rm();
      else if(setting === 'coarse'){ mk('quarter'); mk('quarter'); mk('quarter'); mk('quarter'); rm(); }
      else swap(setting === '1:1' ? 'key1' : 'key2'); break;
    case 'nav0': case 'nav1': case 'nav2': case 'nav3':
      if(rr) swap('electronics');
      else if(setting === '1:1') mk('nav1').state = 100;
      else if(setting === 'fine') mk('nav2').state = 100;
      else mk('nav3').state = 101;
      if(!rr) rm(); break;
    case 'bat': case 'bat18': case 'killbat':
      if(rr) rm(); else swap(setting === '1:1' ? 'bat18' : 'killbat'); break;
    case 'eyedrops': case 'eyedropsred': case 'fineeyedrops': case 'supereyedrops':
      if(rr) rm(); else swap(setting === '1:1' ? 'eyedropsred' : setting === 'fine' ? 'fineeyedrops' : 'supereyedrops'); break;
    case 'scp500': case 'pill': case 'scp500death':
      if(rr) break;                                            // original leaves the pill untouched on rough/coarse
      if(setting === '1:1') swap('pill');
      else if(setting === 'fine'){ const has = items.concat(Inventory).some(q => q && q.t && q.t.tn === 'scp427'); swap(has ? 'scp500death' : 'scp427'); }
      else swap('scp500death');
      break;
    case 'doc173':
      if(rr) rm(); else mv(); break;                           // 1:1 would roll a random document, fine would give an Origami
    default: mv();
  }
}

/* ============================================================
   Zone-1 special (SCP) rooms — doors and items of the FillRoom blocks in MapSystem.bb.
   Coordinates are the original room-local values in RoomScale units (x right, z forward at angle 0).
   Door: [x, z, angle, open, key, locked, buttons]  buttons: undefined = default pair, 'none', or [b0,b1]
   with each b = null (removed) | [x|null, z|null, yaw|null] (null component = default). Big/heavy/lift door
   models (big=2/3) and anything underground (y != 0) are not ported: they use the plain door or are skipped.
   ============================================================ */
const SP_DATA = {
  lockroom: { doors:[ [-736,-104,0,false,0,false,[[-288,-640,null],null]], [104,736,270,false,0,false,[[640,288,90],null]] ], items:[] },
  roompj: { doors:[ { big:1, x:0, z:-368, a:0, open:false, key:2, bd:[[-496,-272,180],[432,-560,270]] } ], items:[['doc372',800,176,1108],['radio',800,112,944]] },
  room2testroom2: { doors:[ [-240,640,90,false,1,false], [-512,384,0,false,0,false] ], items:[['key2',-914,137,61],['nav0',-312,264,176]] },
  room2storage: { doors:[ [-1288,0,270,false,0,false],[-760,0,270,false,0,false],[-264,0,270,false,0,false],[264,0,270,false,0,false],[760,0,270,false,0,false],[1288,0,270,false,0,false] ], items:[['doc939',352,176,256],['bat',352,112,448],['emptycup',-672,240,288],['key1',-672,240,224]] },
  room2elevator: { doors:[ [448,0,90,true,0,true,[[480,184,null],[416,-208,null]]] ], items:[] },
  room3storage: { doors:[
    { x:0, z:448, a:0, big:3, open:true, key:0, locked:false, bd:[[160,416,0],[-160,480,180]] },
    { x:5840, y:-5632, z:1048, a:0, big:3, open:false, key:0, locked:false, bd:[[6000,1008,0,-5452.8],[5680,1088,180,-5452.8]] },
    { x:608, z:-312, a:0, big:3, open:true, key:0, locked:false, bd:[[768,-352,0],[448,-272,180]] },
    { x:-456, y:-5632, z:-824, a:0, big:3, open:false, key:0, locked:false, bd:[[-280,-864,0,-5452.8],[-632,-784,180,-5452.8]] },
    { x:56, y:-5632, z:6344, a:90, big:2, open:false, key:0, locked:false, bd:[] },
    { x:1157, y:-5632, z:660, a:0, big:2, open:false, key:0, locked:true, bd:[] } ], items:[] },
  room012: { doors:[ [264,672,270,false,3,false,[[224,540,null],[304,840,null]]], { x:-512, y:-768, z:-336, a:0, open:false, key:0, locked:false, bd:[[176,-364,0,-512]] } ], items:[['doc012',-56,-576,-408]] },
  room2closets: { doors:[ [-240,0,90,false,0,false,[[-230,null,null],[-250,null,null]]] ], items:[['doc1048',736,176,736],['clipboard',736,224,-480],['doc1048a',736,224,-480],['gasmask',736,176,544],['bat',736,176,-448],['bat',730,176,-496],['bat',740,176,-560],['key1',736,240,752]] },
  room2scps: { doors:[ [264,0,90,false,3,false,[[320,null,null],[224,null,null]]], [-264,0,270,false,3,false,[[-320,null,null],[-224,null,null]]],
    [-560,-272,0,false,3,false],[560,-272,180,false,3,false],[560,272,180,false,3,false],[-560,272,0,false,3,false] ], items:[['scp714',-552,220,-760],['scp1025',552,224,-758],['scp860',568,178,760],['doc714',-728,288,-360],['doc427',-608,66,636]] },
  room205: { doors:[ [128,640,90,false,3,false], { x:-1392, y:-128, z:-384, a:0, open:false, key:3, locked:false, b:'none' } ], items:[] },
  room1archive: { doors:[ [0,-528,0,false,5,false] ], items:[] },
  room1123: { doors:[ [832,367,0,false,3,false,[[956,352,null],[713,384,null]]], [280,-607,90,false,0,false], {x:280,y:512,z:-607,a:90,open:false,key:0,locked:false} ], items:[['doc1123',511,125,-936],['scp1123',832,166,784],['gasmask',457,150,960],['leaflet',-816,704,888]] },
  room2gw_b: { doors:[ [336,-382,0,true,0,true,'none'], [336,462,180,true,0,true,'none'] ], items:[] },
  room1162: { doors:[ [248,-736,90,false,2,false] ], items:[['doc1162',863,152,-953]] },
  room2scps2: { doors:[ [288,576,90,false,3,true], [777,671,90,false,4,false], [556,296,0,false,3,false] ], items:[['scp1499',600,176,-228],['doc1499',840,260,224],['doc500',1152,224,336],['badge',364,5,716]] },
  room2sl: { doors:[ [480,-640,90,false,3,false,[[576,-480,270],null]] ], items:[] },
  checkpoint1: { doors:[ { x:48, z:-128, a:0, open:false, key:3, locked:true, b:[[-152,-352,null],[-152,96,null]], timer:350, link:1, cp:1 }, { x:-352, z:-128, a:0, open:false, key:3, locked:true, timer:350, link:0, cp:1 } ], items:[] },
  checkpoint2: { doors:[ { x:-48, z:128, a:0, open:false, key:5, locked:false, b:[[152,-96,null],[152,352,null]], timer:350, link:1, cp:2 }, { x:352, z:128, a:0, open:false, key:5, locked:false, timer:350, link:0, cp:2 } ], items:[] },
  room2ccont: { doors:[ [64,368,180,false,2,false] ], items:[] },
  intro173: (() => {
    const o = [], P = (x, z, a, open, locked, extra) => o.push(Object.assign({ x, z, a, open, key:0, locked }, extra || {}));
    P(288, 384, 90, false, false, { big:1, b:'none' });                 // 0  chamber door
    P(-1008, -688, 90, false, true, { b:'none' });                      // 1  airlock
    P(-2320, -1248, 90, true, true);                                    // 2
    P(-4352, -1248, 90, true, true);                                    // 3
    P(-3712, -128, 0, true, false, { y:-385 });                         // 4
    P(-3712, -2336, 0, false, true, { y:-385 });                        // 5
    P(-6864, -1248, 90, true, true);                                    // 6
    P(-5856, -1504, 0, false, true);                                    // 7
    P(-2432, -1000, 0, false, true, { b:[[-2592, -1016, null], [-2592, -984, null]] });  // 8
    let cell = -1;
    for(let zt = 0; zt < 2; zt++){
      P(-5760, 320 + 896*zt, 0, false, true); P(-8288, 320 + 896*zt, 0, zt === 0, true);
      for(let xt = 0; xt < 3; xt++) P(-(7424 - 512*xt), 1008 - 480*zt, zt === 0 ? 180 : 0, false, true, { b:'none' });
      for(let xt = 0; xt < 5; xt++){ if(xt === 2 && zt === 1) cell = o.length; P(-(5120 - 512*xt), 1008 - 480*zt, zt === 0 ? 180 : 0, false, true, { b:'none' }); }
    }
    return { doors:o, items:[], cell };
  })(),
  room3storage_: null, room4info: { doors:[], items:[] },
};
function makeSpecialDoors(rooms){
  const k = 8/2048, out = [];
  for(const R of rooms){
    const D = R.sp && SP_DATA[R.sp]; if(!D) continue;
    const A = R.angle, P = (lx, lz) => r914xf(R, lx, lz);
    D.doors.forEach((raw, i) => {
      const d = Array.isArray(raw) ? { x:raw[0], z:raw[1], a:raw[2], open:raw[3], key:raw[4], locked:raw[5], b:raw[6] } : raw;
      const px = d.x*k, pz = d.z*k, a = d.a*RAD, rx = Math.cos(a), rz = Math.sin(a), fx = -Math.sin(a), fz = Math.cos(a);
      const [wx, wz] = P(px, pz);
      const sp = { name: R.sp + ' door ' + (i+1), tag: R.sp + ':' + i, x:wx, y:(d.y||0)*k, z:wz, angle:A + d.a, big: d.big || 0, open:d.open, locked:d.locked, key:d.key, buttons:'both', timer:d.timer||0, cp:d.cp||0, uid:R.x+','+R.y+':'+i, linkUid: d.link !== undefined ? R.x+','+R.y+':'+d.link : null };
      if(d.bd){ sp.buttons = 'none'; sp.btnDefs = d.bd.map(b => { const p = P(b[0]*k, b[1]*k); return { p:[p[0], b[3] !== undefined ? b[3]*k : 0.7, p[1]], yaw:A + b[2] }; }); }
      else if(d.b === 'none') sp.buttons = 'none';
      else if(d.b){
        const def = [[px + rx*0.6 + fx*-0.1, pz + rz*0.6 + fz*-0.1, d.a], [px - rx*0.6 + fx*0.1, pz - rz*0.6 + fz*0.1, d.a + 180]];
        sp.buttons = 'none'; sp.btnDefs = [];
        d.b.forEach((b, j) => { if(!b) return; const bx = b[0] === null ? def[j][0] : b[0]*k, bz = b[1] === null ? def[j][1] : b[1]*k; const p = P(bx, bz); sp.btnDefs.push({ p:[p[0], 0.7, p[1]], yaw:A + (b[2] === null ? def[j][2] : b[2]) }); });
      }
      out.push(sp);
    });
  }
  return out;
}
function initSpecials(){
  S.Wearing714 = false; S.NV = 0; const nv = document.getElementById('nvov'); if(nv) nv.style.display = 'none';
  if(typeof MAP === 'undefined' || !MAP) return;
  const k = 8/2048;
  for(const R of MAP.rooms){
    const D = R.sp && SP_DATA[R.sp]; if(!D) continue;
    for(const [key, lx, ly, lz] of D.items){
      if(!TPL[key]) continue;
      const p = r914xf(R, lx*k, lz*k), it = spawnItem(key, p[0], ly*k, p[1]); if(key === 'scp1025') it.docSrc = 'GFX/items/1025/1025_' + Math.floor(Math.random()*6) + '.jpg';
    }
  }
}

/* SCP object effects — ports of Main.bb: SCP-1025 diseases (UpdateInjuries area, ~4535), SCP-714 (MovePlayer), SCP-1123 (use), SCP-1499 (wear) */
function scpInit(){ S.I427 = 0; S.T427 = 0; S.S1025 = [0,0,0,0,0,0]; S.Wearing1499 = 0; S._cough = 0; if(typeof init012 === 'function') init012(); if(typeof init205 === 'function') init205(); if(typeof init372 === 'function') init372(); if(typeof init1499 === 'function') init1499(); if(typeof init939 === 'function') init939(); if(typeof initIntro === 'function') initIntro(); }
function scpCough(){
  if(S._cough > 0) return;
  Eng.audio.play('SFX/Character/D9341/Cough' + (1 + Math.floor(Math.random()*3)) + '.ogg', { vol:0.8 }); S._cough = 90;
}
function updateScpFx(){
  updateNV();
  if(!S.S1025 || S.KillTimer < 0) return;
  S._cough = Math.max(0, S._cough - F);
  for(let i = 0; i < 6; i++){
    if(S.S1025[i] <= 0) continue;
    switch(i){
      case 0: if(F > 0 && rnd(0,1000) < 1) scpCough(); S.Stamina -= F*0.3; break;                    // common cold
      case 1: if(rnd(0,9000) < 1 && !S.Msg){ setMsg('Your skin is feeling itchy.', TICKS*4); } break;   // chicken pox
      case 2: if(F > 0 && rnd(0,800) < 1) scpCough(); S.Stamina -= F*0.1; break;                      // cancer of the lungs
      case 3: {                                                                                        // appendicitis
        const prev = S.S1025[i]; if(!S.I427 && !(S.T427 >= 70*360)) S.S1025[i] += F*0.0005;
        if(S.S1025[i] > 20){ if(prev <= 20) setMsg('The pain in your stomach is becoming unbearable.', TICKS*5); S.Stamina -= F*0.3; }
        else if(S.S1025[i] > 10 && prev <= 10) setMsg('Your stomach is aching.', TICKS*5);
        break; }
      case 4:                                                                                          // asthma
        if(S.Stamina < 35){ if(rnd(0, 140 + S.Stamina*8) < 1) scpCough(); S.CurrSpeed = curve(0, S.CurrSpeed, 10 + S.Stamina*15); }
        break;
      case 5: {                                                                                        // cardiac arrest
        if(!S.I427 && !(S.T427 >= 70*360)) S.S1025[i] += F*0.35;
        if(S.S1025[i] > 110){
          S.HeartBeatRate = 0; S.BlurTimer = Math.max(S.BlurTimer, 500);
          if(S.S1025[i] > 140){ S.DeathMSG = '"He died of a cardiac arrest after reading SCP-1025, that\'s for sure. Is there such a thing as psychosomatic cardiac arrest, or does SCP-1025 have some anomalous properties we are not yet aware of?"'; kill(); }
        } else { S.HeartBeatRate = Math.max(S.HeartBeatRate, 70 + S.S1025[i]); S.HeartBeatVolume = 1.0; }
        break; }
    }
  }
  S.Stamina = Math.max(S.Stamina, 0);
}
function in1123Room(){ const r = MAP && MAP.at[Math.round((S.x)/SPACING + MAP.start.x) + ',' + Math.round((S.z)/SPACING + MAP.start.y)]; return !!(r && r.sp === 'room1123'); }
function use1123(){
  if(S.Wearing714) return;
  flashT = in1123Room() ? 0.5 : 1; Eng.audio.play('SFX/SCP/1123/Touch.ogg', { vol:1 });
  if(!in1123Room()){
    S.DeathMSG = 'Subject D-9341 was shot dead after attempting to attack a member of Nine-Tailed Fox. Surveillance tapes show that the subject had been wandering around the site approximately 9 minutes prior, shouting the phrase "get rid of the four pests" in chinese. SCP-1123 was found in [REDACTED] nearby, suggesting the subject had come into physical contact with it. How exactly SCP-1123 was removed from its containment chamber is still unknown.';
    kill();
  }
}


/* ============================================================
   Night vision goggles — Main.bb 4517 (overlay: NightVisionOverlay.jpg multiplied with green, ambient raised), 11292-11420 (battery drain,
   battery meter, low-battery warning, dead battery = black screen), RenderWorld2 (ambient/fog).
   ============================================================ */
const NVX = { built:false, dead:false };
function nvBuild(){
  if(NVX.built) return; NVX.built = true;
  const base = $('nvov'), par = base.parentNode, mk = (id, css) => { const d = document.createElement('div'); d.id = id; d.style.cssText = css; par.insertBefore(d, base.nextSibling); return d; };
  mk('nvov2', "display:none;position:absolute;inset:0;pointer-events:none;z-index:3;background:url(GFX/NightVisionOverlay.jpg) 0 0/100% 100%;mix-blend-mode:multiply");
  mk('nvblack', "display:none;position:absolute;inset:0;pointer-events:none;z-index:4;background:#000");
  const hud = mk('nvhud', "display:none;position:absolute;inset:0;pointer-events:none;z-index:5");
  let h = '';
  for(let k = 0; k <= 10; k++) h += '<div class="nvb" style="position:absolute;left:2.9%;width:3.4%;height:1.05%;top:' + (50 - k*2.07) + '%;background:#003700"></div>';
  h += '<div style="position:absolute;left:2.5%;top:54%;width:5%;height:8.9%;background:url(GFX/battery.png) 0 0/200% 100% no-repeat;image-rendering:pixelated"></div>';
  h += '<div id="nvwarn" style="position:absolute;left:0;right:0;top:2.8%;text-align:center;color:#f00;font:bold 2.6vh \'CB Courier Bold\',\'Courier New\',monospace;display:none">WARNING: LOW BATTERY</div>';
  hud.innerHTML = h;
}
function nvItem(){ for(const it of Inventory){ if(it && it.t && it.t.tn === 'nvgoggles') return it; } return null; }
function updateNV(){
  nvBuild();
  const ov = $('nvov'), ov2 = $('nvov2'), blk = $('nvblack'), hud = $('nvhud'), warn = $('nvwarn');
  if(!S.NV || S.KillTimer < 0){ ov.style.display = ov2.style.display = blk.style.display = hud.style.display = 'none'; NVX.dead = false; return; }
  const it = nvItem(); let power = 1000;
  if(it){ if(it.state === undefined || it.state === null || it.state > 1000 || (it.state === 0 && !it.nvInit)){ it.state = it.state === 0 ? 0 : 1000; } it.nvInit = true; it.state = Math.max(0, it.state - F*0.02); power = Math.floor(it.state); }
  const dead = power <= 0;
  if(dead && !NVX.dead){ setMsg('The batteries in these night vision goggles died.', 350); }
  NVX.dead = dead;
  ov.style.display = ov2.style.display = 'block'; ov.style.background = '#00ff00'; ov.style.mixBlendMode = 'multiply';
  blk.style.display = dead ? 'block' : 'none';
  hud.style.display = dead ? 'none' : 'block';
  const lit = Math.floor((power + 50)*0.01), bs = hud.getElementsByClassName('nvb');
  for(let k = 0; k < bs.length; k++) bs[k].style.background = k <= lit ? '#00ff00' : '#003700';
  warn.style.display = (!dead && power <= 100 && (Date.now() % 800) < 400) ? 'block' : 'none';
}

/* ============================================================
   SCP-1162 — port of UpdateEvents.bb Case "room1162" (hole pivot at room-local (1012,128,-640), items drop at (976,128,-640))
   ============================================================ */
let handWants1162 = false;
Object.assign(TPL, {
  lostkey:{name:'Lost Key',tn:'key',icon:'inv1162_1',w:.05,snd:'hard'},
  coin:{name:'Coin',tn:'coin',icon:'invcoin',w:.05,snd:'hard'},
  ticket:{name:'Movie Ticket',tn:'ticket',icon:'invticket',doc:'docticket',w:.05,snd:'paper'},
  oldbadge:{name:'Old Badge',tn:'badge',icon:'involdbadge',doc:'docoldbadge',w:.05,snd:'hard'},
});
Object.assign(MODEL, {
  lostkey:['GFX/items/key.b3d',0.001,'GFX/items/key2.png'], coin:['GFX/items/key.b3d',0.0005,'GFX/items/coin.png'],
  ticket:['GFX/items/key.b3d',0.002,'GFX/items/tickettexture.png'], oldbadge:['GFX/items/badge.x',0.0001,'GFX/items/badge2_tex.png'],
});
Object.assign(ASSETS, { inv1162_1:'GFX/items/INV1162_1.jpg', invcoin:'GFX/items/INVcoin.jpg', invticket:'GFX/items/INVticket.jpg', involdbadge:'GFX/items/INVoldbadge.jpg', docticket:'GFX/items/ticket.png', docoldbadge:'GFX/items/badge2.png' });
const G1162 = { good(key){ const t = TPL[key]; if(!t) return false; const n = t.tn;
  return ['key1','key2','key3','misc','vest','finevest','gasmask','radio','clipboard','eyedrops','nvgoggles'].includes(n); } };
function drop1162(key, p){ const it = spawnItem(key, p[0], p[1], p[2]); return it; }
function update1162(){
  handWants1162 = false;
  const R = MAP && MAP.rooms.find(r => r.sp === 'room1162'); if(!R) return;
  const k = 8/2048;
  if(Math.abs(R.wx - S.x) > 12 || Math.abs(R.wz - S.z) > 12 || S.KillTimer < 0) return;
  const h = r914xf(R, 1012*k, -640*k), hole = [h[0], 128*k, h[1]], pq = r914xf(R, 976*k, -640*k), pp = [pq[0], 128*k, pq[1]];
  let pick = true;
  for(const it of items) if(!it.picked && Math.hypot(it.x-hole[0], it.y-hole[1], it.z-hole[2]) < 0.75) pick = false;
  if(S.InvOpen) return;
  const near = Math.hypot(S.x-hole[0], (S.camY-0.4)-hole[1], S.z-hole[2]) < 0.75;
  if(!(near && pick)) return;
  handWants1162 = true;
  if(!mouseHit1) return;
  let st2 = rand(0, MAX_ITEMS-1), st3 = 0, ev = 0;
  if(Inventory[st2]) st3 = 1;
  else {
    for(let i = 0; i < MAX_ITEMS; i++){
      const empty = !Inventory[(i + st2) % MAX_ITEMS];
      if(!empty) st2 = (i + st2) % MAX_ITEMS;
      if(rand(1,8) === 1){
        st3 = empty ? 3.1 : 3.0; ev = [1,3,4,5][rand(0,3)];            // Disciplinary Hearing (2) has no document image in the data files
        const nm = { 1:'Lost Key', 3:'Coin', 4:'Movie Ticket', 5:'Old Badge' }[ev];
        if(items.some(x => x.name === nm)){ st3 = 1; ev = 0; }
        else if(!empty) break;
      } else { if(empty) st3 = 2; else { st3 = 1; break; } }
    }
  }
  const inv = Inventory[st2];
  const bodyHorror = () => { Eng.audio.play('SFX/SCP/1162/BodyHorrorExchange' + rand(1,4) + '.ogg', { vol:1 }); flashT = 1; };
  const blood = () => { const g = Eng.groundAt(S.x, S.y - 0.05, S.z, 0.5); if(g) addDecal(3, S.x, g.y + 0.005, S.z, 0.75, 1.0); };
  const keys = Object.keys(TPL).filter(G1162.good);
  if(st3 === 1 && inv){
    const tn = inv.t.tn; let made = null;
    for(const key of keys){
      const n = TPL[key].tn; let ok = false;
      switch(tn){                                                                  // Blitz: And binds tighter than Or
        case 'key': ok = n === 'key1' || (n === 'key2' && rand(1,2) === 1); break;
        case 'paper': ok = false; break;
        case 'gasmask': case 'hazmatsuit': ok = n === 'gasmask'; break;
        case 'key1': case 'key2': case 'key3': ok = n === 'key1' || n === 'key2' || n === 'key3' || (n === 'misc' && rand(1,6) === 1); break;
        case 'vest': case 'finevest': ok = n === 'vest' || n === 'finevest'; break;
        default: ok = n === 'misc' && rand(1,6) === 1;
      }
      if(ok){ made = key; break; }
    }
    if(made){ removeItem(inv); drop1162(made, pp); Eng.audio.play('SFX/SCP/1162/Exchange' + rand(0,4) + '.ogg', { vol:1 }); }
  } else if(st3 === 2){
    S.Injuries += 5.0; blood();
    const key = keys.find(() => rand(1,6) === 1);
    if(key){
      drop1162(key, pp); bodyHorror();
      if(S.Injuries > 15){ S.DeathMSG = 'A dead Class D subject was discovered within the containment chamber of SCP-1162. An autopsy revealed that his right lung was missing, which suggests interaction with SCP-1162.'; kill(); }
      else setMsg('You feel a sudden overwhelming pain in your chest.', TICKS*5);
    }
  } else if(st3 >= 3){
    if(st3 < 3.1){ Eng.audio.play('SFX/SCP/1162/Exchange' + rand(0,4) + '.ogg', { vol:1 }); if(inv) removeItem(inv); }
    else {
      S.Injuries += 5.0; blood();
      if(S.Injuries > 15){ S.DeathMSG = 'A dead Class D subject was discovered within the containment chamber of SCP-1162. An autopsy revealed that his right lung was missing, which suggests interaction with SCP-1162.'; bodyHorror(); kill(); }
      else { bodyHorror(); setMsg('You notice something moving in your pockets and a sudden pain in your chest.', TICKS*5); }
    }
    drop1162({1:'lostkey',3:'coin',4:'ticket',5:'oldbadge'}[ev], pp);
  }
  mouseHit1 = false;
}

/* ============================================================
   SCP-012 — port of UpdateEvents.bb Case "room012" + FillRoom (room012_2.b3d scroll, room012_3.b3d paper, underground door at y=-768)
   ============================================================ */
const E012 = { state:0, st2:0, st3:0, mdl2:null, mdl3:null, texs:[], cur:0, R:null, door:null, music:null, loopH:null };
async function load012(){
  E012.mdl2 = await Eng.loadModel('GFX/map/room012_2.b3d', ['GFX/map']);
  E012.mdl3 = await Eng.loadModel('GFX/map/room012_3.b3d', ['GFX/map']);
  { const mt = await Eng.getTexture('metal.jpg', ['GFX/map']); E012.mdl2 = { ...E012.mdl2, parts: E012.mdl2.parts.map(p => ({ ...p, tex: mt })) }; }   // b3d brush's first layer is the lightmap (renders black); the multi-texture brush is not parsed
  try{ E012.leverBase = await Eng.loadModel('GFX/map/leverbase.x', ['GFX/map']); E012.leverHandle = await Eng.loadModel('GFX/map/leverhandle.x', ['GFX/map']); }catch(e){ console.warn('lever', e); }
  E012.texs = [];
  for(let i = 0; i < 4; i++) E012.texs.push(await Eng.getTexture('scp-012_' + i + '.jpg', ['GFX/map']));
  E012.variants = E012.texs.map(t => ({ parts: E012.mdl3.parts.map(p => ({ ...p, tex: t })), bbox: E012.mdl3.bbox }));
}
function init012(){
  Object.assign(E012, { state:0, st2:0, st3:0, cur:0, R: MAP && MAP.rooms.find(r => r.sp === 'room012') || null, door:null });
  if(E012.loopH){ E012.loopH.stop(); E012.loopH = null; } if(E012.loop2){ E012.loop2.stop(); E012.loop2 = null; }
  const R = E012.R; if(!R) return;
  const k = 8/2048, p = r914xf(R, -784*k, 640*k); addDecal(3, p[0], -768*k + 0.01, p[1], 1.0, 1.0);
}
function pos012(){ const R = E012.R, k = 8/2048, y = (-130 - 448*sinD(E012.state)) * k; const p = r914xf(R, -360*k, 456*k); return [p[0], y, p[1]]; }
function loop2(h, path, x, y, z, range, vol){
  const d = Math.hypot(x-S.x, y-S.camY, z-S.z), g = d >= range ? 0 : (1 - d/range) * vol;
  if(!h || !h.playing){ h = Eng.audio.play(path, { loop:true, vol:0 }); if(!h) return null; }
  h.gain.gain.value = g; return h;
}
function update012(){
  const R = E012.R; if(!R || !E012.mdl2 || S.KillTimer < 0) return;
  if(Math.abs(R.wx - S.x) > 4.2 || Math.abs(R.wz - S.z) > 4.2){
    if(E012.loopH && E012.state > 0){ E012.loopH.gain.gain.value = 0; } if(E012.loop2) E012.loop2.gain.gain.value = 0; return; }
  const k = 8/2048, d = E012.door || (E012.door = DOORS.find(q => q.tag === 'room012:1')); if(!d) return;
  const obj = pos012(), sp = r914xf(R, -43.5*k, -362*k);
  if(E012.state === 0){
    if(Math.hypot(S.x-d.x, S.y-d.y, S.z-d.z) < 2.5){
      Eng.audio.play('SFX/Horror/Horror7.ogg', { vol:1 }); play2('SFX/Interact/LeverFlip.ogg', d.x, d.y + 0.7, d.z);
      E012.state = 1; d.locked = false; if(!d.open) useDoor(d, false); d.locked = true;
    }
    return;
  }
  E012.loopH = loop2(E012.loopH, 'SFX/Music/012Golgotha.ogg', sp[0], -574*k, sp[1], 5.0, 1.0);
  if(E012.state < 90) E012.state = curve(90, E012.state, 500);
  if(S.Wearing714) { if(E012.loop2) E012.loop2.gain.gain.value = 0; return; }
  const vis = Eng.segClear(S.x, S.camY, S.z, obj[0], obj[1], obj[2]);
  const yTo = Math.atan2(-(obj[0]-S.x), obj[2]-S.z)/RAD, dist = Math.hypot(S.x-obj[0], S.z-obj[2]);
  if(vis){
    E012.loop2 = loop2(E012.loop2, 'SFX/Music/012.ogg', sp[0], -574*k, sp[1], 10, E012.st3/(86*70));
    S.yaw = curveAngle(yTo, S.yaw, 80 - E012.st3/200);
    S.pitch = curveAngle(25, S.pitch, 80 - E012.st3/200);
    S.HeartBeatRate = 150; S.HeartBeatVolume = Math.max(S.HeartBeatVolume, Math.max(3.0-dist, 0)/3.0);
    S.BlurVolume = Math.max((2.0-dist)*(E012.st3/800.0)*sinD(performance.now()/20.0 + 1.0), S.BlurVolume);
    S.CurrCameraZoom = Math.max(S.CurrCameraZoom, (sinD(performance.now()/20.0) + 1.0)*8.0*Math.max(3.0-dist, 0));
    if(dist < 0.6){
      const was = E012.st3; E012.st3 = Math.min(E012.st3 + F, 86*70);
      const x = (t) => E012.st3 > t && was <= t;
      if(x(70)) Eng.audio.play('SFX/SCP/012/Speech1.ogg');
      else if(x(13*70)){ setMsg('You start pushing your nails into your wrist, drawing blood.', 7*70); S.Injuries += 0.5; Eng.audio.play('SFX/SCP/012/Speech2.ogg'); }
      else if(x(31*70)){ E012.cur = 1; setMsg('You tear open your left wrist and start writing on the composition with your blood.', 7*70); S.Injuries = Math.max(S.Injuries, 1.5); Eng.audio.play('SFX/SCP/012/Speech' + rand(3,4) + '.ogg'); }
      else if(x(49*70)){ setMsg('You push your fingers deeper into the wound.', 8*70); S.Injuries += 0.3; Eng.audio.play('SFX/SCP/012/Speech5.ogg'); }
      else if(x(63*70)){ E012.cur = 2; S.Injuries += 0.5; Eng.audio.play('SFX/SCP/012/Speech6.ogg'); }
      else if(x(74*70)){
        E012.cur = 3; setMsg('You rip the wound wide open. Grabbing scoops of blood pouring out.', 7*70); S.Injuries += 0.8; Eng.audio.play('SFX/SCP/012/Speech7.ogg'); S.Crouch = 1;
        addDecal(3, S.x, -768*k + 0.01, S.z, 0.45, 1.0);
      }
      else if(x(85*70)){ S.DeathMSG = 'Subject D-9341 found in a pool of blood next to SCP-012. Subject seems to have ripped open his wrists and written three extra lines to the composition before dying of blood loss.'; kill(); }
      S.yaw = curveAngle(S.yaw + sinD(E012.st3*(E012.st3/2000))*(E012.st3/300), S.yaw, 80);
    } else {
      const ang = ((yTo - S.yaw) % 360 + 360) % 360;
      if(ang < 40) S.ForceMove = (40.0 - ang)*0.02; else if(ang > 310) S.ForceMove = (40.0 - Math.abs(360 - ang))*0.02;
    }
  } else {
    if(E012.loop2) E012.loop2.gain.gain.value = 0;
    if(Math.hypot(S.x-d.x, S.z-d.z) < 4.5 && S.camY < -1.4){
      const yd = Math.atan2(-(d.x-S.x), d.z-S.z)/RAD;
      S.pitch = curveAngle(0, S.pitch, 100); S.yaw = curveAngle(yd, S.yaw, 150);
      const ang = ((yd - S.yaw) % 360 + 360) % 360;
      if(ang < 40) S.ForceMove = (40.0 - ang)*0.008; else if(ang > 310) S.ForceMove = (40.0 - Math.abs(360 - ang))*0.008;
    }
  }
}
function push012(list){
  const R = E012.R; if(!R || !E012.mdl2 || Math.abs(R.wx - S.x) > 26 || Math.abs(R.wz - S.z) > 26) return;
  const k = 8/2048, p = pos012();
  if(E012.leverBase){ const q = r914xf(R, 240*k, -364*k), s = 0.04, lp = [q[0], -512*k, q[1]];
    list.push({ mdl:E012.leverBase, M:Eng.mat.trs(lp, R.angle, 0, 0, [s,s,s]), amb:0.5, dir:0.5 });
    list.push({ mdl:E012.leverHandle, M:Eng.mat.trs(lp, R.angle + 180, 10, 0, [s,s,s]), amb:0.5, dir:0.5 }); }
  list.push({ mdl:E012.mdl2, M:Eng.mat.trs(p, R.angle, 0, 0, [k,k,k]), amb:0.5, dir:0.5 });
  list.push({ mdl:E012.variants[E012.cur], M:Eng.mat.trs(p, R.angle, 0, 0, [k,k,k]), amb:0.5, dir:0.5 });
}

/* ============================================================
   Skeletal-animated .b3d loader (Blitz3D LoadAnimMesh) with CPU skinning — used for the SCP-205 demons/woman.
   Output: { frames, setFrame(f), parts:[{vao,count,tex,color}] } where parts are re-uploaded when the frame changes.
   ============================================================ */
function b3dParseAnim(buf){
  const dv = new DataView(buf), u8 = new Uint8Array(buf); let p = 0;
  const i4 = () => { const v = dv.getInt32(p, true); p += 4; return v; }, f4 = () => { const v = dv.getFloat32(p, true); p += 4; return v; };
  const cstr = () => { let s = ''; while(u8[p]) s += String.fromCharCode(u8[p++]); p++; return s; };
  const hdr = () => { const tag = String.fromCharCode(u8[p], u8[p+1], u8[p+2], u8[p+3]); p += 4; const len = i4(); return { tag, end: p + len }; };
  const top = hdr(); p += 4; const texs = [], brushes = [], nodes = [];
  let animFrames = 0, animFps = 60;
  function node(end, parent){
    const n = { name: cstr(), parent, pos: [f4(),f4(),f4()], sc: [f4(),f4(),f4()], q: [f4(),f4(),f4(),f4()], keys: null, mesh: null, bone: null };
    n.id = nodes.length; nodes.push(n);
    while(p < end){
      const c = hdr();
      if(c.tag === 'NODE') node(c.end, n.id);
      else if(c.tag === 'MESH'){
        n.mesh = { brush: i4(), verts: [], tris: [] };
        while(p < c.end){
          const d = hdr();
          if(d.tag === 'VRTS'){
            const fl = i4(), tcs = i4(), tcsz = i4();
            while(p < d.end){
              const v = { p: [f4(),f4(),f4()], n: [0,1,0], u: 0, v: 0 };
              if(fl & 1) v.n = [f4(),f4(),f4()]; if(fl & 2) p += 16;
              for(let s = 0; s < tcs; s++) for(let k = 0; k < tcsz; k++){ const f = f4(); if(s === 0){ if(k === 0) v.u = f; else if(k === 1) v.v = f; } }
              n.mesh.verts.push(v);
            }
          } else if(d.tag === 'TRIS'){
            const t = { brush: i4(), idx: [] }; while(p < d.end) t.idx.push(i4(), i4(), i4()); n.mesh.tris.push(t);
          }
          p = d.end;
        }
      }
      else if(c.tag === 'BONE'){ n.bone = []; while(p < c.end){ n.bone.push([i4(), f4()]); } }
      else if(c.tag === 'KEYS'){
        const fl = i4(); n.keys = n.keys || { pos: [], sc: [], rot: [] };
        while(p < c.end){ const fr = i4(); if(fl & 1) n.keys.pos.push([fr, f4(), f4(), f4()]); if(fl & 2) n.keys.sc.push([fr, f4(), f4(), f4()]); if(fl & 4) n.keys.rot.push([fr, f4(), f4(), f4(), f4()]); }
      }
      else if(c.tag === 'ANIM'){ i4(); const fr = i4(), fps = f4(); animFrames = Math.max(animFrames, fr); animFps = fps; }
      p = c.end;
    }
  }
  while(p < top.end){
    const c = hdr();
    if(c.tag === 'TEXS'){ while(p < c.end){ texs.push(cstr()); p += 28; } }
    else if(c.tag === 'BRUS'){ const nt = i4(); while(p < c.end){ cstr(); const col = [f4(),f4(),f4(),f4()]; f4(); i4(); i4(); const ids = []; for(let i = 0; i < nt; i++) ids.push(i4()); brushes.push({ tex: ids[0] ?? -1, color: col }); } }
    else if(c.tag === 'NODE') node(c.end, -1);
    else if(c.tag === 'ANIM'){ }
    p = c.end;
  }
  return { texs, brushes, nodes, animFrames, animFps };
}
// 4x4 column-major helpers
function m4mul(a, b){ const o = new Float32Array(16); for(let c = 0; c < 4; c++) for(let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; }
function m4inv(m){
  const r = new Float32Array(16), a = m; const inv = [];
  inv[0]=a[5]*a[10]*a[15]-a[5]*a[11]*a[14]-a[9]*a[6]*a[15]+a[9]*a[7]*a[14]+a[13]*a[6]*a[11]-a[13]*a[7]*a[10];
  inv[4]=-a[4]*a[10]*a[15]+a[4]*a[11]*a[14]+a[8]*a[6]*a[15]-a[8]*a[7]*a[14]-a[12]*a[6]*a[11]+a[12]*a[7]*a[10];
  inv[8]=a[4]*a[9]*a[15]-a[4]*a[11]*a[13]-a[8]*a[5]*a[15]+a[8]*a[7]*a[13]+a[12]*a[5]*a[11]-a[12]*a[7]*a[9];
  inv[12]=-a[4]*a[9]*a[14]+a[4]*a[10]*a[13]+a[8]*a[5]*a[14]-a[8]*a[6]*a[13]-a[12]*a[5]*a[10]+a[12]*a[6]*a[9];
  inv[1]=-a[1]*a[10]*a[15]+a[1]*a[11]*a[14]+a[9]*a[2]*a[15]-a[9]*a[3]*a[14]-a[13]*a[2]*a[11]+a[13]*a[3]*a[10];
  inv[5]=a[0]*a[10]*a[15]-a[0]*a[11]*a[14]-a[8]*a[2]*a[15]+a[8]*a[3]*a[14]+a[12]*a[2]*a[11]-a[12]*a[3]*a[10];
  inv[9]=-a[0]*a[9]*a[15]+a[0]*a[11]*a[13]+a[8]*a[1]*a[15]-a[8]*a[3]*a[13]-a[12]*a[1]*a[11]+a[12]*a[3]*a[9];
  inv[13]=a[0]*a[9]*a[14]-a[0]*a[10]*a[13]-a[8]*a[1]*a[14]+a[8]*a[2]*a[13]+a[12]*a[1]*a[10]-a[12]*a[2]*a[9];
  inv[2]=a[1]*a[6]*a[15]-a[1]*a[7]*a[14]-a[5]*a[2]*a[15]+a[5]*a[3]*a[14]+a[13]*a[2]*a[7]-a[13]*a[3]*a[6];
  inv[6]=-a[0]*a[6]*a[15]+a[0]*a[7]*a[14]+a[4]*a[2]*a[15]-a[4]*a[3]*a[14]-a[12]*a[2]*a[7]+a[12]*a[3]*a[6];
  inv[10]=a[0]*a[5]*a[15]-a[0]*a[7]*a[13]-a[4]*a[1]*a[15]+a[4]*a[3]*a[13]+a[12]*a[1]*a[7]-a[12]*a[3]*a[5];
  inv[14]=-a[0]*a[5]*a[14]+a[0]*a[6]*a[13]+a[4]*a[1]*a[14]-a[4]*a[2]*a[13]-a[12]*a[1]*a[6]+a[12]*a[2]*a[5];
  inv[3]=-a[1]*a[6]*a[11]+a[1]*a[7]*a[10]+a[5]*a[2]*a[11]-a[5]*a[3]*a[10]-a[9]*a[2]*a[7]+a[9]*a[3]*a[6];
  inv[7]=a[0]*a[6]*a[11]-a[0]*a[7]*a[10]-a[4]*a[2]*a[11]+a[4]*a[3]*a[10]+a[8]*a[2]*a[7]-a[8]*a[3]*a[6];
  inv[11]=-a[0]*a[5]*a[11]+a[0]*a[7]*a[9]+a[4]*a[1]*a[11]-a[4]*a[3]*a[9]-a[8]*a[1]*a[7]+a[8]*a[3]*a[5];
  inv[15]=a[0]*a[5]*a[10]-a[0]*a[6]*a[9]-a[4]*a[1]*a[10]+a[4]*a[2]*a[9]+a[8]*a[1]*a[6]-a[8]*a[2]*a[5];
  let det = a[0]*inv[0]+a[1]*inv[4]+a[2]*inv[8]+a[3]*inv[12]; det = det ? 1/det : 0; for(let i = 0; i < 16; i++) r[i] = inv[i]*det; return r;
}
function b3dLocal(pos, sc, q){
  const w = q[0], x = -q[1], y = -q[2], z = -q[3], xx=x*x, yy=y*y, zz=z*z, xy=x*y, xz=x*z, yz=y*z, wx=w*x, wy=w*y, wz=w*z;
  const R = [1-2*(yy+zz), 2*(xy+wz), 2*(xz-wy),   2*(xy-wz), 1-2*(xx+zz), 2*(yz+wx),   2*(xz+wy), 2*(yz-wx), 1-2*(xx+yy)];
  const m = new Float32Array(16); for(let c = 0; c < 3; c++){ m[c*4] = R[c*3]*sc[c]; m[c*4+1] = R[c*3+1]*sc[c]; m[c*4+2] = R[c*3+2]*sc[c]; } m[12] = pos[0]; m[13] = pos[1]; m[14] = pos[2]; m[15] = 1; return m;
}
function keyAt(arr, f, dflt, n, slerp){
  if(!arr || !arr.length) return dflt;
  if(f <= arr[0][0]) return arr[0].slice(1); const last = arr[arr.length-1]; if(f >= last[0]) return last.slice(1);
  let lo = 0, hi = arr.length - 1; while(hi - lo > 1){ const mid = (lo + hi) >> 1; if(arr[mid][0] <= f) lo = mid; else hi = mid; }
  const a = arr[lo], b = arr[hi], t = (f - a[0]) / (b[0] - a[0]);
  if(slerp){ let d = a[1]*b[1] + a[2]*b[2] + a[3]*b[3] + a[4]*b[4]; const s = d < 0 ? -1 : 1; d *= s; let ka = 1 - t, kb = t*s;
    if(d < 0.9995){ const th = Math.acos(d), sn = Math.sin(th); ka = Math.sin((1-t)*th)/sn; kb = Math.sin(t*th)/sn*s; }
    const o = [ka*a[1]+kb*b[1], ka*a[2]+kb*b[2], ka*a[3]+kb*b[3], ka*a[4]+kb*b[4]]; const l = Math.hypot(...o) || 1; return o.map(v => v/l); }
  const o = []; for(let i = 1; i <= n; i++) o.push(a[i] + (b[i]-a[i])*t); return o;
}
async function loadAnimB3D(path, dirs, texOv){
  const res = await fetch(path); if(!res.ok) throw new Error('fetch ' + path); const B = b3dParseAnim(await res.arrayBuffer());
  const gl = Eng.gl(), N = B.nodes;
  const restLocal = N.map(n => b3dLocal(n.pos, n.sc, n.q)), restWorld = [];
  N.forEach((n, i) => { restWorld[i] = n.parent < 0 ? restLocal[i] : m4mul(restWorld[n.parent], restLocal[i]); });
  const invRest = restWorld.map(m4inv);
  const base = path.split('/').slice(0, -1).join('/');
  // vertex -> weights: bones are descendants of their mesh node
  const meshOf = (i) => { while(i >= 0 && !N[i].mesh) i = N[i].parent; return i; };
  const W = new Map();   // mesh node id -> array per vertex of [[bone, w],...]
  N.forEach((n, i) => { if(!n.bone) return; const mi = meshOf(i); if(mi < 0) return; if(!W.has(mi)) W.set(mi, []); const arr = W.get(mi); for(const [vi, w] of n.bone){ (arr[vi] = arr[vi] || []).push([i, w]); } });
  // groups per brush texture
  const groups = new Map();
  N.forEach((n, mi) => { if(!n.mesh) return; for(const t of n.mesh.tris){
    const bid = t.brush < 0 ? n.mesh.brush : t.brush, br = B.brushes[bid] || { tex: -1, color: [1,1,1,1] }, tname = (() => { const base = br.tex >= 0 ? B.texs[br.tex] : null; if(texOv && typeof texOv === 'object'){ const k = String(base || '').split(/[\\/]/).pop().toLowerCase(); return texOv[k] || base; } return texOv || base; })();
    const key = (tname || '') + '|' + br.color.join(','); let g = groups.get(key); if(!g){ g = { tex: tname, color: br.color, refs: [] }; groups.set(key, g); }
    for(const vi of t.idx) g.refs.push([mi, vi]);
  } });
  const parts = [];
  for(const g of groups.values()){
    const tex = await Eng.getTexture(g.tex, [base, ...dirs]);
    const data = new Float32Array(g.refs.length * 8), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    for(const [loc, size, off] of [[0,3,0],[1,3,3],[2,2,6]]){ gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, off*4); }
    gl.bindVertexArray(null); parts.push({ vao, buf, count: g.refs.length, tex, color: g.color, data, refs: g.refs });
  }
  const mdl = { parts, frames: B.animFrames, fps: B.animFps, frame: -1, bbox: [-1,-1,-1,1,1,1] };
  mdl.setFrame = function(f){
    f = Math.max(0, Math.min(B.animFrames, f)); if(Math.abs(f - mdl.frame) < 0.01) return; mdl.frame = f;
    const world = [], skin = [];
    N.forEach((n, i) => {
      const k = n.keys, pos = keyAt(k && k.pos, f, n.pos, 3), sc = keyAt(k && k.sc, f, n.sc, 3), q = keyAt(k && k.rot, f, n.q, 4, true);
      const L = k ? b3dLocal(pos, sc, q) : restLocal[i]; world[i] = n.parent < 0 ? L : m4mul(world[n.parent], L);
      if(n.bone) skin[i] = m4mul(world[i], invRest[i]);
    });
    for(const part of parts){
      const d = part.data; let o = 0;
      for(const [mi, vi] of part.refs){
        const V = N[mi].mesh.verts[vi], MR = restWorld[mi], ws = W.get(mi) && W.get(mi)[vi];
        const bx = MR[0]*V.p[0]+MR[4]*V.p[1]+MR[8]*V.p[2]+MR[12], by = MR[1]*V.p[0]+MR[5]*V.p[1]+MR[9]*V.p[2]+MR[13], bz = MR[2]*V.p[0]+MR[6]*V.p[1]+MR[10]*V.p[2]+MR[14];
        const nx0 = MR[0]*V.n[0]+MR[4]*V.n[1]+MR[8]*V.n[2], ny0 = MR[1]*V.n[0]+MR[5]*V.n[1]+MR[9]*V.n[2], nz0 = MR[2]*V.n[0]+MR[6]*V.n[1]+MR[10]*V.n[2];
        let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0, tw = 0;
        if(ws) for(const [bi, w] of ws){ const S = skin[bi]; if(!S) continue; tw += w;
          x += w*(S[0]*bx+S[4]*by+S[8]*bz+S[12]); y += w*(S[1]*bx+S[5]*by+S[9]*bz+S[13]); z += w*(S[2]*bx+S[6]*by+S[10]*bz+S[14]);
          nx += w*(S[0]*nx0+S[4]*ny0+S[8]*nz0); ny += w*(S[1]*nx0+S[5]*ny0+S[9]*nz0); nz += w*(S[2]*nx0+S[6]*ny0+S[10]*nz0); }
        if(tw < 0.999){ const r = 1 - tw; x += r*bx; y += r*by; z += r*bz; nx += r*nx0; ny += r*ny0; nz += r*nz0; }
        else if(tw > 1.001){ x /= tw; y /= tw; z /= tw; }                 // over-weighted vertices would be pushed away from the origin (stretched limbs)
        const l = Math.hypot(nx, ny, nz) || 1; d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = nx/l; d[o++] = ny/l; d[o++] = nz/l; d[o++] = V.u; d[o++] = V.v;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, part.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
    }
  };
  mdl.setFrame(0); return mdl;
}

/* ============================================================
   SCP-205 — port of UpdateEvents.bb Case "room205" (timeline, doors, lights-off damage phase).
   The demons/woman (205_demon1-3.b3d, 205_woman.b3d) are skeletally animated: anim_b3d.js loads and skins them.
   ============================================================ */
const E205 = { state:0, st2:0, st3:0, R:null, door0:null, door1:null, vx:0, vz:0, m:[null,null,null,null], t:[0,0,0,0], vis:[false,false,false,false] };
async function load205(){
  const names = ['205_demon1','205_demon2','205_demon3','205_woman'];
  for(let i = 0; i < 4; i++) E205.m[i] = await loadAnimB3D('GFX/npcs/' + names[i] + '.b3d', ['GFX/npcs']);
  // monitor quad (the security camera's ScrObj): double-sided, 1.75 m square, texture = the second render pass
  const gl = Eng.gl(), h = 0.875, d = new Float32Array([ -h,-h,0, 0,0,1, 1,1,   h,-h,0, 0,0,1, 0,1,   h,h,0, 0,0,1, 0,0,   -h,-h,0, 0,0,1, 1,1,   h,h,0, 0,0,1, 0,0,   -h,h,0, 0,0,1, 1,0,
    h,-h,0, 0,0,-1, 0,1,  -h,-h,0, 0,0,-1, 1,1,  -h,h,0, 0,0,-1, 1,0,   h,-h,0, 0,0,-1, 0,1,  -h,h,0, 0,0,-1, 1,0,   h,h,0, 0,0,-1, 0,0 ]);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  for(const [loc, size, off] of [[0,3,0],[1,3,3],[2,2,6]]){ gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, off*4); } gl.bindVertexArray(null);
  E205.scr = { parts:[{ vao, count:12, tex:null, color:[1,1,1,1] }], bbox:[-1,-1,-1,1,1,1] };
}
// Animate2(entity, curr, first, last, speed, loop)
function anim2(i, first, last, speed, loop = true){
  let t = E205.t[i]; if(t < first || t > last) t = first; t += speed*F;
  if(t > last) t = loop ? first + (t - last) : last; E205.t[i] = t;
}
function setVis(a,b,c,d){ E205.vis = [a,b,c,d]; }
function init205(){ Object.assign(E205, { t:[0,0,0,0], vis:[false,false,false,false], state:0, st2:0, st3:0, R: MAP && MAP.rooms.find(r => r.sp === 'room205') || null, door0:null, door1:null, vx:0, vz:0 }); }
function update205(){
  const R = E205.R; if(!R || S.KillTimer < 0) return;
  if(Math.abs(R.wx - S.x) > 6 || Math.abs(R.wz - S.z) > 6){ E205.vis = [false,false,false,false]; return; }
  const k = 8/2048, d1 = E205.door1 || (E205.door1 = DOORS.find(q => q.tag === 'room205:0')), d0 = E205.door0 || (E205.door0 = DOORS.find(q => q.tag === 'room205:1'));
  if(!d0 || !d1) return;
  const o = r914xf(R, -1536*k, 192*k);
  if(E205.state === 0){ E205.vis = [false,false,false,false]; if(d1.open) E205.state = 1; return; }
  if(E205.state < 65){
    if(Math.hypot(S.x - o[0], S.z - o[1]) < 2.0){
      Eng.audio.play('SFX/SCP/205/Enter.ogg', { vol:1 }); E205.state = Math.max(E205.state, 65); setVis(true,true,true,false);
      E205.t[0] = 492; E205.t[1] = 434; E205.t[2] = 434; d0.open = false; E205.st3 = 0; return;
    }
    if(E205.state > 7 && rand(0,300) === 1) d0.open = !d0.open;
    E205.st2 += F;
  }
  const st = E205.state, sd = (ms) => E205.st2 > ms*70;
  if(st === 1){ setVis(false,false,false,true); anim2(3, 526, 530, 0.2); if(sd(20)) E205.state++; }
  else if(st === 3){ setVis(false,false,false,true); anim2(3, 377, 525, 0.2); if(sd(30)) E205.state++; }
  else if(st === 5){ setVis(false,false,false,true); anim2(3, 228, 376, 0.2); if(sd(40)){ E205.state++; play2('SFX/SCP/205/Horror.ogg', o[0], 0.5, o[1], 10, 0.3); } }
  else if(st === 7){ setVis(false,false,true,true); anim2(2, 500, 648, 0.2); if(sd(60)){ E205.state++; play2('SFX/SCP/205/Horror.ogg', o[0], 0.5, o[1], 10, 0.5); } }
  else if(st === 9){ setVis(false,true,true,true); anim2(1, 2, 200, 0.2); anim2(2, 4, 125, 0.2); if(sd(80)){ E205.state++; Eng.audio.play('SFX/SCP/205/Horror.ogg', { vol:1 }); } }
  else if(st === 11){ setVis(true,true,true,true); anim2(0, 2, 226, 0.2); anim2(1, 2, 200, 0.2); anim2(2, 4, 125, 0.2); if(sd(85)) E205.state++; }
  else if(st === 13){ setVis(true,true,true,true); E205.t[3] = 227; anim2(0, 2, 491, 0.05); anim2(1, 197, 433, 0.05); anim2(2, 2, 433, 0.05); }
  else if(st === 66){
    anim2(0, 492, 534, 0.1, false); anim2(1, 434, 466, 0.1, false); anim2(2, 434, 494, 0.1, false);
    if(E205.t[0] > 533){ E205.state = 67; E205.st2 = 0; E205.st3 = 0; }
  }
  else if(st === 67){
    if(rand(1,150) === 1){
      S.DeathMSG = 'The SCP-205 cycle seems to have resumed its normal course after the anomalies observed during [REDACTED]. The body of subject D-9341 was discovered inside the chamber. The subject exhibits signs of blunt force trauma typical for personnel who have entered the chamber when the lights are off.';
      S.Injuries += rnd(0.4, 0.8); Eng.audio.play('SFX/Character/D9341/Damage1.ogg', { vol:.9 }); S.CameraShake = 0.5;
      E205.vx = rnd(-0.1, 0.1)*0.04; E205.vz = rnd(-0.1, 0.1)*0.04;
      if(S.Injuries > 5.0) kill();
    }
    S.x += E205.vx*F; S.z += E205.vz*F; E205.vx = curve(0, E205.vx, 10); E205.vz = curve(0, E205.vz, 10);
  } else { /* even states and 65: the lights flicker for 50 frames, then the next state begins */
    E205.st3 += F; if(E205.st3 > 50){ E205.state++; E205.st3 = 0; }
  }
}
function push205(list){
  const R = E205.R; if(!R || !E205.m[0]) return;
  if(Math.abs(R.wx - S.x) > 12 || Math.abs(R.wz - S.z) > 12){ Eng.secCam = null; return; }
  const k = 8/2048, o = r914xf(R, -1626*k, 192*k);
  for(let i = 0; i < 4; i++){
    if(!E205.vis[i] || E205.state === 0) continue; const m = E205.m[i]; m.setFrame(Math.round(E205.t[i]));
    list.push({ mdl:m, M:Eng.mat.trs([o[0], -128*k, o[1]], R.angle - 90, 90, 0, [0.05,0.05,0.05]), amb:0.55, dir:0.45 });
  }
  // security camera at (-1152, 900, 176) looking along local +x/yaw 90, zoom 1.5, rendered to the monitor at (-1716, 160, 176)
  const c = r914xf(R, -1152*k, 176*k), s = r914xf(R, -1716*k, 176*k), cam = Eng.camera;
  Eng.secList = list.slice();
  Eng.secCam = Object.assign({}, cam, { pos:[c[0], 0.9, c[1]], yaw:R.angle + 90, pitch:0, roll:0, zoom:1.5 });
  const st = E205.state; let show = true;
  if(st === 0 || st >= 67) show = st === 0; else if(st % 2 === 0 || st === 65) show = rand(1,3) !== 1;
  if(show && Eng.secTex && E205.scr){
    E205.scr.parts[0].tex = Eng.secTex;
    list.push({ mdl:E205.scr, M:Eng.mat.trs([s[0], 160*k, s[1]], R.angle + 90, 0, 0, [1,1,1]), amb:1.0, dir:0.0 });
  }
}

/* ============================================================
   SCP-372 (NPCs.bb 2988: NPCtype372 + UpdateEvents.bb "pj" spawn) and the room2closets event (UpdateEvents.bb 2613 / Main.bb 3437):
   two D-class bodies (janitor + scientist) die by neck-snap while the player watches.
   Uses the skeletal-animation loader (anim_b3d.js).
   ============================================================ */
const N372 = { mdl:null, w:1, active:false, idle:true, state:0, x:0, y:0, z:0, yaw:0, t:32, snd:0 };
const E1048 = { state:0, loaded:false, R:null, npc:[null,null], loadedAt:0 };
const _wrap = (a) => { a %= 360; return a < 0 ? a + 360 : a; };
const _meshW = (m) => { let lo = 1e9, hi = -1e9; for(const p of m.parts){ const d = p.data; for(let i = 0; i < d.length; i += 8){ lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } } return hi - lo || 1; };
async function load372(){
  N372.mdl = await loadAnimB3D('GFX/npcs/372.b3d', ['GFX/npcs']); N372.w = _meshW(N372.mdl);
  // D-class bodies: classd.b3d with the janitor / scientist textures (DTextures[5] / [3])
  const mk = async (tex) => { const m = await loadAnimB3D('GFX/npcs/classd.b3d', ['GFX/npcs'], tex); return { mdl:m, s:0.5/_meshW(m), t:210, x:0, y:0, z:0, yaw:0, speed:0, state:0, frame:null }; };
  E1048.npc = [await mk('janitor.jpg'), await mk('scientist.jpg')];
  await load1048b();
  await load1123();
}
function init372(){
  Object.assign(N372, { active:false, idle:true, state:0, t:32, snd:0 });
  E1048.state = 0; E1048.R = MAP && MAP.rooms.find(r => r.sp === 'room2closets') || null;
  E1048.pj = MAP && MAP.rooms.find(r => r.sp === 'roompj') || null; E1048.pjDone = false;
  for(const n of E1048.npc) if(n){ n.frame = null; n.t = 210; n.state = 0; n.speed = 0; }
  init1048b();
  E2S2.state = 0; E2S2.t = 0; E2S2.R = MAP && MAP.rooms.find(r => r.sp === 'room2scps2') || null;
  init1123();
}
function _rustle(x, y, z, vol){ play2('SFX/SCP/372/Rustle' + rand(0,2) + '.ogg', x, y, z, 8, vol); }
function update372(){
  if(S.KillTimer < 0) return;
  // "pj" event: stepping into the PJ room (within 2.5 m of its centre) spawns SCP-372
  const pj = E1048.pj;
  if(pj && !E1048.pjDone && N372.mdl && Math.hypot(pj.wx - S.x, pj.wz - S.z) < 2.5){
    E1048.pjDone = true; N372.active = true; N372.idle = true; Eng.audio.play('SFX/SCP/372/Rustle' + rand(0,2) + '.ogg', { vol:1 });
  }
  if(N372.active){
    const n = N372, py = S.y + 0.8;
    if(n.idle){
      if(rand(1,50) === 1 && S.BlinkTimer < -5 && S.BlinkTimer > -15){
        const a = S.yaw + rnd(-90, 90), d = rnd(1.5, 2.0);
        n.x = S.x + Math.sin(a*Math.PI/180)*d; n.z = S.z + Math.cos(a*Math.PI/180)*d; n.y = py; n.idle = false; n.state = rand(20, 60);
        if(rand(1,300) === 1) _rustle(n.x, n.y, n.z, rnd(0, 0.2));
      }
    } else {
      n.t += 0.4*F; if(n.t > 113) n.t = 32 + (n.t - 113);
      const dx = n.x - S.x, dz = n.z - S.z, dist = Math.hypot(dx, dz) || 1, fy = -Math.sin(S.yaw*Math.PI/180), fz = Math.cos(S.yaw*Math.PI/180);
      const inView = (dx*fy + dz*fz)/dist > 0.62;
      if(inView){
        if(rand(1,30) === 1 && Eng.segClear && Eng.segClear([S.x, S.camY, S.z], [n.x, n.y, n.z])) _rustle(n.x, n.y, n.z, 0.3);
        const yawTo = Math.atan2(-dx, dz)*180/Math.PI, ang = _wrap(S.yaw - yawTo);
        n.yaw = ang < 180 ? S.yaw - 80 : S.yaw + 80;
        n.x += -Math.sin(n.yaw*Math.PI/180)*0.03*F; n.z += Math.cos(n.yaw*Math.PI/180)*0.03*F;
        n.state -= F;
      }
      n.state -= F/80;
      if(n.state <= 0) n.idle = true;
    }
  }
  update1048();
  update1048b();
  update1123();
  update427();
  update2scps2();
}
function update1048(){
  const R = E1048.R, k = 8/2048; if(!R) return;
  const near = Math.abs(R.wx - S.x) < 4.5 && Math.abs(R.wz - S.z) < 4.5, N = E1048.npc;
  if(E1048.state < 0 || !N[0]) return;
  const place = (n, lx, lz) => { const o = r914xf(R, lx*k, lz*k); n.x = o[0]; n.z = o[1]; const g = Eng.groundAt(o[0], 0.6, o[1], 4); n.y = g ? g.y : -0.5; };
  if(E1048.state === 0){
    if(!near) return;
    place(N[0], -1120, 896); place(N[1], -1232, -160); N[0].yaw = 0; N[1].yaw = 0; N[0].t = N[1].t = 210; N[0].frame = N[1].frame = null;
    E1048.state = 1;                                 // Escape1.ogg starts on the first frame of the event
    play2('SFX/Room/Storeroom/Escape1.ogg', N[0].x, N[0].y + 1, N[0].z, 12, 1);
    return;
  }
  const st0 = E1048.state; E1048.state += F; const t = E1048.state, tp = (s) => t > 70*s && t - F <= 70*s;
  const ctr = [R.wx, R.wz], faceYaw = (n, ox, oz) => Math.atan2(-(ox - n.x), oz - n.z)*180/Math.PI;
  const curveYaw = (n, target, s) => { let d = ((target - n.yaw) % 360 + 540) % 360 - 180; n.yaw += d/Math.max(s, 1)*Math.min(F, 1.0) * 1.0; };
  const walk = (n) => { n.speed += (0.015 - n.speed)/5*F; n.t += n.speed*18*F; if(n.t < 236 || n.t > 260) n.t = 236 + (n.t > 260 ? n.t - 260 : 0);
    n.x += -Math.sin(n.yaw*Math.PI/180)*n.speed*F; n.z += Math.cos(n.yaw*Math.PI/180)*n.speed*F; };
  const idle = (n) => { n.speed += (0 - n.speed)/5*F; n.t += 0.1*F; if(n.t < 210 || n.t > 235) n.t = 210 + (n.t > 235 ? n.t - 235 : 0); };
  if(t < 70*3.5){
    curveYaw(N[1], R.angle + 90, 100); idle(N[1]); walk(N[0]);
    if(tp(3.2)) play2('SFX/Room/Intro/173Vent.ogg', R.wx, 1.0, R.wz, 15, 1);
  } else if(t < 70*6.5){
    if(tp(3.5)) play2('SFX/Room/Storeroom/Escape2.ogg', N[1].x, N[1].y + 1, N[1].z, 12, 1);
    idle(N[0]); idle(N[1]);
    if(t > 70*4.5) curveYaw(N[0], faceYaw(N[0], ctr[0], ctr[1]), 30);
    curveYaw(N[1], faceYaw(N[1], ctr[0], ctr[1]) + Math.sin(t*Math.PI/180)*25, 30);
  } else {
    if(tp(6.5)){ Eng.audio.play('SFX/Horror/Horror0.ogg', { vol:1 }); Eng.audio.play('SFX/General/LightSwitch.ogg', { vol:1 }); }
    S.BlinkTimer = Math.max((70*6.5 - t)/5.0 - rnd(0.0, 2.0), -10);
    if(S.BlinkTimer === -10){
      if(tp(7.5)) play2('SFX/SCP/173/NeckSnap1.ogg', N[0].x, N[0].y + 1, N[0].z, 8, 1);
      if(tp(8.0)) play2('SFX/SCP/173/NeckSnap2.ogg', N[1].x, N[1].y + 1, N[1].z, 8, 1);
      N[0].frame = 60; N[1].frame = 19; N[0].state = 8; N[1].state = 6;
    }
    if(t > 70*8.5){ E1048.state = -1; }              // original also drops SCP-173 here (not ported)
  }
}
function push372(list){
  const k = 8/2048;
  push1048b(list);
  push1123(list);
  if(N372.active && N372.mdl && !N372.idle){
    const m = N372.mdl, s = 0.35/N372.w; m.setFrame(Math.round(N372.t));
    list.push({ mdl:m, M:Eng.mat.trs([N372.x + rnd(-0.005, 0.005), N372.y + 0.3 + 0.1*Math.sin(Date.now()/2), N372.z + rnd(-0.005, 0.005)], N372.yaw, 0, (Date.now()/5) % 360, [s,s,s]), amb:0.6, dir:0.4 });
  }
  const R = E1048.R; if(!R || !E1048.npc[0] || (E1048.state === 0)) return;
  if(Math.abs(R.wx - S.x) > 14 || Math.abs(R.wz - S.z) > 14) return;
  for(const n of E1048.npc){
    n.mdl.setFrame(Math.round(n.frame !== null ? n.frame : n.t));
    list.push({ mdl:n.mdl, M:Eng.mat.trs([n.x, n.y, n.z], n.yaw - 180, 0, 0, [n.s, n.s, n.s]), amb:0.6, dir:0.4 });
  }
}

/* ============================================================
   SCP-1048-A (the ear bear: UpdateEvents.bb "1048a" on every plain room2) and the pen-and-paper SCP-1048
   ("room3pit1048": it hands the player a drawing). Both use scp-1048a.b3d / scp-1048pp.b3d.
   ============================================================ */
let handWants1048 = false;
const B1048 = { a:{ mdl:null, active:false, room:null, state:0, st2:0, st3:0, x:0, y:0, z:0, yaw:0, t:2, done:new Set() },
                pp:{ mdl:null, room:null, state:0, t:414, x:0, y:0, z:0, yaw:0, n:1, gone:false } };
async function load1048b(){
  B1048.a.mdl = await loadAnimB3D('GFX/npcs/scp-1048a.b3d', ['GFX/npcs']);
  B1048.pp.n = rand(1, 20);
  B1048.pp.mdl = await loadAnimB3D('GFX/npcs/scp-1048pp.b3d', ['GFX/npcs', 'GFX/items/1048'], { '1048_1.jpg':'1048_' + B1048.pp.n + '.jpg' });
}
function init1048b(){
  const A = B1048.a, P = B1048.pp;
  Object.assign(A, { active:false, room:null, state:0, st2:0, st3:0, t:2, done:new Set() });
  const R = MAP && MAP.rooms.find(r => r.pit) || null, k = 8/2048;
  Object.assign(P, { room:R, state:0, t:414, gone:false });
  if(R){ const o = r914xf(R, 704*k, -416*k); P.x = o[0]; P.z = o[1]; P.y = 112*k; }
}
const _in = (R, m) => Math.max(Math.abs(R.wx - S.x), Math.abs(R.wz - S.z)) < (m || 4.0);
const _d3 = (x, y, z) => Math.hypot(x - S.x, y - (S.camY - 0.5), z - S.z);
const _yawTo = (x, z) => Math.atan2(-(S.x - x), S.z - z)*180/Math.PI;
function update1048b(){
  handWants1048 = false;
  if(S.KillTimer < 0) return;
  const A = B1048.a, P = B1048.pp;
  // ---- ear bear
  if(A.mdl){
    if(!A.active){
      if(S.BlinkTimer < -5){
        for(const r of MAP.rooms){
          if(r.tpl !== 'room2' || r.sp || A.done.has(r)) continue;
          if(Math.hypot(r.wx - S.x, r.wz - S.z) < 16 && !_in(r)){
            const g = Eng.groundAt(r.wx, 1.0, r.wz, 4);
            Object.assign(A, { active:true, room:r, state:1, st2:0, st3:0, t:2, x:r.wx, z:r.wz, y:g ? g.y : 0, yaw:rnd(0, 360) });
            break;
          }
        }
      }
    } else {
      const d = _d3(A.x, A.y + 0.2, A.z);
      A.st3 = A.st3 || 0;
      if(A.state === 1){
        A.t += F; if(A.t >= 395) A.t = 2;
        if(d < 2.5) A.state = 2;
        else if(d > 22){ A.active = false; }
      } else if(A.state === 2){
        const prev = A.t; A.t = Math.min(prev + F, 647);
        if(prev <= 400 && A.t > 400) Eng.audio.play('SFX/SCP/1048A/Shriek.ogg', { vol:1 });
        const vol = prev >= 647 ? 0 : Math.max(1 - Math.abs(prev - 600)/100, 0);
        S.BlurTimer = vol*1000; S.CameraShake = vol*10;
        A.yaw = _yawTo(A.x, A.z);
        if(prev > 646){
          if(_in(A.room, 4.5)){ A.state = 3; Eng.audio.play('SFX/SCP/1048A/Growth.ogg', { vol:1 }); setMsg('Something is growing all around your body.', 70*3); }
          else A.st3 = 1;
        }
      } else if(A.state === 3){
        const prev = A.st2; A.st2 += F; S.BlurTimer = A.st2*2;
        if(A.st2 > 250 && prev <= 250) setMsg(['Ears are growing all over your body.', 'Ear-like organs are growing all over your body.', 'Ears are growing all over your body. They are crawling on your skin.'][rand(0,2)], 70*3);
        else if(A.st2 > 600 && prev <= 600) setMsg(['It is becoming difficult to breathe.', 'You have excellent hearing now. Also, you are dying.', 'The ears are growing inside your body.', '"Can\'t... Breathe..."'][rand(0,3)], 70*5);
        if(A.st2 > 70*15){
          S.DeathMSG = 'A dead body covered in ears was found in [REDACTED]. Subject was presumably attacked by an instance of SCP-1048-A and suffocated to death by the ears. Body was sent for autopsy.';
          kill(); A.state = 4; A.active = false; A.done.add(A.room);
        }
      }
      // (the original's 25 s despawn timer is reset every frame, so the bear stays: coming back into the room finishes the event)
    }
  }
  // ---- pen-and-paper bear in room3pit
  const R = P.room;
  if(R && P.mdl && !P.gone && Math.hypot(R.wx - S.x, R.wz - S.z) < 14){
    P.yaw = _yawTo(P.x, P.z);
    const c = [P.x, P.y + 0.3, P.z], d = _d3(P.x, P.y + 0.2, P.z);
    if(P.state === 0){ if(d < 3 && inViewOf(c, 0.3)) P.state = 1; }
    else if(P.state === 1){ P.t = Math.max(Math.min(P.t + 0.5*F, 205), 1); if(P.t === 205) P.state = 2; }   // Animate2(...,1,205,0.5,False) clamps straight to 205
    else if(P.state === 2){
      P.t += F; if(P.t >= 353) P.t = 205;
      if(d < 1.5){
        handWants1048 = true;
        if(mouseHit1){
          if(Inventory.indexOf(null) < 0) setMsg('You cannot carry any more items.', 70*5);
          else { const it = spawnItem('drawing', S.x, S.camY, S.z); it.docSrc = 'GFX/items/1048/1048_' + P.n + '.jpg'; pickItem(it); P.gone = true; P.state = 3; }
        }
      }
    }
  }
}
function push1048b(list){
  const A = B1048.a, P = B1048.pp, s = [0.05, 0.05, 0.05];
  if(A.mdl && A.active){
    A.mdl.setFrame(Math.round(A.t));
    list.push({ mdl:A.mdl, M:Eng.mat.trs([A.x, A.y, A.z], A.yaw, -90, 0, s), amb:0.6, dir:0.4 });
  }
  if(P.mdl && P.room && !P.gone && Math.hypot(P.room.wx - S.x, P.room.wz - S.z) < 14){
    P.mdl.setFrame(Math.round(P.t));
    list.push({ mdl:P.mdl, M:Eng.mat.trs([P.x, P.y, P.z], P.yaw, -90, 0, s), amb:0.6, dir:0.4 });
  }
}

/* room2scps2 event (UpdateEvents.bb 7719): within 15 m Emily screams from the locked chamber and a blood decal appears; once the scream ends the door unlocks.
   (Contained106 / Curr106 state < 0 shortcuts do not apply: no SCP-106 in this port) */
const E2S2 = { state:0, t:0, R:null };
function update2scps2(){
  const e = E2S2, R = e.R; if(!R || e.state >= 3 || S.KillTimer < 0) return;
  if(Math.hypot(R.wx - S.x, R.wz - S.z) >= 15) return;
  const k = 8/2048, o = r914xf(R, 576*k, 632*k);
  if(e.state === 0){
    play2('SFX/Character/Scientist/EmilyScream.ogg', o[0], 160*k, o[1], 100, 1);
    addDecal(0, o[0], 2*k, o[1], 0.5, 0.8); e.state = 1; e.t = 0;
  } else if(e.state === 1){
    e.t += F;
    if(e.t > 70*9.67){ e.state = 2; const d = DOORS.find(q => q.tag === 'room2scps2:0'); if(d) d.locked = false; }
  } else if(e.state === 2){
    const d = DOORS.find(q => q.tag === 'room2scps2:0'); if(d) d.locked = false;
    addDecal(0, o[0], 2*k, o[1], 0.5, 0.8); e.state = 3;
  }
}

/* ============================================================
   SCP-1123 dream sequence (UpdateEvents.bb "room1123", started by picking up the skull: Items.bb 618).
   Room-local FillRoom coordinates (MapSystem.bb "room1123"): player spawn O4, exit O5, officer spots O6/O7, forest doors.
   ============================================================ */
const E1123 = { state:0, st2:0, R:null, npc:null, frame:null, door:null, d:[null,null,null], yaw9:10, yaw11:90, yaw13:0, boxes:{}, snd:null, prev:null, over:false, sndPlayed:0, officer3:null, handHover:false };
const _K = 8/2048;
async function load1123(){
  E1123.frame = await Eng.loadModel('GFX/map/forest/door_frame.b3d', ['GFX/map/forest']);
  E1123.door = await Eng.loadModel('GFX/map/forest/door.b3d', ['GFX/map/forest']);
  const m = await loadAnimB3D('GFX/npcs/naziofficer.b3d', ['GFX/npcs']);
  E1123.npc = { mdl:m, s:0.5/_meshW(m), x:0, y:0, z:0, yaw:0, t:3, on:false };
}
function init1123(){
  Object.assign(E1123, { state:0, st2:0, R: MAP && MAP.rooms.find(r => r.sp === 'room1123') || null, yaw9:10, yaw11:90, yaw13:0, prev:null, over:false, sndPlayed:0, officer3:null, snd:null });
  if(E1123.npc) E1123.npc.on = false;
  for(const k of Object.keys(E1123.boxes)){ const b = E1123.boxes[k]; if(b) b.on = false; }
  E1123.boxes = {};
}
const _l2w = (lx, lz) => r914xf(E1123.R, lx*_K, lz*_K);
function _door1123(yawLocal, lx, lz, key){                       // AABB of a closed door model at local position/yaw
  const R = E1123.R, bb = E1123.door.bbox, sc = [46*_K, 45*_K, 46*_K], th = R.angle + yawLocal, c = Math.cos(th*Math.PI/180), s = Math.sin(th*Math.PI/180);
  const o = _l2w(lx, lz); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for(const x of [bb[0]*sc[0], bb[3]*sc[0]]) for(const z of [bb[2]*sc[2], bb[5]*sc[2]]){ const wx = o[0] + x*c - z*s, wz = o[1] + x*s + z*c; x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz); }
  const pad = 0.08, y0 = 2.0 - 0.1, y1 = 2.0 + bb[4]*sc[1] + 0.1;
  let b = E1123.boxes[key]; if(!b) b = E1123.boxes[key] = Eng.addBox(x0 - pad, y0, z0 - pad, x1 + pad, y1, z1 + pad);
  else Object.assign(b, { x0:x0 - pad, y0, z0:z0 - pad, x1:x1 + pad, y1, z1:z1 + pad });
  return b;
}
function _tp1123(lx, ly, lz, yaw){
  const o = _l2w(lx, lz), g = Eng.groundAt(o[0], ly*_K + 0.5, o[1], 3), fy = g ? g.y : ly*_K - 0.3;
  S.x = o[0]; S.z = o[1]; S.y = fy + 0.3; S.camY = S.y + 0.6; S.DropSpeed = 0; S.CurrSpeed = 0;
  if(yaw !== undefined) S.yaw = yaw;
}
function trigger1123(){                                          // picking up SCP-1123 (Items.bb 618)
  if(S.Wearing714) return;
  if(!in1123Room()){
    flashT = 1; Eng.audio.play('SFX/SCP/1123/Touch.ogg', { vol:1 });
    S.DeathMSG = 'Subject D-9341 was shot dead after attempting to attack a member of Nine-Tailed Fox. Surveillance tapes show that the subject had been wandering around the site approximately 9 minutes prior, shouting the phrase "get rid of the four pests" in chinese. SCP-1123 was found in [REDACTED] nearby, suggesting the subject had come into physical contact with it. How exactly SCP-1123 was removed from its containment chamber is still unknown.';
    kill(); return;
  }
  if(E1123.state === 0){ flashT = 0.5; Eng.audio.play('SFX/SCP/1123/Touch.ogg', { vol:1 }); E1123.state = 1; }
}
function update1123(){
  const R = E1123.R, e = E1123, n = e.npc; if(!R || !n || e.state === 0 || e.over || S.KillTimer < 0) return;
  const O = { 4:[-648,592,692], 5:[828,592,592], 6:[-76,620,744], 7:[-640,620,-864], 8:[-272,288], 12:[-592,-704] };
  const face = () => { n.yaw = Math.atan2(-(n.x - S.x)*-1, S.z - n.z)*180/Math.PI; n.yaw = Math.atan2(-(S.x - n.x), S.z - n.z)*180/Math.PI; };
  const place = (lx, ly, lz) => { const o = _l2w(lx, lz), g = Eng.groundAt(o[0], ly*_K + 0.5, o[1], 3); n.x = o[0]; n.z = o[1]; n.y = g ? g.y : ly*_K - 0.3; };
  const anim = (a, b, sp, loop) => { n.t += sp*F; if(n.t > b){ n.t = loop ? a + (n.t - b) : b; } if(n.t < a) n.t = a; };
  const d3 = (lx, ly, lz) => { const o = _l2w(lx, lz); return Math.hypot(o[0] - S.x, ly*_K - (S.camY - 0.5), o[1] - S.z); };
  const doorOpened = () => { const d = e.d[2] || (e.d[2] = DOORS.find(q => q.tag === 'room1123:2')); return d && d.openstate > 160 ? d : null; };
  // forest door colliders follow the door yaws
  if(e.yaw11 > 80) _door1123(e.yaw11, -272, 666, 'd11'); else if(e.boxes.d11) e.boxes.d11.on = false;
  if(e.yaw13 < 5) _door1123(e.yaw13, -662, -704, 'd13'); else if(e.boxes.d13) e.boxes.d13.on = false;
  if(e.state === 1){
    e.prev = { inj:S.Injuries, blood:S.Bloodloss };
    n.on = true; place(...O[6]); n.t = 3;
    _tp1123(...O[4]);
    S.CameraShake = 1.0; S.BlurTimer = 1200; S.Injuries = 1.0; e.state = 2; e.st2 = 0;
  } else if(e.state === 2){
    const prev = e.st2; e.st2 += F; face(); S.BlurTimer = Math.max(S.BlurTimer, 100);
    if(e.st2 > 200 && prev <= 200) e.snd = Eng.audio.play('SFX/Music/1123.ogg', { vol:0.7 });
    if(e.st2 > 1000){
      if(!e.sndPlayed){ e.sndPlayed = 1; Eng.audio.play('SFX/Door/1123DoorOpen.ogg', { vol:1 }); }
      e.yaw11 = curveAngle(40, e.yaw11, 10);
      if(e.st2 >= 1040 && prev < 1040) play2('SFX/SCP/1123/Officer1.ogg', n.x, n.y + 1, n.z, 10, 1);
      else if(e.st2 >= 1400 && prev < 1400) play2('SFX/SCP/1123/Officer2.ogg', n.x, n.y + 1, n.z, 10, 1);
      anim(3, 26, 0.2, true);
      if(d3(...O[4]) > 392*_K){ S.BlinkTimer = -10; S.BlurTimer = 500; _tp1123(...O[5], R.angle + 180); e.state = 3; }
    }
  } else if(e.state === 3){
    const d = doorOpened();
    if(d){ e.snd = Eng.audio.play('SFX/Music/1123.ogg', { vol:0.7 }); place(...O[7]); e.state = 4; }
  } else if(e.state === 4){
    const sl = r914xf(R, 0, 0), tx = (S.x - R.wx), tz = (S.z - R.wz), a = -R.angle*Math.PI/180;   // player in room-local units
    const lx = (tx*Math.cos(a) - tz*Math.sin(a))/_K, lz = (tx*Math.sin(a) + tz*Math.cos(a))/_K;
    const door = e.d[2] || (e.d[2] = DOORS.find(q => q.tag === 'room1123:2'));
    if(door && lx < 256 && lz > -480 && door.open) door.open = false;
    if(e.yaw13 === 0){
      if(d3(O[12][0], 600, O[12][1]) < 1.0){
        handWants1048 = true;
        if(mouseHit1){ e.yaw13 = 1; e.yaw11 = 90; Eng.audio.play('SFX/SCP/1123/Horror.ogg', { vol:1 }); }
      }
    } else {
      e.yaw13 = curveAngle(90, e.yaw13, 40);
      if(e.yaw13 > 30){
        face(); anim(27, 54, 0.5, false);
        if(n.t >= 54){
          e.state = 5; e.st2 = 0; S.x = R.wx; S.z = R.wz; const g = Eng.groundAt(R.wx, 1.5, R.wz, 3); S.y = (g ? g.y : 0) + 0.3; S.camY = S.y + 0.6; S.DropSpeed = 0;
          S.BlinkTimer = -10; S.BlurTimer = 500; S.Injuries = 1.5; S.Bloodloss = 70;
        }
      }
    }
  } else if(e.state === 5){
    e.st2 += F;
    if(e.st2 > 500){
      e.yaw9 = 90; e.yaw13 = 0;
      const ox = (_l2w(-272, 288)[0] + _l2w(-592, -704)[0])/2, oz = (_l2w(-272, 288)[1] + _l2w(-592, -704)[1])/2;
      const g = Eng.groundAt(ox, 592*_K + 0.5, oz, 3); S.x = ox; S.z = oz; S.y = (g ? g.y : 2.0) + 0.3; S.camY = S.y + 0.6; S.DropSpeed = 0;
      const o12 = _l2w(-592, -704); n.x = (S.x + o12[0])/2; n.z = (S.z + o12[1])/2; n.y = (g ? g.y : 2.0);
      S.Injuries = 1.5; S.Bloodloss = 70; S.BlinkTimer = -10;
      e.officer3 = Eng.audio.play('SFX/SCP/1123/Officer3.ogg', { vol:1 }); e.state = 6;
    }
  } else if(e.state === 6){
    face(); anim(75, 128, 0.04, true);
    if(!e.officer3 || !e.officer3.playing){
      Eng.audio.play('SFX/SCP/1123/Gunshot.ogg', { vol:1 }); e.state = 7;
    }
  } else if(e.state === 7){
    S.x = R.wx; S.z = R.wz; const g = Eng.groundAt(R.wx, 1.5, R.wz, 3); S.y = (g ? g.y : 0) + 0.3; S.camY = S.y + 0.6; S.DropSpeed = 0;
    flashT = 1; S.BlurTimer = 500; S.Injuries = e.prev.inj; S.Bloodloss = e.prev.blood; e.yaw9 = 10;
    for(let i = 0; i < Inventory.length; i++) if(Inventory[i] && Inventory[i].t && Inventory[i].t.name === 'Leaflet'){ removeItem(Inventory[i]); break; }
    n.on = false; e.over = true;
    for(const k of Object.keys(e.boxes)) e.boxes[k].on = false;
    if(e.snd && e.snd.stop) e.snd.stop();
  }
}
function push1123(list){
  const R = E1123.R, e = E1123; if(!R || !e.frame || !e.door) return;
  if(Math.abs(R.wx - S.x) > 14 || Math.abs(R.wz - S.z) > 14) return;
  const f = [45*_K, 45*_K, 80*_K], d = [46*_K, 45*_K, 46*_K], y = 512*_K;
  for(const [lx, lz, yw] of [[-272, 288, 90], [-272, 736, 90], [-592, -704, 0]]){ const o = _l2w(lx, lz); list.push({ mdl:e.frame, M:Eng.mat.trs([o[0], y, o[1]], R.angle + yw, 0, 0, f), amb:0.6, dir:0.4 }); }
  for(const [lx, lz, yw] of [[-272, 218, e.yaw9], [-272, 666, e.yaw11], [-662, -704, e.yaw13]]){ const o = _l2w(lx, lz); list.push({ mdl:e.door, M:Eng.mat.trs([o[0], y, o[1]], R.angle + yw, 0, 0, d), amb:0.6, dir:0.4 }); }
  const n = e.npc; if(n && n.on){ n.mdl.setFrame(Math.round(n.t)); list.push({ mdl:n.mdl, M:Eng.mat.trs([n.x, n.y, n.z], n.yaw - 180, 0, 0, [n.s, n.s, n.s]), amb:0.6, dir:0.4 }); }
}


/* ============================================================
   SCP-427 (Main.bb Use427 / item "scp427"; produced by SCP-914 on the pill) + Pill / Upgraded pill
   ============================================================ */
const H427 = [null, null];
function _stop427(){ for(let i = 0; i < 2; i++){ const h = H427[i]; if(h && h.playing && h.stop) h.stop(); } }
function update427(){
  if(S.T427 === undefined){ S.T427 = 0; S.I427 = 0; }
  if(S.KillTimer < 0){ _stop427(); return; }
  const prev = S.T427, loop = (i, path) => { const h = H427[i]; if(!h || !h.playing) H427[i] = Eng.audio.play(path, { vol:1 }); };
  if(S.T427 < 70*360){
    if(S.I427){
      S.T427 += F;
      if(S.Injuries > 0) S.Injuries = Math.max(S.Injuries - 0.0005*F, 0);
      if(S.Bloodloss > 0 && S.Injuries <= 1.0) S.Bloodloss = Math.max(S.Bloodloss - 0.001*F, 0);
      if(S.Infect > 0) S.Infect = Math.max(S.Infect - 0.001*F, 0);
      for(let i = 0; i < 6; i++) if(S.S1025[i] > 0) S.S1025[i] = Math.max(S.S1025[i] - 0.001*F, 0);
      loop(0, 'SFX/SCP/427/Effect.ogg');
      if(S.T427 >= 70*180) loop(1, 'SFX/SCP/427/Transform.ogg');
      if(prev < 70*60 && S.T427 >= 70*60) setMsg('You feel refreshed and energetic.', 70*5);
      else if(prev < 70*180 && S.T427 >= 70*180) setMsg('You feel gentle muscle spasms all over your body.', 70*5);
    } else _stop427();
  } else {
    if(prev - F < 70*360 && S.T427 >= 70*360) setMsg('Your muscles are swelling. You feel more powerful than ever.', 70*5);
    else if(prev - F < 70*390 && S.T427 >= 70*390) setMsg("You can't feel your legs. But you don't need legs anymore.", 70*5);
    S.T427 += F;
    loop(0, 'SFX/SCP/427/Effect.ogg'); loop(1, 'SFX/SCP/427/Transform.ogg');
    if(rnd(200) < 2.0) S.BlurTimer = 800;
    if(S.T427 >= 70*420){ S.DeathMSG = '"Requesting support from MTF Nu-7. We need more firepower to take this thing down."'; kill(); }
    else if(S.T427 >= 70*390) S.Crouch = 1;
  }
}

/* SCP-1499 — the dimension behind the mask (Main.bb "scp1499" use, UpdateLeave1499, UpdateEvents "dimension1499", MapSystem.bb chunks, NPCs.bb NPCtype1499)
   The dimension lives in its own collision world (swapped into Eng.world) at a far-away x/z offset, so the facility map is untouched. */
const D1499 = { in:false, loaded:false, loading:false, room:null, baseT:null, baseS:null, sky:null, defs:{}, parts:{}, plane:null, chunks:new Map(), npcs:[], pool:[],
  mainW:null, mainNames:null, prev:null, saved:null, entries:0, music:null, danger:0, cx:1e9, cz:1e9, sid:0, spawned:0, idc:0 };
const DX1499 = 4000, DZ1499 = 4000, CH1499 = 40, NPCMAX1499 = 8;

function _seedRng(seed){ let h = 1779033703; const s = String(seed); for(let i=0;i<s.length;i++){ h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } let st = h >>> 0; return () => { st = (st + 0x6D2B79F5) >>> 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function _parseChunksIni(txt){
  const out = {}; let sec = null;
  for(let line of txt.split(/\r?\n/)){ line = line.trim(); if(!line || line[0] === ';') continue; const m = /^\[(.+)\]$/.exec(line); if(m){ sec = out[m[1].toLowerCase()] = {}; continue; } const kv = /^([^=]+?)\s*=\s*(.*)$/.exec(line); if(kv && sec) sec[kv[1].trim().toLowerCase()] = kv[2].trim(); }
  return out;
}
async function load1499(){
  if(D1499.loaded || D1499.loading) return; D1499.loading = true;
  const k = Eng.RoomScale, dirs = ['GFX/map/dimension1499', 'GFX/map'];
  // room (the little city block you arrive in)
  const room = await Eng.loadRoom('GFX/map/dimension1499/1499object0_opt.rmesh', { x: DX1499 + 8, z: DZ1499, yaw: 0, dirs, defer: true });
  room.W.build(); D1499.room = room; D1499.baseT = room.W.T; D1499.baseS = room.W.S; D1499.sid = room.surfNames.push('') - 1; D1499.W0 = room.W;
  // plane + objects
  D1499.plane = await Eng.loadModel('GFX/map/dimension1499/1499plane.b3d', dirs);
  for(let i = 1; i <= 15; i++){ try{ D1499.parts[i] = await Eng.loadModel('GFX/map/dimension1499/1499object' + i + '.b3d', dirs); }catch(e){ console.warn('1499 object ' + i, e); } }
  D1499.defs = _parseChunksIni(new TextDecoder().decode(await Eng.getBuf('Data/1499chunks.ini')));
  // sky box (Skybox.bb sky_CreateSky)
  const faces = [['_back',[[-1,1,-1,0,0],[1,1,-1,1,0],[1,-1,-1,1,1],[-1,-1,-1,0,1]]], ['_left',[[1,1,-1,0,0],[1,1,1,1,0],[1,-1,1,1,1],[1,-1,-1,0,1]]], ['_front',[[1,1,1,0,0],[-1,1,1,1,0],[-1,-1,1,1,1],[1,-1,1,0,1]]], ['_right',[[-1,1,1,0,0],[-1,1,-1,1,0],[-1,-1,-1,1,1],[-1,-1,1,0,1]]], ['_up',[[-1,1,1,0,0],[1,1,1,1,0],[1,1,-1,1,1],[-1,1,-1,0,1]]]];
  const sp = [];
  for(const [nm, q] of faces){
    const d = []; for(const i of [0,1,2,0,2,3]) d.push(q[i][0], q[i][1], q[i][2], 0,1,0, q[i][3], q[i][4]);
    const f32 = new Float32Array(d), tex = await Eng.getTexture('1499sky' + nm + '.jpg', ['GFX/map/sky'], true);
    sp.push({ vao: Eng.buildVAO([[0,3,0],[1,3,3],[2,2,6]], f32, 8), count: 6, tex, color:[1,1,1,1] });
  }
  D1499.sky = { parts: sp };
  // citizens (pool of skinned instances — one per NPC because every instance has its own pose)
  D1499.loaded = true; D1499.loading = false;
  (async () => { try{ for(let i = 0; i < NPCMAX1499; i++) D1499.pool.push(await loadAnimB3D('GFX/npcs/1499-1.b3d', ['GFX/npcs'])); }catch(e){ console.warn('1499-1 model', e); } })();
}
function init1499(){
  if(D1499.in) _leave1499(true);
  Object.assign(D1499, { firstSpawn:0, in:false, prev:null, saved:null, entries:0, npcs:[], chunks:new Map(), cx:1e9, cz:1e9, spawned:0 });
  if(D1499.music){ try{ D1499.music.stop(); }catch(_){} D1499.music = null; }
  D1499.rng = _seedRng((MAP && MAP.seed) || 'x');
  D1499.chunkData = []; for(let i = 0; i < 64; i++){ D1499.chunkData[i] = []; for(let j = 0; j < 64; j++) D1499.chunkData[i][j] = Math.floor(D1499.rng()*(parseInt((D1499.defs.general||{count:4}).count) + 1)); }
  Eng.sky = null;
}
function _chunkPartDef(id){
  const sec = D1499.defs['chunk' + id]; if(!sec) return [];
  const n = parseInt(sec.count || '0'), out = [];
  for(let j = 0; j <= n; j++){ const o = parseInt(sec['obj' + j]); if(isNaN(o)) continue; const y = String(sec['obj' + j + '-yaw']).toLowerCase(); out.push({ id:o, x:parseFloat(sec['obj' + j + '-x']), z:parseFloat(sec['obj' + j + '-z']), yaw: y === 'random' ? null : parseFloat(y) }); }
  return out;
}
function _tris1499(mdl, M, out){
  for(const p of mdl.parts){ const d = p.data; for(let i = 0; i + 24 <= d.length; i += 24){
    const A = Eng.mat.xfPoint(M, d[i],d[i+1],d[i+2]), B = Eng.mat.xfPoint(M, d[i+8],d[i+9],d[i+10]), C = Eng.mat.xfPoint(M, d[i+16],d[i+17],d[i+18]);
    out.push(A[0],A[1],A[2], B[0],B[1],B[2], C[0],C[1],C[2]);
  } }
}
function _makeChunk(cx, cz, id){
  const ch = { cx, cz, props:[], tris:[] }, S = Eng.RoomScale, wx = DX1499 + cx, wz = DZ1499 + cz;
  const pm = Eng.mat.trs([wx + 20, 0, wz + 20], 0, 0, 0, [1,1,1]);
  if(D1499.plane){ ch.props.push({ mdl:D1499.plane, M:pm }); _tris1499(D1499.plane, pm, ch.tris); }
  if(id >= 0){
    for(const o of _chunkPartDef(id)){
      const mdl = D1499.parts[o.id]; if(!mdl) continue;
      const yaw = o.yaw === null ? D1499.rng()*360 : o.yaw;
      const M = Eng.mat.trs([wx + 20 + o.x, 0, wz + 20 + o.z], yaw, 0, 0, [S,S,S]);
      ch.props.push({ mdl, M }); _tris1499(mdl, M, ch.tris);
    }
  }
  return ch;
}
function _rebuild1499(){
  const W = new D1499.W0.constructor(), T = D1499.baseT, Sf = D1499.baseS;
  for(let i = 0; i < Sf.length; i++){ const o = i*9; W.add(T[o],T[o+1],T[o+2],T[o+3],T[o+4],T[o+5],T[o+6],T[o+7],T[o+8], Sf[i]); }
  const props = [];
  for(const ch of D1499.chunks.values()){ const t = ch.tris; for(let i = 0; i + 9 <= t.length; i += 9) W.add(t[i],t[i+1],t[i+2],t[i+3],t[i+4],t[i+5],t[i+6],t[i+7],t[i+8], D1499.sid); for(const p of ch.props) props.push(p); }
  W.build(); D1499.room.props = props; Eng.world = W; Eng.surfNames = D1499.room.surfNames;
}
function _updateChunks1499(force){
  const px = S.x - DX1499, pz = S.z - DZ1499, ccx = Math.trunc(px/CH1499), ccz = Math.trunc(pz/CH1499);
  if(!force && ccx === D1499.cx && ccz === D1499.cz) return;
  D1499.cx = ccx; D1499.cz = ccz; const R = 3*CH1499; let changed = false;
  const want = new Set();
  for(let z = -R + ccz*CH1499; z <= R + ccz*CH1499; z += CH1499) for(let x = -R + ccx*CH1499; x <= R + ccx*CH1499; x += CH1499){
    const key = x + ',' + z; want.add(key);
    if(!D1499.chunks.has(key)){
      const id = D1499.chunkData[Math.abs(Math.trunc((x + 32)/40) % 64)][Math.abs(Math.trunc((z + 32)/40) % 64)];
      D1499.chunks.set(key, _makeChunk(x, z, id)); changed = true;
    }
  }
  for(const key of [...D1499.chunks.keys()]){ if(!want.has(key)){ const c = D1499.chunks.get(key); if(Math.hypot(c.cx + 20 - px, c.cz + 20 - pz) > R) { D1499.chunks.delete(key); changed = true; } } }
  if(changed) _rebuild1499();
}

/* ---- entering / leaving (Main.bb use case + UpdateLeave1499) */
async function enter1499(){
  if(!D1499.loaded){ try{ await load1499(); }catch(e){ console.warn('1499 load', e); setMsg('Nothing happens.', 70*5); S.Wearing1499 = 0; return; } }
  if(!S.Wearing1499 || D1499.in) return;
  S.BlinkTimer = -1;
  D1499.prev = { x:S.x, y:S.y, z:S.z, yaw:S.yaw }; D1499.mainW = Eng.world; D1499.mainNames = Eng.surfNames;
  const first = !D1499.saved;
  if(first){ S.x = DX1499 + 8 + 6086*Eng.RoomScale; S.z = DZ1499 + 2292.5*Eng.RoomScale; S.y = 304*Eng.RoomScale + 0.3; S.yaw = 90; }
  else { S.x = D1499.saved.x; S.y = D1499.saved.y + 0.05; S.z = D1499.saved.z; }
  S.DropSpeed = 0; D1499.in = true; D1499.cx = D1499.cz = 1e9;
  _updateChunks1499(true);
  Eng.audio.play('SFX/SCP/1499/Enter.ogg', { vol:1 });
  const dist = Math.hypot(S.x - (DX1499 + 8), S.z - DZ1499); D1499.saved = null;
  if(dist > 8300*Eng.RoomScale && D1499.entries < 5) D1499.entries++;
  D1499.npcs.length = 0; D1499.spawned = 0;
  if(first){   // UpdateEvents: 15 citizens around the arrival point the first time
    D1499.firstSpawn = 9;
  } else if(D1499.entries >= 2){ for(let i = 0; i < 6; i++){ const a = rnd(0,360)*Math.PI/180, d = rnd(10,18); _spawnNpc1499(S.x + Math.sin(a)*d, S.z + Math.cos(a)*d, true); } }
  if(!D1499.music){ D1499.music = Eng.audio.play('SFX/Music/1499.ogg', { vol:0.6, loop:true }); }
}
function _leave1499(silent){
  if(!D1499.in) return;
  D1499.saved = { x:S.x, y:S.y, z:S.z };
  if(D1499.prev){ S.x = D1499.prev.x; S.y = D1499.prev.y + 0.05; S.z = D1499.prev.z; }
  S.DropSpeed = 0; D1499.in = false; S.BlinkTimer = -1;
  if(D1499.mainW) Eng.world = D1499.mainW; if(D1499.mainNames) Eng.surfNames = D1499.mainNames;
  Eng.sky = null;
  for(const n of D1499.npcs){ if(n.snd && n.snd.stop) n.snd.stop(); }
  D1499.npcs.length = 0;
  if(D1499.music){ D1499.music.stop(); D1499.music = null; } if(D1499.dangerH){ D1499.dangerH.stop(); D1499.dangerH = null; }
  if(!silent) Eng.audio.play('SFX/SCP/1499/Exit.ogg', { vol:1 });
}

/* ---- SCP-1499-1 citizens */
function _spawnNpc1499(x, z, quiet){
  if(D1499.npcs.length >= NPCMAX1499) return null;
  const used = new Set(D1499.npcs.map(n => n.slot)); let slot = -1; for(let i = 0; i < D1499.pool.length; i++) if(!used.has(i)){ slot = i; break; }
  if(slot < 0) return null;
  const g = Eng.groundAt(x, 20, z, 40); if(!g) return null;
  const n = { slot, mdl:D1499.pool[slot], x, y:g.y, z, yaw:rnd(0,360), ang:rnd(0,360), state:0, state2: rand(2) === 1 ? 1500 : 0, curr:0, speed:(1.5/100)*rnd(0.9,1.1), s:(0.08/4)*rnd(0.8,1.0), frame:296, id:++D1499.idc, reload:0, snd:null, prevFrame:296 };
  D1499.npcs.push(n); return n;
}
function _anim1499(n, a, b, sp, loop = true){
  if(n.frame < a - 0.01 || n.frame > b + 0.01) n.frame = a;
  n.frame += sp*F;
  if(n.frame > b){ n.frame = loop ? a + (n.frame - b - 1) : b; if(loop && n.frame > b) n.frame = a; }
}
function _npcSay1499(n, file){ if(n.snd && n.snd.playing) return; n.snd = play2(file, n.x, n.y + 1, n.z, 20, 1); }
function _yawTo1499(dx, dz){ return Math.atan2(-dx, dz)*180/Math.PI; }
function _step1499(n, spd){
  const fy = -Math.sin(n.yaw*Math.PI/180), fz = Math.cos(n.yaw*Math.PI/180), step = spd*F;
  const nx = n.x + fy*step, nz = n.z + fz*step;
  const g = Eng.groundAt(nx, n.y + 0.6, nz, 1.5);
  if(g && g.y - n.y < 0.5 && Eng.segClear(n.x, n.y + 0.5, n.z, nx + fy*0.2, n.y + 0.5, nz + fz*0.2)){ n.x = nx; n.z = nz; n.y = g.y; return true; }
  return false;
}
function _updateNpc1499(n){
  const dx = S.x - n.x, dz = S.z - n.z, dist = Math.hypot(dx, dz), prevFrame = n.frame, noTarget = S.NoTarget;
  if(dist > 120) return;
  if(n.state === 0 || n.state === 2){ for(const o of D1499.npcs){ if(o !== n && o.state !== 0 && o.state !== 2){ n.state = 1; n.state2 = 0; break; } } }
  switch(n.state){
    case 0: {
      if(n.curr === 0){
        if(n.state2 < 500*rnd(1,3)){ n.state2 += F; } else n.curr = 0.0001;
      } else {
        if(n.state2 < 10000*rnd(1,3)){ n.curr = curve(n.speed, n.curr, 10); n.state2 += F; } else n.curr = curve(0, n.curr, 50);
        n.yaw = curveAngle(n.ang, n.yaw, 10);
        if(rand(200) === 1) n.ang += rnd(-45, 45);
        if(!_step1499(n, n.curr)) n.ang = n.yaw + rnd(80, 110);
      }
      if(n.curr === 0){
        if(n.frame <= 319.5) _anim1499(n, 296, 320, 0.2, false);
        else if(n.frame > 320.5 && n.frame < 903.5) _anim1499(n, 856, 904, 0.2, false);
        else if(n.frame > 904.5 && n.frame < 952.5) _anim1499(n, 905, 953, 0.2, false);
        else n.frame = [296, 856, 905][rand(0,2)];
      } else if(n.id % 2 === 0) _anim1499(n, 1, 62, n.curr*28); else _anim1499(n, 100, 167, n.curr*28);
      if(rand(5000) === 1){ n.state = 2; n.state2 = 0; _npcSay1499(n, 'SFX/SCP/1499/Idle' + rand(1,4) + '.ogg'); }
      if(n.id % 2 === 0 && !noTarget && dist < 10 && Eng.segClear(n.x, n.y + 1, n.z, S.x, S.camY, S.z)){
        n.state = 2;
        if(dist < 5){
          n.snd = null; n.snd = play2('SFX/SCP/1499/Triggered.ogg', n.x, n.y + 1, n.z, 20, 1); n.state2 = 1;
          for(const o of D1499.npcs) if(o !== n){ o.state = 1; o.state2 = 0; }
        } else n.state2 = 0;
        n.frame = 203;
      }
      break;
    }
    case 1: {
      if(noTarget){ n.state = 0; break; }
      n.yaw = curveAngle(_yawTo1499(dx, dz), n.yaw, 20);
      if(n.state2 === 0){
        n.curr = curve(n.speed*1.75, n.curr, 10);
        if(n.id % 2 === 0) _anim1499(n, 1, 62, n.curr*28); else _anim1499(n, 100, 167, n.curr*28);
        if(dist > 0.7) _step1499(n, n.curr);
      }
      if(dist < 0.75){
        if(n.id % 2 === 0 || n.agg){ n.state2 = rand(1,2); n.state = 3; n.frame = n.state2 === 1 ? 63 : 168; } else n.state = 4;
      }
      break;
    }
    case 2:
      n.curr = 0; _anim1499(n, 203, 295, 0.1, false); if(n.frame > 294) n.state = n.state2; break;
    case 3: {
      n.curr = curve(0, n.curr, 5);
      const hit = () => {
        if(dist > 0.85 || Math.abs(((_yawTo1499(dx, dz) - n.yaw + 540) % 360) - 180) > 60) return;
        S.Injuries += rnd(0.75, 1.5); play2('SFX/General/Slash' + rand(1,2) + '.ogg', n.x, n.y + 1, n.z, 10, 1);
        if(S.Injuries > 10){ S.DeathMSG = 'All personnel situated within Evacuation Shelter LC-2 during the breach have been administered Class-B amnestics due to Incident 1499-E. The Class D subject involved in the event died shortly after being shot by Agent [REDACTED].'; kill(); }
      };
      if(n.state2 === 1){ _anim1499(n, 63, 100, 0.6, false); if(prevFrame < 89 && n.frame >= 89) hit(); else if(n.frame >= 99){ n.state2 = 0; n.state = 1; } }
      else { _anim1499(n, 168, 202, 0.6, false); if(prevFrame < 189 && n.frame >= 189) hit(); else if(n.frame >= 201){ n.state2 = 0; n.state = 1; } }
      break;
    }
    case 4:
      n.curr = curve(0, n.curr, 5); _anim1499(n, 296, 320, 0.2); n.yaw = curveAngle(_yawTo1499(dx, dz), n.yaw, 20);
      if(dist > 0.85) n.state = 1; break;
  }
  // keep the body on the ground
  const g = Eng.groundAt(n.x, n.y + 1, n.z, 3); if(g) n.y = g.y;
}
function update1499(){
  if(S.KillTimer < 0) return;
  if(!S.Wearing1499 && D1499.in){ _leave1499(false); return; }
  if(!D1499.in) return;
  _updateChunks1499(false);
  if(D1499.firstSpawn > 0 && D1499.pool.length > D1499.npcs.length){ _spawnNpc1499(S.x + rnd(-20,20), S.z + rnd(-20,20), true); D1499.firstSpawn--; }
  if(S.y < -30){ S.y = 2; S.DropSpeed = 0; }
  // spawn / cull citizens around the player (MaxNPCs 64 in the original; the web build keeps a dozen alive)
  if(D1499.npcs.length < NPCMAX1499 && rand(1, 30) === 1){ const a = rnd(0, 360)*Math.PI/180, d = rnd(40, 80); _spawnNpc1499(S.x + Math.sin(a)*d, S.z + Math.cos(a)*d); }
  else for(const n of D1499.npcs.slice()){ if(n.state === 0 && Math.hypot(n.x - S.x, n.z - S.z) > 120){ D1499.npcs.splice(D1499.npcs.indexOf(n), 1); } }
  let danger = false;
  for(const n of D1499.npcs){ _updateNpc1499(n); if(n.state === 1 || n.state === 3) danger = true; }
  // music: 1499.ogg normally, 1499Danger.ogg while citizens attack
  if(danger && !D1499.dangerH){ D1499.dangerH = Eng.audio.play('SFX/Music/1499Danger.ogg', { vol:0.7, loop:true }); if(D1499.music) D1499.music.gain.gain.value = 0; }
  else if(!danger && D1499.dangerH){ D1499.dangerH.stop(); D1499.dangerH = null; if(D1499.music) D1499.music.gain.gain.value = 0.6; }
}
function push1499(list){
  for(const n of D1499.npcs){
    if(Math.hypot(n.x - S.x, n.z - S.z) > 95) continue;
    n.mdl.setFrame(Math.round(n.frame)); list.push({ mdl:n.mdl, M:Eng.mat.trs([n.x, n.y, n.z], n.yaw - 180, 0, 0, [n.s, n.s, n.s]), amb:0.6, dir:0.4 });
  }
}

/* SCP-939 storage basement — room3storage: two lifts (UpdateElevators), three SCP-939 specimens (NPCtype939), levers, items.
   Sources: MapSystem.bb (room3storage FillRoom, UpdateElevators), UpdateEvents.bb ("room3storage"), NPCs.bb (NPCtype939). */
const E939 = { R:null, mdl:[], leverBase:null, leverHandle:null, loaded:false, loading:false, dogs:[], ev:[{ s:0, h:null }, { s:0, h:null }], inited:false, music:null, lev:[{ pitch:-80 }, { pitch:-80 }], doors:null, pressed:null, k:8/2048 };
const WP939 = [[2128,2048],[2128,-1136],[3824,-1168],[3760,2048],[4848,112],[592,6352],[2928,6352],[2928,5200],[592,5200],[1136,2944],[1104,1184],[-464,1216],[-432,2976]];  // Objects[4..16] (x,z), y = -5550

function _anim939(n, start, quit, speed, loop = true){   // Main.bb AnimateNPC
  let t;
  if(speed > 0){ t = Math.max(Math.min(n.frame + speed*F, quit), start); if(loop && t >= quit) t = start; }
  else {
    if(start < quit){ const q = start; start = quit; quit = q; }
    if(loop){ t = n.frame + speed*F; if(t < quit) t = start; else if(t > start) t = quit; }
    else t = Math.max(Math.min(n.frame + speed*F, start), quit);
  }
  n.frame = t;
}
function R_cx(R){ return R.wx; } function R_cz(R){ return R.wz; }
function _loc939(lx, ly, lz){ const R = E939.R, k = E939.k, p = r914xf(R, lx*k, lz*k); return [p[0], ly*k, p[1]]; }
function _doors939(){
  if(E939.doors && E939.doors[0] && DOORS.includes(E939.doors[0])) return E939.doors;
  E939.doors = []; for(let i = 0; i < 6; i++) E939.doors[i] = DOORS.find(d => d.tag === 'room3storage:' + i);
  return E939.doors;
}
async function load939(){
  if(E939.loaded || E939.loading) return; E939.loading = true;
  try{ E939.leverBase = await Eng.loadModel('GFX/map/leverbase.x', ['GFX/map']); E939.leverHandle = await Eng.loadModel('GFX/map/leverhandle.x', ['GFX/map']); }catch(e){ console.warn('939 lever', e); }
  try{ for(let i = 0; i < 3; i++) E939.mdl.push(await loadAnimB3D('GFX/npcs/scp-939.b3d', ['GFX/npcs'])); }catch(e){ console.warn('939 model', e); }
  E939.loaded = true; E939.loading = false;
}
function init939(){
  E939.R = (typeof MAP !== 'undefined' && MAP && MAP.rooms.find(r => r.sp === 'room3storage')) || null;
  E939.dogs = []; E939.doors = null; E939.inited = false; E939.ev = [{ s:0, h:null }, { s:0, h:null }]; E939.lev = [{ pitch:-80 }, { pitch:-80 }]; S.PSV = 0;
  if(E939.music){ try{ E939.music.stop(); }catch(_){} E939.music = null; }
  if(!E939.R) return;
  // the storage area items (FillRoom): a severed hand at one of three spots, night vision goggles with half a battery
  const hs = [[2312,-952],[3032,1288],[2824,2808]][Math.floor(Math.random()*3)], hp = _loc939(hs[0], -5632, hs[1]), np = _loc939(1936, -5496, -944);
  if(TPL.hand2) spawnItem('hand2', hp[0], hp[1] + 0.3, hp[2]);
  if(TPL.nvgoggles){ const it = spawnItem('nvgoggles', np[0], np[1], np[2]); it.state = 450; }
  try{ addDecal(3, hp[0], hp[1] + 0.01, hp[2], 0.5, 1, rand(0,359)); }catch(_){}
  E939.hand = hp;
  if(typeof ROOM !== 'undefined' && ROOM){ for(const q of [...(ROOM.opaque||[]), ...(ROOM.alpha||[])]) if(q.cx === R_cx(E939.R) && q.cz === R_cz(E939.R)) q.cr = 40; }
  load939();
}
function _spawnDogs939(){
  const cfg = [[4,5,7],[9,10,12],[13,14,16]];
  E939.dogs = cfg.map(([wp, s2, prev], i) => {
    const p = _loc939(WP939[wp-4][0], -5550, WP939[wp-4][1]);
    return { i, x:p[0], y:p[1] + 0.2, z:p[2], yaw:rnd(0,360), state:2, state2:s2, prev, frame:644, curr:0, speed:4.0/100, s:(0.5/2.5), reload:0, st3:0, lastSeen:0, ex:0, ez:0, snd:null, ign:false, mdl:E939.mdl[i] };
  });
}
function _step939(n, spd){
  const fx = -sinD(n.yaw), fz = cosD(n.yaw), pos = [n.x, n.y, n.z];
  Eng.moveCollider(pos, fx*spd*F, 0, fz*spd*F, 0.3, 0.3); n.x = pos[0]; n.z = pos[2];
}
function _gy939(n){ const g = Eng.groundAt(n.x, n.y + 0.3, n.z, 2); if(g) n.gy = g.y; return n.gy !== undefined ? n.gy : n.y - 0.28; }
function _snd939(n, file){ if(n.snd && n.snd.playing) return; n.snd = play2(file, n.x, n.y, n.z, 10, 1); }
function _dog939(n){
  const R = E939.R, noTarget = S.NoTarget;
  if(n.state >= 66) return;
  const prev = n.frame;
  switch(n.state){
    case 0: _anim939(n, 290, 405, 0.1); break;
    case 1:
      if(n.frame >= 644 && n.frame < 683){
        n.curr = curve(n.speed*0.05, n.curr, 10); _anim939(n, 644, 683, 28*n.curr*4, false); if(n.frame >= 682) n.frame = 175;
      } else { n.curr = curve(0, n.curr, 5); _anim939(n, 175, 297, 0.22, false); if(n.frame >= 296) n.state = 2; }
      n.lastSeen = 0; _step939(n, n.curr); break;
    case 2: {
      n.state2 = Math.max(n.state2, n.prev - 3);
      const wp = WP939[n.state2 - 4], tx = _loc939(wp[0], -5550, wp[1]), dd = Math.hypot(tx[0]-n.x, tx[1]-n.y, tx[2]-n.z);
      n.curr = curve(n.speed*0.3*Math.min(dd, 1.0), n.curr, 10); _step939(n, n.curr);
      const pf = n.frame; _anim939(n, 644, 683, 28*n.curr);
      if((pf < 664 && n.frame >= 664) || (pf > 673 && n.frame < 654)){
        play2('SFX/Step/SCP/StepSCP' + rand(1,4) + '.ogg', n.x, n.y, n.z, 12, 1);
        if(rand(10) === 1) _snd939(n, 'SFX/SCP/939/' + (n.i % 3) + 'Lure' + rand(1, n.i % 3 === 2 ? 11 : 10) + '.ogg');
      }
      n.yaw = curveAngle(Math.atan2(-(tx[0]-n.x), tx[2]-n.z)/RAD, n.yaw, 20);
      if(dd < 0.4){ n.state2++; if(n.state2 > n.prev) n.state2 = n.prev - 3; n.state = 1; }
      break;
    }
    case 3: {
      if(Eng.segClear(S.x, S.y, S.z, n.x, n.y, n.z)){ n.ex = S.x; n.ez = S.z; n.lastSeen = 70; }
      if(n.lastSeen > 0 && !noTarget){
        const pf = n.frame;
        if(n.frame >= 18 && n.frame < 68){
          n.curr = curve(0, n.curr, 5); _anim939(n, 18, 68, 0.5, true);
          let hit = (pf < 24 && n.frame >= 24) || (pf < 57 && n.frame >= 57);
          if(hit){
            if(Math.hypot(n.ex - n.x, n.ez - n.z) < 1.5){ Eng.audio.play('SFX/General/Slash1.ogg', { vol:1 }); S.Injuries += rnd(1.5, 2.5) - S.WearingVest*0.5; S.BlurTimer = 500; }
            else n.frame = 449;
          }
          if(S.Injuries > 4.0){
            S.DeathMSG = '"All four (4) escaped SCP-939 specimens have been captured and recontained successfully. Three (3) of them made quite a mess at Storage Area 6. A cleaning team has been dispatched."';
            kill(); if(!S.GodMode) n.state = 5;
          }
        } else {
          if(n.lastSeen === 70){
            n.curr = curve(n.speed, n.curr, 20); _anim939(n, 449, 464, 6*n.curr);
            if((pf < 452 && n.frame >= 452) || (pf < 459 && n.frame >= 459)) play2('SFX/Step/Run' + rand(1,8) + '.ogg', n.x, n.y, n.z, 12, 1);
            if(Math.hypot(n.ex - n.x, n.ez - n.z) < 1.1) n.frame = 18;
          } else { n.curr = curve(0, n.curr, 5); _anim939(n, 175, 297, 5*n.curr, true); }
        }
        n.yaw = curveAngle(Math.atan2(-(n.ex - n.x), n.ez - n.z)/RAD, n.yaw, 15);
        _step939(n, n.curr); n.lastSeen -= F;
      } else n.state = 2;
      break;
    }
    case 5: if(n.frame < 68) _anim939(n, 18, 68, 0.5, false); else _anim939(n, 464, 473, 0.5, false); break;
  }
  if(n.state < 3 && !noTarget && !n.ign){
    let dist = Math.hypot(S.x-n.x, S.y-n.y, S.z-n.z);
    if(dist < 4.0) dist -= Eng.segClear(S.x, S.y, S.z, n.x, n.y, n.z) ? 1 : 0;
    const psv = S.PSV || 0;
    if(psv*1.2 > dist || dist < 1.5){
      if(n.st3 === 0){
        n.snd = null; n.snd = play2('SFX/SCP/939/' + (n.i % 3) + 'Attack' + rand(1,3) + '.ogg', n.x, n.y, n.z, 10, 1);
        Eng.audio.play('SFX/SCP/939/attack.ogg', { vol:1 }); n.st3 = 1;
      }
      n.state = 3;
    } else if(psv*1.6 > dist){
      if(n.state !== 1 && n.reload <= 0){ n.snd = play2('SFX/SCP/939/' + (n.i % 3) + 'Alert' + rand(1,3) + '.ogg', n.x, n.y, n.z, 10, 1); n.frame = 175; n.reload = 70*3; }
      n.state = 1;
    }
    n.reload -= F;
  }
}

/* ---- Main.bb UpdateElevators (ignorerotation = True) */
function _near939(p, x, y, z){ const r = 280*E939.k + 0.015*F; return Math.abs(x-p[0]) < r && Math.abs(z-p[2]) < r && Math.abs(y-p[1]) < r; }
function updateElevator939(state, d1, d2, p1, p2, ev){
  const lim = 280*E939.k - 0.22; d1.elev = 1; d2.elev = 1;
  const pr = E939.pressed;
  if(d1.open && !d2.open && d1.openstate === 180){ state = -1; d1.locked = false; if(pr && pr === d2) useDoor(d1, false); }
  else if(d2.open && !d1.open && d2.openstate === 180){ state = 1; d2.locked = false; if(pr && pr === d1) useDoor(d2, false); }
  else if(Math.abs(d1.openstate - d2.openstate) < 0.2){ d1.elev = 2; d2.elev = 2; }
  d1.locked = true; d2.locked = true;
  if(d1.open){ d1.elev = 3; if(_near939(p1, S.x, S.y, S.z)){ d1.locked = false; d1.elev = 1; } }
  if(d2.open){ d2.elev = 3; if(_near939(p2, S.x, S.y, S.z)){ d2.locked = false; d2.elev = 1; } }
  if(!d1.open && !d2.open){
    d1.locked = true; d2.locked = true;
    if(d1.openstate === 0 && d2.openstate === 0){
      const dirn = state < 0 ? -1 : 1, from = dirn < 0 ? p1 : p2, to = dirn < 0 ? p2 : p1, dA = dirn < 0 ? d1 : d2, dB = dirn < 0 ? d2 : d1;
      state += dirn*F;
      let inside = false;
      if(_near939(from, S.x, S.y, S.z)){
        inside = true;
        if(!ev.h || !ev.h.playing) ev.h = Eng.audio.play('SFX/General/Elevator/Moving.ogg', { vol:1 });
        S.CameraShake = sinD(Math.abs(state)/3.0)*0.3;
      }
      if(Math.abs(state) > 500){
        dA.locked = true; dB.locked = false; state = 0;
        const mv = (x, y, z) => [to[0] + Math.max(Math.min(x - from[0], lim), -lim), 0.1*F + to[1] + (y - from[1]), to[2] + Math.max(Math.min(z - from[2], lim), -lim)];
        if(inside){
          const q = mv(S.x, S.y, S.z); S.x = q[0]; S.y = q[1]; S.z = q[2]; S.DropSpeed = 0;
          play2('SFX/Door/ElevatorOpen' + rand(1,3) + '.ogg', dB.x, dB.y + 0.6, dB.z, 10, 1);
        }
        for(const it of items){ if(it.picked || !_near939(from, it.x, it.y, it.z)) continue; const q = mv(it.x, it.y, it.z); it.x = q[0]; it.y = q[1]; it.z = q[2]; it.vy = 0; }
        useDoor(dB, false, !inside); dA.open = false;
        play2('SFX/General/Elevator/Beep.ogg', from[0], from[1], from[2], 4.0, 1);
      }
    }
  }
  return state;
}
function _lever939(i, p){
  const L = E939.lev[i];
  return rayHit(p, 0.12, 1.0);
}
function update939(){
  S.PSV = curve(0.0, S.PSV || 0, 5.0);
  const R = E939.R; if(!R || S.KillTimer < 0 || !E939.loaded) return;
  const k = E939.k, dx = S.x - R.wx, dz = S.z - R.wz, under = S.y < -4600*k;
  const active = (Math.abs(dx) < 4.5 && Math.abs(dz) < 4.5) || (under && Math.abs(dx) < 34 && Math.abs(dz) < 34);
  if(!active){ E939.inited = false; for(const n of E939.dogs) n.state = 66; if(E939.music){ E939.music.stop(); E939.music = null; } return; }
  const D = _doors939(); if(!D[0] || !D[1] || !D[2] || !D[3]) return;
  const P = (lx, ly, lz) => _loc939(lx, ly, lz);
  E939.ev[0].s = updateElevator939(E939.ev[0].s, D[0], D[1], P(0, 240, 752), P(5840, -5392, 1360), E939.ev[0]);
  E939.ev[1].s = updateElevator939(E939.ev[1].s, D[2], D[3], P(608, 240, -624), P(-456, -5392, -1136), E939.ev[1]);
  if(!under){ E939.inited = false; for(const n of E939.dogs) n.state = 66; if(E939.music){ E939.music.stop(); E939.music = null; } return; }
  if(!E939.music) E939.music = Eng.audio.play('SFX/Music/Room3Storage.ogg', { loop:true, vol:0.6 });
  if(E939.mdl.length < 3) return;
  if(!E939.inited){ _spawnDogs939(); E939.inited = true; }
  // levers open the heavy door
  const lp = [P(3101, -5461, 6568), P(1209, -5461, 3164)], d4 = D[4];
  for(let i = 0; i < 2; i++){
    const L = E939.lev[i], want = d4 && d4.open ? 80 : -80;
    if(!d4.open && _lever939(i, lp[i])){ handWants1048 = true; if(mouseHit1 || hit.KeyE){ mouseHit1 = false; d4.open = true; play2('SFX/Interact/LeverFlip.ogg', lp[i][0], lp[i][1], lp[i][2], 10, 1); play2('SFX/Door/Door2Open1_dist.ogg', d4.x, d4.y + 0.6, d4.z, 60, 1); } }
    L.pitch = curve(d4 && d4.open ? 80 : -80, L.pitch, 6);
  }
  S.FallPickDist = 0;
  for(const n of E939.dogs){ n.ign = false; _dog939(n); }
  if(S.y < -6400*k && !(S.FallTimer < 0) && S.KillTimer >= 0){ S.DeathMSG = ''; Eng.audio.play('SFX/Room/PocketDimension/Impact.ogg', { vol:1 }); S.KillTimer = -1.0; }
}
function push939(list){
  const R = E939.R; if(!R || !E939.loaded) return;
  const k = E939.k;
  if(E939.leverBase && Math.abs(S.x - R.wx) < 34 && Math.abs(S.z - R.wz) < 34 && S.y < -4600*k){
    const lp = [_loc939(3101, -5461, 6568), _loc939(1209, -5461, 3164)], s = 0.04;
    lp.forEach((p, i) => {
      list.push({ mdl:E939.leverBase, M:Eng.mat.trs(p, R.angle, 0, 0, [s,s,s]), amb:0.5, dir:0.5 });
      list.push({ mdl:E939.leverHandle, M:Eng.mat.trs(p, R.angle + 180, E939.lev[i].pitch, 0, [s,s,s]), amb:0.5, dir:0.5 });
    });
  }
  for(const n of E939.dogs){
    if(n.state >= 66 || !n.mdl || Math.hypot(n.x - S.x, n.z - S.z) > 30) continue;
    n.mdl.setFrame(Math.round(n.frame));
    list.push({ mdl:n.mdl, M:Eng.mat.trs([n.x, _gy939(n), n.z], n.yaw, -90, 0, [n.s, n.s, n.s]), amb:0.6, dir:0.4 });
  }
}

/* SCP-173 intro sequence (Case "173" of UpdateEvents.bb 346-1420, FillRoom "173" in MapSystem.bb, NPCtypeGuard/NPCtypeD/NPCtype173 in NPCs.bb).
   You wake up in a Class-D cell, are escorted by two guards through the corridors to SCP-173's chamber, watch it kill two Class-D and a guard
   when the lights fail, and are dropped into the start room with SCP-173 hunting you.
   Simplifications: the guards follow the waypoint graph of the intro room (A*), but cell gas, security cameras, the scientists behind the
   glass and the second escort team are not ported. */
const IK = 8/2048;
const INTRO_WP = [];
const INTRO = { on:false, free:false, loaded:false, loading:false, R:null, mdl:{}, N:[], adj:null, ph:0, t3:0, es:0, imp:0, st2:0, statue:true, pa:null, ovl:null, lb:0, music:null, doorsC:null, ch:null, n173:null };
const IS = 'SFX/Room/Intro/';
const INTRO_SFX = [
  ...['173Chamber','173Vent','Bang1','Bang2','Bang3','Horror','Light1','Light2','Light3','See173'].map(n => IS + n + '.ogg'),
  ...['BeforeDoorOpen','CellGas1','CellGas2','Escort1','Escort2','EscortDone1','EscortDone2','EscortDone3','EscortDone4','EscortDone5','EscortKill1','EscortKill2','EscortPissedOff1','EscortPissedOff2','EscortRefuse1','EscortRefuse2','EscortRun','EscortTerminated','ExitCell','ExitCellRefuse1','ExitCellRefuse2','OhAndByTheWay'].map(n => IS + 'Guard/Ulgrin/' + n + '.ogg'),
  ...[1,2,3,4,5].flatMap(i => ['a','b'].map(c => IS + 'Guard/Conversation' + i + c + '.ogg')), ...[1,2,3,4,5].map(i => IS + 'Guard/Music' + i + '.ogg'), IS + 'Guard/PlayerEscape.ogg',
  ...['Alert1','Alert2','OhSh','WTF1','WTF2'].map(n => IS + 'Guard/Balcony/' + n + '.ogg'),
  IS + 'Scientist/Conversation.ogg', ...['Approach173','EnterChamber','Problem','Refuse1','Refuse2','Refuse3'].map(n => IS + 'Scientist/Franklin/' + n + '.ogg'),
  ...['Breen','DontLikeThis','Gasp'].map(n => IS + 'ClassD/' + n + '.ogg'),
  IS + 'PA/on.ogg', IS + 'PA/off.ogg', ...[1,2,3,4,5,6].map(i => IS + 'PA/scripted/scripted' + i + '.ogg'), ...[1,2].map(i => IS + 'PA/1/attention' + i + '.ogg'),
  ...[0,1,2,3,4,5].flatMap(i => ['crew','security'].map(n => IS + 'PA/2/' + n + i + '.ogg')), ...Array.from({length:20}, (_, i) => IS + 'PA/2/scientist' + i + '.ogg'),
  IS + 'PA/3/callonline.ogg', IS + 'PA/3/report0.ogg', IS + 'PA/3/report1.ogg', ...[1,2,3,4,5,6,7,8,9].map(i => IS + 'PA/numbers/' + i + '.ogg'),
  ...[0,1,2,3,4,5,6].map(i => IS + 'PA/4/crew' + i + '.ogg'), ...[0,1,2,3,4,5].map(i => IS + 'PA/4/security' + i + '.ogg'), ...[0,1,2,3,4,5,6,7].map(i => IS + 'PA/4/scientist' + i + '.ogg'),
  ...[0,1,2,3,4,5,6].map(i => IS + 'PA/5/crew' + i + '.ogg'), ...[0,1,2].map(i => IS + 'PA/5/security' + i + '.ogg'), IS + 'PA/5/scientist0.ogg',
  ...[1,2,3].map(i => 'SFX/SCP/173/NeckSnap' + i + '.ogg'), 'SFX/SCP/173/StoneDrag.ogg', 'SFX/Music/Intro.ogg',
];

function addIntroRoom(){
  INTRO.on = false; INTRO.R = null; INTRO_WP.length = 0;
  if(!(window.__intro || /[?&]intro=1/.test(location.search))) return;
  let maxZ = -1e9; for(const R of MAP.rooms) maxZ = Math.max(maxZ, R.wz);
  const R = { sp:'intro173', tpl:'intro173', file:'GFX/map/173bright_opt.rmesh', wx:34, wz:maxZ + 4 + 12 + 2272*IK, angle:0, intro:true, shape:'R1', open:[0,0,0,0] };
  MAP.rooms.push(R); INTRO.R = R; INTRO.on = true;
}
const _iw = (lx, lz) => [INTRO.R.wx + lx*IK, INTRO.R.wz + lz*IK];
const _ianim = (n, start, quit, speed, loop = true) => {      // Main.bb AnimateNPC
  let t;
  if(speed > 0){ t = Math.max(Math.min(n.frame + speed*F, quit), start); if(loop && t >= quit) t = start; }
  else { if(start < quit){ const q = start; start = quit; quit = q; } if(loop){ t = n.frame + speed*F; if(t < quit) t = start; else if(t > start) t = quit; } else t = Math.max(Math.min(n.frame + speed*F, start), quit); }
  n.frame = t;
};
function _ivoice(n, file, range = 12){ if(n.snd && n.snd.playing){ try{ n.snd.stop(); }catch(_){} } n.snd = play2(IS + file, n.x, n.y + 1.2, n.z, range, 1) || Eng.audio.play(IS + file, { vol:0.01 }); return n.snd; }
const _ibusy = (n) => !!(n.snd && n.snd.playing);
function _idoor(i, st){                                        // UseDoor on a locked door: unlock, use, relock
  const d = DOORS.find(q => q.tag === 'intro173:' + i); if(!d) return;
  const l = d.locked; d.locked = false; if(st === undefined || d.open !== st) useDoor(d, false); d.locked = l;
}
const _idoorOf = (i) => DOORS.find(q => q.tag === 'intro173:' + i);

async function loadIntro(){
  if(INTRO.loaded || INTRO.loading) return INTRO.p; INTRO.loading = true;
  const A = (p, t) => loadAnimB3D(p, ['GFX/npcs'], t);
  try{
    console.log('PAGE intro load start'); INTRO.mdl.g = []; for(let i = 0; i < 5; i++) INTRO.mdl.g.push(await A('GFX/npcs/guard.b3d'));
    INTRO.mdl.d = [await A('GFX/npcs/classd.b3d'), await A('GFX/npcs/classd.b3d', 'classd2.jpg'), await A('GFX/npcs/classd.b3d', 'scientist2.jpg'), await A('GFX/npcs/classd.b3d', 'scientist.jpg')];
    INTRO.mdl.s173 = await Eng.loadModel('GFX/npcs/173_2.b3d', ['GFX/npcs']);
    INTRO.mdl.statue = await Eng.loadModel('GFX/map/173_2.b3d', ['GFX/map']);
    INTRO.mdl.labels = await Eng.loadModel('GFX/map/intro_labels.b3d', ['GFX/map']);
  }catch(e){ console.log('PAGE intro assets ' + e + ' ' + (e && e.stack)); }
  console.log('PAGE intro models ok');
  try{ Eng.audio.init(); Promise.all(INTRO_SFX.map(p => Eng.audio.load(p))).catch(()=>{}); }catch(e){}
  console.log('PAGE intro loaded'); INTRO.loaded = true; INTRO.loading = false;
}

/* ---- waypoint graph (rmesh waypoints; edges = line of sight, doors ignored) + Dijkstra */
function _igraph(){
  const W = INTRO_WP, adj = W.map(() => []), saved = Eng.boxes.map(b => b.on); Eng.boxes.forEach(b => b.on = false);
  for(let i = 0; i < W.length; i++) for(let j = i + 1; j < W.length; j++){
    const a = W[i], b = W[j], d = Math.hypot(a[0]-b[0], a[2]-b[2]); if(d > 45) continue;
    if(Eng.segClear(a[0], a[1] + 0.6, a[2], b[0], b[1] + 0.6, b[2])){ adj[i].push([j, d]); adj[j].push([i, d]); }
  }
  Eng.boxes.forEach((b, i) => b.on = saved[i]); INTRO.adj = adj;
}
function _ipath(x, z, tx, tz){
  if(!INTRO.adj) _igraph();
  const W = INTRO_WP, n = W.length, adj = INTRO.adj.map(a => a.slice());
  const vis = (px, pz) => { const r = []; W.forEach((w, i) => { const d = Math.hypot(w[0]-px, w[2]-pz); if(d < 45 && Eng.segClear(px, w[1] + 0.6, pz, w[0], w[1] + 0.6, w[2])) r.push([i, d]); }); return r; };
  const dist = new Array(n + 1).fill(1e9), prev = new Array(n + 1).fill(-1), done = new Array(n + 1).fill(false);
  for(const [i, d] of vis(x, z)) dist[i] = d;
  const tv = vis(tx, tz), T = n;                                      // virtual target node
  for(const [i, d] of tv) adj[i].push([T, d]);
  for(;;){
    let u = -1; for(let i = 0; i <= n; i++) if(!done[i] && dist[i] < 1e9 && (u < 0 || dist[i] < dist[u])) u = i;
    if(u < 0 || u === T) break; done[u] = true;
    for(const [v, d] of adj[u] || []) if(dist[u] + d < dist[v]){ dist[v] = dist[u] + d; prev[v] = u; }
  }
  const out = [[tx, tz]]; if(dist[T] >= 1e9) return out;
  for(let u = prev[T]; u >= 0; u = prev[u]) out.unshift([W[u][0], W[u][2]]);
  return out;
}

/* ---- NPCs */
function _imk(kind, lx, lz, yaw, mdl, o = {}){
  const p = _iw(lx, lz), g = Eng.groundAt(p[0], (o.y0 !== undefined ? o.y0 : 1.0), p[1], 4);
  const n = Object.assign({ kind, x:p[0], z:p[1], y:g ? g.y : 0, yaw, frame:kind === 'g' ? 77 : 210, state:0, curr:0, speed:kind === 'g' ? 0.02 : 0.02, path:null, pi:0, snd:null, mdl, s:kind === 'g' ? 0.116 : (mdl ? 0.5/_meshW(mdl) : 1), vis:true }, o);
  INTRO.N.push(n); return n;
}
function _istep(n, tx, tz, spd){ const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz); if(d < 1e-5) return 0; const m = Math.min(spd*F, d); n.x += dx/d*m; n.z += dz/d*m; return d; }
function _iface(n, tx, tz, s = 15){ n.yaw = curveAngle(Math.atan2(-(tx - n.x), tz - n.z)/RAD, n.yaw, s); }
function _iwalk(n, spd, ra = 10){        // follow n.path; returns true when finished
  if(!n.path || n.pi >= n.path.length){ return true; }
  const t = n.path[n.pi], d = Math.hypot(t[0]-n.x, t[1]-n.z);
  n.curr = curve(spd, n.curr, ra); _iface(n, t[0], t[1], 10); _istep(n, t[0], t[1], n.curr);
  if(d < 0.25) n.pi++;
  return n.pi >= n.path.length;
}
function _iAnimNPC(n){        // idle/walk animation by state (guard: NPCs.bb Case 9/10; Class-D: NPCs.bb Case 0/1)
  if(n.anim === 'free') return;
  const moving = n.curr > 0.004 && n.mv;
  if(n.kind === 'g'){
    if(n.anim === 'aim'){ if(n.frame < 345 || n.frame > 357){ if(n.frame < 302 || n.frame > 344) n.frame = 345; } if(n.frame >= 345){ _ianim(n, 345, 357, 0.2, false); if(n.frame >= 356) n.frame = 302; } else _ianim(n, 302, 344, 0.35, true); }
    else if(moving){ if(n.frame < 1 || n.frame > 38) n.frame = 1; _ianim(n, 1, 38, n.curr*40, true); }
    else if(n.frame < 77 || n.frame > 201) n.frame = 77; else _ianim(n, 77, 201, 0.2, true);
  } else {
    if(n.anim === 'dead'){ _ianim(n, 0, 19, 0.2, false); return; }
    if(moving){ if(n.frame < 236 || n.frame > 260) n.frame = 236; _ianim(n, 236, 260, n.curr*18, true); }
    else if(n.frame < 210 || n.frame > 235) n.frame = 210; else _ianim(n, 210, 235, 0.1, true);
  }
}
function _igy(n){ const g = Eng.groundAt(n.x, n.y + 0.5, n.z, 2); if(g) n.y = g.y; return n.y; }

/* ---- SCP-173 (NPCs.bb NPCtype173): moves only when you cannot see it */
function _iseen(n){
  const dx = n.x - S.x, dy = n.y + 0.5 - S.camY, dz = n.z - S.z, d = Math.hypot(dx, dy, dz) || 1;
  const cp = cosD(S.pitch), vx = -sinD(S.yaw)*cp, vy = -sinD(S.pitch), vz = cosD(S.yaw)*cp;
  return (dx*vx + dy*vy + dz*vz)/d > 0.52;
}
function _i173(n){
  n.gy = _igy(n);
  const dist = Math.hypot(S.x - n.x, S.z - n.z);
  if(n.idle) return;
  let move = true, vis = false;
  if(dist < 15){
    if(dist < 10 && Eng.segClear(S.x, S.camY, S.z, n.x, n.y + 0.5, n.z)){ vis = true; n.ex = S.x; n.ez = S.z; }
    if((S.BlinkTimer < -16 || S.BlinkTimer > -6) && _iseen(n)) move = false;
  }
  if(!move){
    S.BlurVolume = Math.max(Math.max(Math.min((4.0 - dist)/6.0, 0.9), 0.1), S.BlurVolume);
    n.drag = Math.max(0, (n.drag||0) - F/20); n.dragH && n.dragH.gain && (n.dragH.gain.gain.value = Math.min(n.drag, 1)*0.6);
    return;
  }
  if(!vis && n.roam && !n.ex && dist < 60){ n.ex = S.x; n.ez = S.z; }
  const dx = (vis ? S.x : (n.ex || n.x)) - n.x, dz = (vis ? S.z : (n.ez || n.z)) - n.z, d = Math.hypot(dx, dz);
  if(vis && dist < 0.65){
    if(S.KillTimer >= 0 && !S.GodMode){
      S.DeathMSG = !INTRO.R || INTRO.ph < 90 && INTRO.on === false ? 'Subject D-9341. Cause of death: Fatal cervical fracture. Assumed to be attacked by SCP-173.' : 'Subject D-9341. Cause of death: Fatal cervical fracture. According to Security Chief Franklin who was present at SCP-173\'s containment chamber during the breach, the subject was killed by SCP-173 as soon as the disruptions in the electrical network started.';
      n.idle = true; Eng.audio.play('SFX/SCP/173/NeckSnap' + rand(1,3) + '.ogg', { vol:1 }); S.yaw += (rand(0,1) ? 1 : -1)*rand(80,100); kill();
    }
    return;
  }
  if(n.roam){
    n.stuckT = (n.stuckT || 0) + F; const mvd = Math.hypot(n.x - (n.px || n.x), n.z - (n.pz || n.z));
    if(n.stuckT > 70*3){ if(mvd < 0.4 || dist > 45){ _i173tele(n); } n.px = n.x; n.pz = n.z; n.stuckT = 0; }
  }
  if(d > 0.3){
    n.yaw = Math.atan2(-dx, dz)/RAD;
    const pos = [n.x, n.y + 0.4, n.z], sp = n.speed*F; Eng.moveCollider(pos, -sinD(n.yaw)*sp, 0, cosD(n.yaw)*sp, 0.23, 0.23); n.x = pos[0]; n.z = pos[2];
    n.drag = Math.min((n.drag||0) + F/10, 1);
    if(!n.dragH || !n.dragH.playing) n.dragH = Eng.audio.play('SFX/SCP/173/StoneDrag.ogg', { vol:0.0, loop:true });
    if(n.dragH && n.dragH.gain) n.dragH.gain.gain.value = Math.max(0, 1 - dist/12)*0.7;
  } else { n.ex = 0; n.ez = 0; }
}

/* ---- overlays (white flash on waking up, light flicker) */
function _iov(){
  if(INTRO.ovl) return INTRO.ovl; const st = document.getElementById('stage') || document.body;
  const mk = (bg) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:6;opacity:0;background:' + bg; st.appendChild(d); return d; };
  INTRO.ovl = { w:mk('#fff'), k:mk('#000') };
  const b = document.createElement('div'); b.textContent = 'SKIP INTRO'; b.style.cssText = 'position:absolute;right:12px;bottom:12px;z-index:60;padding:8px 14px;border:1px solid #888;background:rgba(0,0,0,.6);color:#ccc;font:14px Courier New,monospace;cursor:pointer;user-select:none';
  const go = (e) => { e.preventDefault(); e.stopPropagation(); introSkip(); }; b.addEventListener('click', go); b.addEventListener('touchend', go);
  st.appendChild(b); INTRO.skipBtn = b; return INTRO.ovl;
}
function _ilookAt(x, y, z, s = 40){
  const dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz) || 1;
  S.yaw = curveAngle(Math.atan2(-dx, dz)/RAD, S.yaw, s); S.pitch = curveAngle(Math.atan2(S.camY - y, d)/RAD, S.pitch, s);
}

/* ---- init (called after resetState) */
function initIntro(){
  const I = INTRO; I.at = 0; I.auto = false; if(I.n173 && !I.R) I.n173.hide = true;
  for(const n of I.N) if(n.snd){ try{ n.snd.stop(); }catch(_){} }
  if(I.music){ try{ I.music.stop(); }catch(_){} I.music = null; }
  if(I.ch){ try{ I.ch.stop(); }catch(_){} I.ch = null; }
  I.N = []; I.adj = null; I.ph = 0; I.t3 = 1; I.es = 0; I.imp = 0; I.st2 = 0; I.statue = true; I.pa = null; I.lb = 0; I.free = false; I.n173 = null; I.inited = false;
  I.invMsg = false; I.leafGiven = false; I.read = 0; I.wait = 0; I.exited = false; I.bsnd = false; I.gas = 0; I.noGas = false; I.gasClosed = false; I.obw = false; I.ranMsg = false; I.paStarted = false; I.paDone = false; I.doc = false; I.shot = 0;
  if(!I.R){
    I.on = false; I.free = true;
    I.n173 = { kind:'173', x:12.95, y:0, z:9.3, yaw:0, speed:0.38, idle:false, state:0, vis:true, hide:false, roam:true };
    // like the original: 173 starts in some room well away from the start room, then hunts you
    const rs = (typeof MAP !== 'undefined' && MAP.rooms ? MAP.rooms : []).filter(q => !q.intro && Math.hypot(q.wx - S.x, q.wz - S.z) > 28 && Math.hypot(q.wx - S.x, q.wz - S.z) < 90);
    for(let i = 0; i < 30 && rs.length; i++){
      const q = rs[Math.floor(Math.random()*rs.length)], g = Eng.groundAt(q.wx, (q.wy || 0) + 4.0, q.wz, 8);
      if(g){ I.n173.x = q.wx; I.n173.z = q.wz; I.n173.y = g.y; I.n173.hunt = false; break; }
    }
  }
  INTRO.p = loadIntro();
}
function _iboot(){        // first frame the assets are in: create everything the event creates at EventState 0
  const I = INTRO, R = I.R; I.inited = true;
  if(typeof ROOM !== 'undefined' && ROOM){ for(const q of [...(ROOM.opaque||[]), ...(ROOM.alpha||[])]) if(q.cx === R.wx && q.cz === R.wz) q.cr = 80; }
  _igraph();
  const g = INTRO.mdl.g, d = INTRO.mdl.d;
  I.g3 = _imk('g', -4096 + rand(-30, 30)*(2048/8)*0.01, 880, 0, g[0], { y0:1 }); I.g3.yaw = 0;
  I.g4 = _imk('g', -3840, 768, 135, g[1]); I.g5 = _imk('g', -8288, 1096, 180, g[2]);
  I.g3.yaw = 180; I.g4.yaw = 135 + 180; I.g5.yaw = 0;
  I.sci = _imk('d', -3712, -2208, 0, d[2], { vis:false }); I.sci.y -= 0.3;
  I.sci7 = _imk('d', -3361, -2165, 180, d[3]); I.sci7.y = -315*IK;
  I.cellC = _iw(-4096, 192);
  I.pl = _iw(-4096, 192);
  S.x = I.pl[0]; S.z = I.pl[1]; S.y = 0.302; S.camY = 0.9; S.DropSpeed = 0;
  const lp = _iw(-(2914 + 1024), 40), leaf = spawnItem('leaflet', lp[0], 170*IK, lp[1]); I.leaf = leaf;
  I.g5.snd = null; I.g5.music = Eng.audio.play(IS + 'Guard/Music' + rand(1,5) + '.ogg', { vol:0, loop:true });
  I.n173 = { kind:'173', x:0, y:0, z:0, yaw:0, speed:0.38, idle:true, state:0, vis:true };
  const p5 = _iw(1472, 912); I.n173.x = p5[0]; I.n173.z = p5[1]; I.n173.y = (Eng.groundAt(p5[0], 2, p5[1], 4) || { y:0 }).y;
  // the 173 statue is the room's own mesh until the player arrives; the live SCP-173 sits at the same place and is hidden until then
  I.n173.hide = true;
  Eng.audio.play(IS + 'Light2.ogg', { vol:1 }); S.BlurTimer = 500;
  try{ I.music = Eng.audio.play('SFX/Music/Intro.ogg', { vol:0.5, loop:true }); }catch(_){}
}

/* ---- update */
function updateIntro(){
  const I = INTRO;
  if(!I.on && !I.auto && (!I.n173 || I.n173.hide) && S.KillTimer >= 0){ I.at = (I.at || 0) + F; if(I.at > 70*120){ I.auto = true; spawn173Free(); } }
  if(I.free){ if(I.n173) _i173(I.n173); _inpcAnim(); return; }
  if(!I.on || !I.loaded || !I.R) return;
  if(!I.inited){ if(S.KillTimer < 0) return; _iboot(); }
  const ov = _iov(), R = I.R;
  I.lb = Math.max(0, I.lb - F/25); ov.k.style.opacity = I.lb > 0 ? String(rnd(0.3, 1)*Math.min(I.lb*3, 1)) : '0';
  if(S.KillTimer < 0){
    if(!I.dead){ I.dead = true; if(I.ph >= 3 && I.ph <= 6 && I.shot){ _ivoice(I.g3, 'Guard/Ulgrin/EscortTerminated.ogg', 30); } if(I.music){ try{ I.music.stop(); }catch(_){} I.music = null; } }
    _inpcAnim(); return;
  }
  I.dead = false;
  S.PSV = Math.max(S.PSV || 0, 0);
  const g3 = I.g3, g4 = I.g4, g5 = I.g5, doorP = _iw(-1008, -688);
  switch(I.ph){
    /* ---- 0: waking up in the cell (cinematic) */
    case 0: {
      I.t3 += I.t3 < 3 ? F/100 : F/30;
      const t = I.t3, k = IK;
      if(t < 14){
        S.pitch = 0;
        const a = Math.min(Math.max((t - 3)/5, 0), 1), b = Math.max((t - 10)/4, 0);
        let x = R.wx + (-(3224 + 1024))*k, y = 136*k, z = R.wz + 8*k;
        x += (R.wx + (-(3048 + 1024))*k - x)*Math.min(b, 1);
        y = t < 10 ? y + 0.2*a : (y + 0.2) + (0.302 + 0.6 - (y + 0.2))*Math.min(b, 1);
        z += (R.wz + 104*k - z)*a;
        S.x = x; S.z = z; S.y = 0.302; S.camY = y; S.DropSpeed = 0; S.CurrSpeed = 0;
        S.pitch = -70 + 70*a + sinD(t*12.857)*5; S.yaw = -60*Math.min(b, 1); S.roll = sinD(t*25.7)*8;
        ov.w.style.opacity = String(Math.max(0, 0.9 - t/2)); S.BlinkTimer = Math.max(S.BlinkTimer, 0);
      } else {
        ov.w.style.opacity = '0'; S.roll = 0; S.pitch = 0; I.ph = 1; I.t3 = 15; I.wait = 0;
        setMsg('Pick up the paper on the desk.', TICKS*7);
      }
      break;
    }
    /* ---- 1: in the cell until the leaflet was read */
    case 1: {
      I.wait += F;
      if(!I.leafGiven && I.leaf && (mouseHit1 || hit.KeyE) && Math.hypot(S.x - I.leaf.x, S.z - I.leaf.z) < 2.6 && !Inventory.includes(I.leaf)){ I.leafGiven = true; try{ pickItem(I.leaf); }catch(e){} }
      if(!I.leafGiven && I.wait > 70*10 && I.leaf && !Inventory.some(Boolean)){ I.leafGiven = true; try{ pickItem(I.leaf); setMsg('You picked up the leaflet. Open the inventory and use it.', TICKS*6); }catch(e){} }
      if(!I.invMsg && Inventory.some(Boolean)){ setMsg('Press TAB to open the inventory.', TICKS*7); I.invMsg = true; }
      if(S.SelectedItem) I.read += F/5;
      if(I.read > 110 || I.wait > 70*40){ I.ph = 2; I.t3 = 150; }
      break;
    }
    /* ---- 2: the guard opens the cell (EventState3 150..700) */
    case 2: {
      const inside = Math.hypot(S.x - I.cellC[0], S.z - I.cellC[1]) <= 1.5;
      if(!I.bsnd){ _ivoice(g3, 'Guard/Ulgrin/BeforeDoorOpen.ogg'); I.bsnd = true; }
      else if(!I.exited){
        if(!_ibusy(g3)){
          _ivoice(g3, 'Guard/Ulgrin/ExitCell.ogg'); I.exited = true; _idoor(SP_DATA.intro173.cell, true);
        }
      } else {
        I.t3 = Math.min(I.t3 + F/4, 699);
        if(!inside){
          if(I.t3 > 250){
            _ivoice(g3, 'Guard/Ulgrin/Escort' + rand(1,2) + '.ogg');
            const tx = _iw(-320, -704); g3.path = _ipath(g3.x, g3.z, tx[0], tx[1]); g3.pi = 0; g4.path = _ipath(g4.x, g4.z, tx[0], tx[1]); g4.pi = 0;
            I.ph = 3; I.t3 = 710; I.imp = 0; I.st2 = 0;
          }
        } else {
          const prev = I.t3 - F/4;
          if(prev < 350 && I.t3 >= 350) _ivoice(g3, 'Guard/Ulgrin/ExitCellRefuse' + rand(1,2) + '.ogg');
          else if(prev < 550 && I.t3 >= 550) _ivoice(g3, 'Guard/Ulgrin/CellGas' + rand(1,2) + '.ogg');
          else if(I.t3 > 630 && !I.noGas){
            if(!I.gasClosed){ I.gasClosed = true; _idoor(SP_DATA.intro173.cell, false); }
            S.EyeIrritation = Math.max(S.EyeIrritation + F*4, 1.0); I.gas += F;
            const lim = R.wz + 490*IK; if(S.z > lim) S.z = lim;
            if(I.gas > 70*14){ I.noGas = true; _idoor(SP_DATA.intro173.cell, true); }
          }
        }
      }
      g3.anim = null; break;
    }
    /* ---- 3: escort through the corridors (EventState3 710..900) */
    case 3: {
      const d3 = Math.hypot(S.x - g3.x, S.z - g3.z), d4 = Math.hypot(S.x - g4.x, S.z - g4.z);
      // PA announcements once past the first corridor
      if(!I.paStarted && S.x < R.wx - 5376*IK){
        I.paStarted = true; const q = ['on.ogg'];
        if(rand(1,3) === 1) q.push('scripted/scripted' + rand(1,5) + '.ogg', 'off.ogg');
        else {
          q.push('1/attention' + rand(1,2) + '.ogg'); const who = ['crew','scientist','security'][rand(0,2)];
          q.push('2/' + who + (who === 'scientist' ? rand(0,19) : rand(0,5)) + '.ogg');
          if(rand(1,2) === 1 && who === 'scientist'){ q.push('3/callonline.ogg', 'numbers/' + rand(1,9) + '.ogg'); if(rand(1,2) === 1) q.push('numbers/' + rand(1,9) + '.ogg'); }
          else { q.push('3/report' + rand(0,1) + '.ogg'); if(who === 'crew'){ q.push('4/crew' + rand(0,6) + '.ogg'); if(rand(1,2) === 1) q.push('5/crew' + rand(0,6) + '.ogg'); } else if(who === 'scientist'){ q.push('4/scientist' + rand(0,7) + '.ogg'); if(rand(1,2) === 1) q.push('5/scientist0.ogg'); } else { q.push('4/security' + rand(0,5) + '.ogg'); if(rand(1,2) === 1) q.push('5/security' + rand(1,2) + '.ogg'); } }
          q.push('off.ogg');
        }
        I.pa = { q, h:null };
      }
      if(I.pa){
        if(!I.pa.h || !I.pa.h.playing){
          if(I.pa.q.length) I.pa.h = Eng.audio.play(IS + 'PA/' + I.pa.q.shift(), { vol:0.75 });
          else { I.pa = null; I.paDone = true; const c = rand(1,5); _ivoice(g3, 'Guard/Conversation' + c + 'a.ogg'); _ivoice(g4, 'Guard/Conversation' + c + 'b.ogg'); }
        }
      }
      // guard 3 leads, but only while you keep up (EventState3 710..900 block of the event)
      if(d3 < 4.0){ g3.mv = true; if(_iwalk(g3, 0.018)) g3.mv = false; I.imp = Math.max(I.imp - F, 0); }
      else {
        g3.mv = false; g3.curr = curve(0, g3.curr, 5); _iface(g3, S.x, S.z, 20); I.imp += F;
        if(d3 > 5.5 && !I.ranMsg){ _ivoice(g3, 'Guard/Ulgrin/EscortRun.ogg'); I.ranMsg = true; }
        if(I.imp >= 70*8){
          I.imp = 0;
          if(I.st2 < 2){ _ivoice(g3, 'Guard/Ulgrin/EscortRefuse' + rand(1,2) + '.ogg'); I.st2 = 3; }
          else if(I.st2 === 3){ _ivoice(g3, 'Guard/Ulgrin/EscortPissedOff' + rand(1,2) + '.ogg'); I.st2 = 4; }
          else if(I.st2 === 4){ _ivoice(g3, 'Guard/Ulgrin/EscortKill' + rand(1,2) + '.ogg'); I.st2 = 5; I.imp = 70*5.5; }
          else if(I.st2 === 5){ g3.anim = 'aim'; I.shot = 1; }
        }
      }
      if(I.st2 === 5){ g3.anim = 'aim'; I.shot2 = (I.shot2||0) + F; if(I.shot2 > 70*2.5 && S.KillTimer >= 0){ S.DeathMSG = 'Subject D-9341. Cause of death: Gunshot wound to the head. The surveillance tapes confirm that the subject was terminated by Agent Ulgrin shortly after the site lockdown was initiated.'; sfx.shot(); kill(); } }
      else g3.anim = null;
      // guard 4 stays close behind
      g4.mv = false; g4.anim = null;
      if(d4 > 1.8 && Math.hypot(g3.x - S.x, g3.z - S.z) < Math.hypot(g3.x - g4.x, g3.z - g4.z) + 0.5){
        g4.mv = true; g4.curr = curve(0.018, g4.curr, 10); _iface(g4, S.x, S.z, 10);
        const pos = [g4.x, g4.y + 0.3, g4.z]; Eng.moveCollider(pos, -sinD(g4.yaw)*g4.curr*F, 0, cosD(g4.yaw)*g4.curr*F, 0.2, 0.2); g4.x = pos[0]; g4.z = pos[2];
      } else { g4.curr = curve(0, g4.curr, 5); _iface(g4, S.x, S.z, 20); }
      // guard 5 (the one listening to music) shoots anybody who walks past him alone
      if(g5){
        const d5 = Math.hypot(S.x - g5.x, S.z - g5.z);
        if(g5.music && g5.music.gain) g5.music.gain.gain.value = Math.max(0, 1 - d5/8)*0.5;
        if(!g5.alert && Math.hypot(g3.x - g5.x, g3.z - g5.z) > 5 && Math.hypot(g4.x - g5.x, g4.z - g5.z) > 5 && d5 < 3.5){
          g5.alert = true; g5.rel = 70*3; if(g5.music){ try{ g5.music.stop(); }catch(_){} g5.music = null; }
          Eng.audio.play(IS + 'Guard/PlayerEscape.ogg', { vol:1 });
        }
        if(g5.alert){ g5.anim = 'aim'; _iface(g5, S.x, S.z, 8); g5.rel -= F; if(g5.rel <= 0 && S.KillTimer >= 0){ S.DeathMSG = 'Subject D-9341. Cause of death: Gunshot wound to the head. The surveillance tapes confirm that the subject was terminated by a guard while attempting to escape.'; sfx.shot(); kill(); } }
      }
      // the Class-D with the headphones behind the glass
      const s7 = I.sci7; if(s7){ const d7 = Math.hypot(S.x - s7.x, S.z - s7.z); if(d7 < 14 && (!s7.snd || !s7.snd.playing)) s7.snd = Eng.audio.play(IS + 'Scientist/Conversation.ogg', { vol:Math.max(0, 1 - d7/14)*0.7, loop:true }); if(s7.snd && s7.snd.gain) s7.snd.gain.gain.value = Math.max(0, 1 - d7/14)*0.7; s7.yaw = 180 + sinD(performance.now()/20*1)*3; }
      // arrival at the airlock in front of the chamber
      if(Math.hypot(g3.x - doorP[0], g3.z - doorP[1]) < 4.5 && Math.hypot(S.x - doorP[0], S.z - doorP[1]) < 5.0) _iarrive();
      break;
    }
    /* ---- 4/5: the guard hands over the document and the airlock opens (EventState3 905..910) */
    case 4: {
      _iface(g3, S.x, S.z, 10); g3.mv = false; g3.curr = 0;
      if(!I.obw){ g3.anim = null; if(!_ibusy(g3)){ I.obw = true; _ivoice(g3, 'Guard/Ulgrin/OhAndByTheWay.ogg'); g3.frame = 358; } }
      else {
        g3.anim = 'free'; if(g3.frame <= 481.5) _ianim(g3, 358, 482, 0.4, false); else _ianim(g3, 483, 607, 0.2, true);
        if(Math.hypot(S.x - g3.x, S.z - g3.z) < 1.5 && _iseen(g3)){
          handWants1048 = true;
          if(mouseHit1 || hit.KeyE){
            mouseHit1 = false; const it = spawnItem('doc173', S.x, S.y, S.z); if(it) pickItem(it);
            _idoor(1, true); I.ph = 5; g3.frame = 608;
          }
        }
      }
      break;
    }
    case 5: {
      g3.anim = 'free'; _iface(g3, S.x, S.z, 10);
      if(g3.frame <= 620.5 && !I.pdone) _ianim(g3, 608, 621, 0.4, false); else { I.pdone = true; g3.anim = null; }
      if(Math.hypot(S.x - R.wx, S.z - R.wz) < 4.0){
        _idoor(1, false); I.ph = 6; I.es = 1; I.pdone = false; g3.anim = null; g4.anim = null;
        _idoor(0, true);         // the chamber door opens
        I.ch = null;
      }
      break;
    }
    /* ---- 6..: the chamber (EventState) */
    default: _ichamber(); break;
  }
  if(I.ph >= 6 && I.ph < 20){ const c = _iw(700, 320), dd = Math.hypot(S.x - c[0], S.z - c[1]); if(!I.ch || !I.ch.playing) I.ch = Eng.audio.play(IS + '173Chamber.ogg', { vol:0, loop:true }); if(I.ch && I.ch.gain) I.ch.gain.gain.value = Math.max(0, 1 - dd/6)*0.8; }
  if(I.ph >= 6 && I.n173 && I.n173.hide){ /* statue visible */ }
  if(I.sci && I.sci.vis){ I.sci.mv = false; }
  _inpcAnim();
}
function _inpcAnim(){ for(const n of INTRO.N){ if(n.kind === 'd' && n.anim !== 'free' && n.anim !== 'dead' && n.anim !== 'talk'){ n.mv = n.mv && n.curr > 0.004; } _iAnimNPC(n); } }

function _iarrive(){
  const I = INTRO, R = I.R, mdl = I.mdl;
  I.ph = 4; I.statue = false; I.n173.hide = false; I.n173.idle = true;
  I.g0 = _imk('g', 40, 1072, 180, mdl.g[3], { y0:2.2 }); I.g0.yaw = 0; I.g0.anim = null;
  I.d1 = _imk('d', -80, 526, 0, mdl.d[0]); I.d2 = _imk('d', -128, 320, 0, mdl.d[1]);
  const f = _iw(1472, 912); for(const d of [I.d1, I.d2]) d.yaw = Math.atan2(-(f[0] - d.x), f[1] - d.z)/RAD;
  I.sci.vis = true; { const p = _iw(-1190, 456); I.sci.x = p[0]; I.sci.z = p[1]; I.sci.y = (Eng.groundAt(p[0], 2.5, p[1], 4) || { y:450*IK }).y; I.sci.yaw = 0; I.sci.curr = 0; }
  if(I.g5){ if(I.g5.music){ try{ I.g5.music.stop(); }catch(_){} } I.N.splice(I.N.indexOf(I.g5), 1); I.g5 = null; }
  if(I.sci7){ if(I.sci7.snd){ try{ I.sci7.snd.stop(); }catch(_){} } I.N.splice(I.N.indexOf(I.sci7), 1); I.sci7 = null; }
  _ivoice(I.g3, 'Guard/Ulgrin/EscortDone' + rand(1,5) + '.ogg', 25); I.g3.mv = false; I.g3.path = null; I.g4.mv = false;
  _idoor(2, false);      // the door behind you closes
}
function _ichamber(){
  const I = INTRO, R = I.R, k = IK, sci = I.sci, d1 = I.d1, d2 = I.d2, g0 = I.g0, n173 = I.n173, ph = I.ph;
  const sx = R.wx;
  const flick = (v = 1) => { I.lb = Math.max(I.lb, v); };
  const ci = (n, anim) => { n.anim = anim; };
  if(ph === 6){          // approach: EventState < 10000
    if(!I.seeMsg && !n173.hide && Eng.segClear(S.x, S.camY, S.z, n173.x, n173.y + 0.5, n173.z) && _iseen(n173)){ setMsg('Press SPACE to blink.', TICKS*4); Eng.audio.play(IS + 'See173.ogg', { vol:1 }); I.seeMsg = true; }
    const prev = I.es; I.es = Math.min(I.es + F/3, 5000); const es = I.es;
    if(es >= 130 && prev < 130) _ivoice(sci, 'Scientist/Franklin/EnterChamber.ogg', 40);
    let allIn = false;
    if(es > 230){
      allIn = true;
      [[d1, 1, 660, 526], [d2, 2, 700, 320]].forEach(([d, i, tx, tz]) => {
        const T = _iw(tx, tz);
        if(Math.hypot(T[0] - d.x, T[1] - d.z) > 0.3){
          d.mv = false; if(es > 200 + i*30){ d.mv = true; d.curr = curve(0.016, d.curr, 20); _iface(d, T[0], T[1], 15); _istep(d, T[0], T[1], d.curr); }
          allIn = false;
        } else { d.mv = false; d.curr = curve(0, d.curr, 5); const f = _iw(1472, 912); _iface(d, f[0], f[1], 15); }
      });
      if(S.x < sx + 408*k){
        if(es >= 450 && prev < 450) _ivoice(sci, 'Scientist/Franklin/Refuse1.ogg', 40);
        else if(es >= 650 && prev < 650) _ivoice(sci, 'Scientist/Franklin/Refuse2.ogg', 40);
        else if(es >= 850 && prev < 850){ _idoor(0, false); _ivoice(sci, 'Scientist/Franklin/Refuse3.ogg', 40); }
        else if(es > 1000){
          g0.anim = 'aim'; _iface(g0, S.x, S.z, 8); I.sh = (I.sh || 0) + F;
          if(I.sh > 40 && S.KillTimer >= 0){ I.shot = 1; S.DeathMSG = 'Subject D-9341. Cause of death: Gunshot wound to the head. The surveillance tapes confirm that the subject was terminated by Agent Ulgrin shortly after the site lockdown was initiated.'; sfx.shot(); kill(); }
        }
        if(es > 850) S.x = Math.min(S.x, sx + 352*k);
      } else if(allIn){ I.ph = 7; I.es = 10000; _idoor(0, false); }
    }
    const f173 = _iw(1472, 912); sci.mv = false; _iface(sci, S.x, S.z, 20);
    n173.x = f173[0]; n173.z = f173[1];
    this_sciAnim(sci, es < 5000);
    return;
  }
  // from here on the player is inside the chamber
  I.es += F; const es = I.es, prev = es - F;
  const f173 = _iw(1472, 912), face173 = (n) => _iface(n, n173.x, n173.z, 20);
  if(ph === 7){          // 10000..14000
    if(es < 10300) S.x = Math.max(S.x, sx + 352*k);
    face173(sci); _isciTalk(sci);
    if(es >= 10300 && prev < 10300){ _ivoice(sci, 'Scientist/Franklin/Approach173.ogg', 40); S.x = Math.max(S.x, sx + 352*k); }
    else if(es >= 10440 && prev < 10440){ _idoor(0, true); Eng.audio.play(IS + 'Bang1.ogg', { vol:1 }); }
    else if(es >= 10740 && prev < 10740) _ivoice(sci, 'Scientist/Franklin/Problem.ogg', 40);
    else if(es >= 11145 && prev < 11145){ Eng.audio.play(IS + 'Light1.ogg', { vol:1 }); play2(IS + 'ClassD/DontLikeThis.ogg', d2.x, d2.y + 1.2, d2.z, 20, 1); }
    else if(es >= 11561 && prev < 11561){ I.es = 14000; I.ph = 8; Eng.audio.play(IS + 'Horror.ogg', { vol:1 }); play2(IS + 'ClassD/Breen.ogg', d1.x, d1.y + 1.2, d1.z, 20, 1); }
    if(es >= 10440 && es < 11561 && S.x < sx + 288*k && g0.state !== 12){ g0.state = 12; _ivoice(g0, 'Guard/Balcony/Alert' + rand(1,2) + '.ogg', 30); g0.anim = 'aim'; }
    if(g0.state === 12){ _iface(g0, S.x, S.z, 8); }
    if(es > 10560){ if(es < 10750){ d1.mv = true; d1.curr = 0.005; const pf = _iw(1472, 912); _iface(d1, pf[0], pf[1], 15); _istep(d1, pf[0], pf[1], 0.005); } else { d1.mv = false; d1.curr = curve(0, d1.curr, 10); } }
    return;
  }
  if(ph === 8){          // 14000..: lights out, 173 kills the first Class-D, then the second
    _ilookAt(n173.x, n173.y + 0.6, n173.z, 40);
    face173(sci); sci.anim = null; I.sciFrame = Math.min(381, Math.max(357, (I.sciFrame||357) + 0.05*F)); if(I.sciFrame >= 381) I.sciFrame = 357; sci.frame = I.sciFrame; sci.anim = 'free';
    if(es < 14100){
      if(es < 14060){
        S.BlinkTimer = Math.max((14000 - es)/2 - rnd(0, 1.0), -10);
        if(S.BlinkTimer === -10){
          n173.idle = true; const tx = d1.x - n173.x, tz = d1.z - n173.z, dd = Math.hypot(tx, tz) || 1; n173.yaw = Math.atan2(-tx, tz)/RAD;
          const m = n173.speed*0.6*F; n173.x += tx/dd*Math.min(m, dd); n173.z += tz/dd*Math.min(m, dd); n173.drag = Math.min((n173.drag||0) + F/10, 1);
        }
      } else if(es < 14065){
        S.BlinkTimer = -10;
        if(!I.k1){ I.k1 = true; Eng.audio.play('SFX/SCP/173/NeckSnap' + rand(1,3) + '.ogg', { vol:1 }); d1.anim = 'dead'; d1.frame = 0; d1.mv = false; g0.state = 12; _ivoice(g0, 'Guard/Balcony/WTF' + rand(1,2) + '.ogg', 30); g0.anim = 'aim'; }
        n173.x = d1.x; n173.z = d1.z; n173.yaw = Math.atan2(-(d2.x - n173.x), d2.z - n173.z)/RAD;
        d2.mv = true; d2.curr = 0.01; d2.frame = d2.frame < 382 || d2.frame > 406 ? 406 : d2.frame; d2.anim = 'free'; _ianim(d2, 406, 382, -0.15, false); d2.x -= -sinD(d2.yaw)*0.01*F; d2.z -= cosD(d2.yaw)*0.01*F;
      } else {
        if(!I.k2g){ I.k2g = true; play2(IS + 'ClassD/Gasp.ogg', d2.x, d2.y + 1.2, d2.z, 14, 1); }
      }
      if(es > 14080 && prev <= 14080) Eng.audio.play(IS + 'Light3.ogg', { vol:1 });
      S.CameraShake = 3; flick(0.3);
    } else if(es < 14200){
      if(es > 14105){
        if(!I.k2){ I.k2 = true; Eng.audio.play('SFX/SCP/173/NeckSnap2.ogg', { vol:1 }); d2.anim = 'free'; d2.frame = 50; d2.mv = false; }
        n173.x = d2.x; n173.z = d2.z; n173.yaw = Math.atan2(-(S.x - n173.x), S.z - n173.z)/RAD;
      }
      if(es < 14130){ d2.frame = 50; S.BlinkTimer = -10; flick(1); } else { d2.anim = 'free'; _ianim(d2, 50, 60, 0.2, false); n173.idle = false; }
      if(es > 14100 && prev <= 14100) Eng.audio.play(IS + 'Bang2.ogg', { vol:1 });
      if(es < 14150) S.CameraShake = 5;
      g0.state = 8;
    } else {
      d2.anim = 'free'; _ianim(d2, 45, 60, 0.2, false); n173.idle = false;
      if(es > 14300){
        if(es > 14600 && es < 14700){ S.BlinkTimer = -10; flick(1); }
        if(S.x < sx + 448*k){ I.ph = 9; I.es = 20000; n173.idle = true; }
      }
    }
    if(d1.anim === 'dead' && d1.frame < 19) _ianim(d1, 0, 19, 0.2, false);
    if(es >= 14065 && es < 14200) _ianim(d1, 0, 19, 0.2, false);
    return;
  }
  if(ph === 9){          // 20000..: the balcony guard shoots 173, lights out, 173 kills him, you are dropped into the start room
    face173(sci);
    if(es < 20100){ S.CameraShake = 2; return; }
    if(es < 20200){
      if(es > 20105 && prev <= 20105){
        Eng.audio.play(IS + 'Bang3.ogg', { vol:1 }); const p = _iw(-160, 1280); g0.x = p[0]; g0.z = p[1]; g0.y += 0.1; _ivoice(g0, 'Guard/Balcony/OhSh.ogg', 30);
      }
      if(es > 20105){ n173.idle = true; _iface(g0, n173.x, n173.z, 5); const p = _iw(-608, 1312); n173.x = p[0]; n173.z = p[1]; n173.y = (Eng.groundAt(p[0], 480*k + 0.3, p[1], 4) || { y:480*k }).y; n173.yaw = Math.atan2(-(g0.x - n173.x), g0.z - n173.z)/RAD; }
      S.BlinkTimer = -10; flick(1); S.CameraShake = 3; return;
    }
    if(es < 20300){
      g0.anim = 'aim'; _iface(g0, n173.x, n173.z, 5); g0.x += -sinD(g0.yaw + 180)*0.002*F*-1; g0.z += cosD(g0.yaw + 180)*0.002*F*-1;
      if(es > 20260 && prev <= 20260) Eng.audio.play(IS + 'Light3.ogg', { vol:1 });
      if(g0.snd === null || !_ibusy(g0)){}
      return;
    }
    // lights out, the guard dies -> to the start room
    S.BlinkTimer = -10; flick(1); S.CameraShake = 3;
    Eng.audio.play(IS + 'Light2.ogg', { vol:1 }); Eng.audio.play('SFX/SCP/173/NeckSnap2.ogg', { vol:1 }); Eng.audio.play(IS + '173Vent.ogg', { vol:1 });
    _iend(); return;
  }
}
function this_sciAnim(sci, on){
  if(sci.snd && sci.snd.playing){ sci.anim = 'free'; sci.frame = sci.frame >= 325 ? Math.min(328, Math.max(326, sci.frame + 0.02*F)) : Math.min(328, Math.max(320, sci.frame + 0.05*F)); }
  else { sci.anim = 'free'; sci.frame = Math.max(320, sci.frame - 0.02*F); if(sci.frame > 328 || sci.frame < 320) sci.frame = 320; }
}
function _isciTalk(sci){
  sci.anim = 'free';
  if(sci.frame < 320 || sci.frame > 328){ sci.frame = 320; }
  sci.frame = (sci.snd && sci.snd.playing) ? (sci.frame >= 325 ? Math.min(328, Math.max(326, sci.frame + 0.02*F)) : Math.min(328, sci.frame + 0.05*F)) : Math.max(320, sci.frame - 0.02*F);
}
function _iend(){
  const I = INTRO, R = I.R, k = IK;
  const off = [3712*k - R.wx, 384*k + 0.4, 1312*k - R.wz];          // intro-room frame -> start room (the start room sits at the origin)
  const mv = (o) => { o.x += off[0]; o.z += off[2]; const g = Eng.groundAt(o.x, 4.0, o.z, 6); o.y = g ? g.y : o.y + off[1]; };
  const gp = Eng.groundAt(S.x + off[0], 4.0, S.z + off[2], 6);
  S.x += off[0]; S.z += off[2]; S.y = (gp ? gp.y : off[1]) + 0.35; S.camY = S.y + 0.6; S.DropSpeed = 0;
  for(const n of [I.g0, I.d1, I.d2]) if(n) mv(n);
  // SCP-173 appears out of the vent at the far end of the room and hunts you
  const p = [3712*k - 400*k, 0, 1312*k + 1072*k - 0], n173 = I.n173;
  n173.x = p[0]; n173.z = p[2]; const g = Eng.groundAt(n173.x, 4.0, n173.z, 6); n173.y = g ? g.y : 0; n173.idle = false; n173.hide = false; n173.roam = true; n173.ex = 0; n173.ez = 0;
  I.N = I.N.filter(n => n === I.g0 || n === I.d1 || n === I.d2); if(I.g0){ I.g0.anim = null; I.g0.state = 8; I.g0.mv = false; }
  if(I.ch){ try{ I.ch.stop(); }catch(_){} I.ch = null; }
  if(I.music){ try{ I.music.stop(); }catch(_){} I.music = null; }
  I.on = false; I.free = true; I.ph = 99; if(I.skipBtn) I.skipBtn.style.display = 'none';
}

/* ---- draw */
function pushIntro(list){
  const I = INTRO; if(!I.loaded || (!I.inited && !I.free)) return;
  const R = I.R, k = IK;
  if(!I.free && R){
    const near = Math.abs(S.x - R.wx) < 60 && Math.abs(S.z - R.wz) < 60;
    if(near && I.statue){
      if(I.mdl.statue) list.push({ mdl:I.mdl.statue, M:Eng.mat.trs([R.wx, 0, R.wz], 0, 0, 0, [k,k,k]), amb:0.8, dir:0.3 });
      if(I.mdl.labels) list.push({ mdl:I.mdl.labels, M:Eng.mat.trs([R.wx, 0, R.wz], 0, 0, 0, [k,k,k]), amb:0.8, dir:0.3 });
    }
  }
  for(const n of I.N){
    if(!n.vis || !n.mdl || Math.hypot(n.x - S.x, n.z - S.z) > 60) continue;
    n.mdl.setFrame(Math.round(n.frame));
    const y = _igy(n);
    if(n.kind === 'g') list.push({ mdl:n.mdl, M:Eng.mat.trs([n.x, y, n.z], n.yaw + (INTRO.gyaw||0), INTRO.gp === undefined ? 0 : INTRO.gp, 0, [n.s, n.s, n.s]), amb:0.7, dir:0.4 });
    else list.push({ mdl:n.mdl, M:Eng.mat.trs([n.x, y, n.z], n.yaw, -90, 0, [n.s, n.s, n.s]), amb:0.7, dir:0.4 });
  }
  const n = I.n173;
  if(n && !n.hide && I.mdl.s173){
    const b = I.mdl.s173.bbox, s = 0.35/((b ? b[5] - b[2] : 1) || 1);
    list.push({ mdl:I.mdl.s173, M:Eng.mat.trs([n.x, n.gy !== undefined ? n.gy : n.y, n.z], n.yaw + 180, 0, 0, [s, s, s]), amb:0.8, dir:0.4 });
  }
}

function introSkip(){
  const I = INTRO; if(!I.on || I.free) return;
  const o = I.ovl; if(o){ o.w.style.opacity = '0'; o.k.style.opacity = '0'; }
  if(!I.d1){ I.g0 = null; }
  for(const n of I.N) if(n.snd){ try{ n.snd.stop(); }catch(_){} } if(I.g5 && I.g5.music){ try{ I.g5.music.stop(); }catch(_){} }
  if(I.pa && I.pa.h){ try{ I.pa.h.stop(); }catch(_){} } I.pa = null;
  S.roll = 0; S.CameraShake = 0; S.BlinkTimer = Math.max(S.BlinkTimer, 0);
  _iend(); I.N = [];
  if(I.skipBtn) I.skipBtn.style.display = 'none';
}

/* ---- SCP-173 free roam (outside / after the intro): hunts you wherever you are, teleports closer when it cannot reach you */
function _i173tele(n){
  for(let i = 0; i < 40; i++){
    const a = rnd(0, 360), r = rnd(14, 24), x = S.x + -sinD(a)*r, z = S.z + cosD(a)*r, g = Eng.groundAt(x, S.y + 1.0, z, 3);
    if(!g || Math.abs(g.y - (S.y - 0.3)) > 1.2) continue;
    if(Eng.segClear(S.x, S.camY, S.z, x, g.y + 0.5, z)) continue;
    n.x = x; n.z = z; n.y = g.y; n.ex = 0; n.ez = 0; n.px = x; n.pz = z; return true;
  }
  return false;
}
async function spawn173Free(on = true){
  const I = INTRO;
  if(!on){ if(I.n173){ I.n173.hide = true; I.n173.idle = true; } return 'SCP-173 removed.'; }
  if(I.on && !I.free) return 'The intro is still running.';
  if(!I.mdl.s173){ try{ I.mdl.s173 = await Eng.loadModel('GFX/npcs/173_2.b3d', ['GFX/npcs']); }catch(e){ return 'could not load SCP-173'; } }
  I.loaded = true; I.inited = true; I.free = true;
  if(!I.n173) I.n173 = { kind:'173', x:0, y:0, z:0, yaw:0, speed:0.38, idle:false, state:0, vis:true };
  const n = I.n173; n.hide = false; n.idle = false; n.roam = true; n.ex = 0; n.ez = 0;
  _i173tele(n); return 'SCP-173 is loose.';
}

/* console: 173 [on|off|here] */
function cmd173(a){
  const n = INTRO.n173; if(!n) return 'SCP-173 is not loaded.';
  const v = (a[0] || '').toLowerCase();
  if(v === 'off'){ n.idle = true; return 'SCP-173 frozen.'; }
  if(v === 'on'){ n.idle = false; n.hide = false; return 'SCP-173 active.'; }
  if(v === 'here'){ n.x = S.x - sinD(S.yaw)*6; n.z = S.z + cosD(S.yaw)*6; const g = Eng.groundAt(n.x, S.y + 1, n.z, 4); n.y = g ? g.y : S.y - 0.3; n.idle = false; n.hide = false; n.ex = 0; return 'SCP-173 placed 6 m ahead.'; }
  return 'usage: 173 on|off|here   (state: ' + (n.idle ? 'frozen' : 'hunting') + ')';
}

/* Checkpoints + levers: checkpoint1/2 (linked keycard doors, 5 s timers, zone sounds), room2sl lever that locks checkpoint1, room2ccont lever panel */
const LV = { list:[], map:null, snd:false, ready:false, base:null, handle:null, loading:false };
const LV_DEF = {
  room2sl:   [{ lx:-49,  ly:689,  lz:912, by:0,   role:'chk' }],
  room2ccont:[{ lx:-240, ly:1104, lz:632, by:-90, role:'l1' }, { lx:-240, ly:1104, lz:568, by:-90, role:'l2' }, { lx:-240, ly:1104, lz:504, by:-90, role:'rd' }]
};
async function _lvLoad(){
  if(LV.loading) return; LV.loading = true;
  try{ LV.base = await Eng.loadModel('GFX/map/leverbase.x', ['GFX/map']); LV.handle = await Eng.loadModel('GFX/map/leverhandle.x', ['GFX/map']); }catch(e){ console.warn('levers', e); }
  try{ Eng.audio.init(); Promise.all(['SFX/Door/DoorCheckpoint.ogg','SFX/Ambient/ToZone2.ogg','SFX/Ambient/ToZone3.ogg','SFX/Interact/LeverFlip.ogg'].map(p => Eng.audio.load(p))).catch(()=>{}); }catch(e){}
  LV.ready = true;
}
function _lvBuild(){
  const k = 8/2048; LV.map = MAP; LV.list = [];
  for(const R of MAP.rooms){
    for(const d of (R.sp && LV_DEF[R.sp]) || []){
      const p = r914xf(R, d.lx*k, d.lz*k);
      LV.list.push({ R, role:d.role, by:d.by, p:[p[0], d.ly*k, p[1]], on:true, pitch:80 });
    }
    if(R.cp) R.passed = false;
  }
}
function updateLevers(){
  if(typeof MAP === 'undefined' || !MAP || S.KillTimer < 0) return;
  if(!LV.loading) _lvLoad();
  if(LV.map !== MAP) _lvBuild();
  for(const L of LV.list){
    const near = Math.abs(S.x - L.p[0]) < 3 && Math.abs(S.z - L.p[2]) < 3;
    if(near && rayHit(L.p, 0.22, 1.1) && !S.InvOpen){
      handWants1048 = true;
      if(mouseHit1 || hit.KeyE){ mouseHit1 = false; hit.KeyE = false; L.on = !L.on; play2('SFX/Interact/LeverFlip.ogg', L.p[0], L.p[1], L.p[2], 10, 1); }
    }
    L.pitch = curve(L.on ? 80 : -80, L.pitch, 6);
  }
  // the checkpoint-1 gate is locked while the lever in the room2sl security lab is up (UpdateEvents "checkpoint"/"room2sl"); checkpoint 2 is only locked by the 008 event
  const sl = LV.list.find(L => L.role === 'chk'), lock1 = sl ? sl.on : false;
  for(const d of DOORS) if(d.cp) d.locked = d.cp === 1 ? lock1 : false;
  // zone announcement when crossing the gate
  for(const R of MAP.rooms){
    if(!R.cp || R.passed) continue;
    if(Math.abs(S.x - R.wx) < 4 && Math.abs(S.z - R.wz) < 4 && S.z < R.wz){ R.passed = true; Eng.audio.play(R.sp === 'checkpoint1' ? 'SFX/Ambient/ToZone2.ogg' : 'SFX/Ambient/ToZone3.ogg', { vol:1 }); }
  }
}
function pushLevers(list){
  if(!LV.base || !LV.handle || !LV.map) return;
  const s = 0.04;
  for(const L of LV.list){
    if(Math.abs(S.x - L.p[0]) > 34 || Math.abs(S.z - L.p[2]) > 34) continue;
    list.push({ mdl:LV.base, M:Eng.mat.trs(L.p, L.R.angle + L.by, 0, 0, [s,s,s]), amb:0.5, dir:0.5 });
    list.push({ mdl:LV.handle, M:Eng.mat.trs(L.p, L.R.angle + L.by + 180, L.pitch, 0, [s,s,s]), amb:0.5, dir:0.5 });
  }
}

/* SCP-049 — NPCs.bb NPCtype049 (states 2 "active" and 5 "room2sl"); appears when the player enters the room2sl security lab.
   Path finding follows the room grid (centre -> door -> centre) instead of the original waypoint graph. */
const E49 = { n:null, mdl:null, loading:false, loaded:false, trig:false, graph:null, map:null, snd:null, pc:null, rate:0, sc:1.5 };
const E49_S = 'SFX/SCP/049/';
async function _l49(){
  if(E49.loading) return; E49.loading = true;
  try{ E49.mdl = await loadAnimB3D('GFX/npcs/scp-049.b3d', ['GFX/npcs']); }catch(e){ console.warn('049 model', e); }
  try{ Eng.audio.init(); const L = ['Room2SL1','Room2SL2','Kidnap1','Kidnap2','Spotted1','Spotted2','Spotted3','Spotted4','Spotted5','Spotted6','Spotted7','Searching1','Searching2','Searching3','Searching4','Searching5','Searching6','Searching7','714Equipped','TakeOffHazmat','Step1','Step2','Step3'].map(x => E49_S + x + '.ogg').concat(['SFX/Room/Room2SL049Spawn.ogg','SFX/Horror/Horror12.ogg','SFX/Horror/Horror13.ogg']); Promise.all(L.map(p => Eng.audio.load(p))).catch(()=>{}); }catch(e){}
  E49.loaded = true;
}
function _g49(){            // room grid graph: key "x,y" -> room, neighbours through open sides
  if(E49.map === MAP && E49.graph) return E49.graph;
  const at = {}; for(const r of MAP.rooms) if(r.x !== undefined && !r.intro) at[r.x + ',' + r.y] = r;
  const D = { N:[0,-1,'S'], E:[1,0,'W'], S:[0,1,'N'], W:[-1,0,'E'] };
  for(const r of Object.values(at)){ r.nb49 = []; for(const dir of r.open || []){ const q = at[(r.x + D[dir][0]) + ',' + (r.y + D[dir][1])]; if(q && (q.open || []).includes(D[dir][2])) r.nb49.push(q); } }
  E49.map = MAP; E49.graph = at; return at;
}
function _room49(x, z){ let b = null, bd = 1e9; for(const r of MAP.rooms){ if(r.intro || r.x === undefined) continue; const d = Math.hypot(r.wx - x, r.wz - z); if(d < bd){ bd = d; b = r; } } return b; }
function _bfs49(a, b){      // list of world points from room a to room b
  if(!a || !b) return null; if(a === b) return [[b.wx, b.wz]];
  const prev = new Map([[a, null]]), q = [a];
  while(q.length){ const c = q.shift(); if(c === b) break; for(const o of c.nb49 || []) if(!prev.has(o)){ prev.set(o, c); q.push(o); } }
  if(!prev.has(b)) return null;
  const rooms = []; for(let c = b; c; c = prev.get(c)) rooms.unshift(c);
  const pts = []; rooms.forEach((r, i) => { if(i > 0){ const p = rooms[i-1]; pts.push([(p.wx + r.wx)/2, (p.wz + r.wz)/2]); } pts.push([r.wx, r.wz]); });
  return pts;
}
function _snd49(n, f, range = 14){ if(n.sc && n.sc.playing){ try{ n.sc.stop(); }catch(_){} } n.sc = play2(E49_S + f, n.x, n.y + 1.2, n.z, range, 1); return n.sc; }
function _spawn49(){
  const R = MAP.rooms.find(r => r.sp === 'room2sl'); if(!R || !E49.mdl) return false;
  _g49(); const room = R; let best = null, bd = -1;
  for(const o of room.nb49 || []){ const d = Math.hypot(o.wx - S.x, o.wz - S.z); if(d > bd){ bd = d; best = o; } }
  const c = best || room, g = Eng.groundAt(c.wx, 4.0, c.wz, 8);
  E49.n = { x:c.wx, z:c.wz, y:g ? g.y : 0, yaw:0, frame:269, state:5, state2:0, speed:0.015, curr:0, path:null, pi:0, ptimer:0, idle:0, prev:0, tp:0, stuck:0, lx:c.wx, lz:c.wz, dead:false, sc:null, loop:null, hold:0, spotted:false };
  E49.n.yaw = Math.atan2(-(R.wx - c.wx), R.wz - c.wz)/RAD;
  return true;
}
function _anim49(n, s, q, sp, loop = true){ _ianim(n, s, q, sp, loop); }
function _sees49(n){        // MeNPCSeesPlayer: line of sight and within the view cone
  const dx = S.x - n.x, dz = S.z - n.z, d = Math.hypot(dx, dz); if(d > 14) return false;
  if(!Eng.segClear(n.x, n.y + 1.2, n.z, S.x, S.camY, S.z)) return false;
  let da = Math.abs(((Math.atan2(-dx, dz)/RAD - n.yaw) % 360 + 540) % 360 - 180); return da < 65 || d < 2.2;
}
function update049(){
  if(typeof MAP === 'undefined' || !MAP) return;
  if(!E49.loading) _l49();
  if(E49.pc !== MAP){ E49.pc = MAP; E49.n = null; E49.trig = false; }
  if(!E49.loaded || S.KillTimer < 0 && !(E49.n && E49.n.state === 3)) return;
  const R = MAP.rooms.find(r => r.sp === 'room2sl');
  if(!E49.trig && R && E49.mdl && Math.abs(S.x - R.wx) < 4 && Math.abs(S.z - R.wz) < 4 && S.KillTimer >= 0){ if(_spawn49()) E49.trig = true; }
  const n = E49.n; if(!n) return;
  const dist = Math.hypot(S.x - n.x, S.z - n.z), prevF = n.frame;
  n.gy = Eng.groundAt(n.x, n.y + 0.6, n.z, 2); if(n.gy) n.y = n.gy.y;
  if(n.state === 3){            // the player was killed
    _anim49(n, 537, 660, 0.7, false);
    n.x = curve(S.x, n.x, 20.0); n.z = curve(S.z, n.z, 20.0); n.yaw = curveAngle(S.yaw - 180.0, n.yaw, 40); return;
  }
  if(n.idle > 0.1){ n.idle -= F; n.ptimer = 0; if(n.sc && n.sc.playing){ try{ n.sc.stop(); }catch(_){} } n.hide = true; if(n.idle <= 0.1){ n.idle = 0; if(!_tele49(n, true)) n.idle = 70*10; else n.hide = false; } return; }
  n.hide = false;
  const sees = _sees49(n);
  if(n.state === 5){            // standing in the neighbouring room until the player turns up (room2sl event)
    _anim49(n, 269, 345, 0.2);
    if(R && Math.abs(S.x - R.wx) < 4 && Math.abs(S.z - R.wz) < 4) S.Music49 = true;
    if(sees || dist < 6){ n.state = 2; n.state2 = 70*2; n.prev = 0; Eng.audio.play('SFX/Room/Room2SL049Spawn.ogg', { vol:1 }); }
    if(!n.loop || !n.loop.playing) n.loop = Eng.audio.play('SFX/Horror/Horror12.ogg', { vol:0.2, loop:true });
    return;
  }
  // state 2: active
  if(dist < 30){
    if(!n.loop || !n.loop.playing) n.loop = Eng.audio.play('SFX/Horror/Horror12.ogg', { vol:0.0, loop:true });
    if(n.loop && n.loop.gain) n.loop.gain.gain.value = Math.max(0, 1 - dist/14)*0.5;
    if(sees || n.state2 > 0){
      if(n.prev <= 1 && !(n.sc && n.sc.playing)){ _snd49(n, 'Spotted' + rand(1,7) + '.ogg'); n.prev = 2; }
      n.path = null; n.ptimer = 0; if(sees) n.state2 = 70*2;
      n.yaw = curveAngle(Math.atan2(-(S.x - n.x), S.z - n.z)/RAD, n.yaw, 10);
      if(dist < 0.5){
        if(S.WearingHazmat > 0 || S.Wearing714){
          S.BlurTimer += F*2.5;
          if(S.BlurTimer > 250 && S.BlurTimer - F*2.5 <= 250 && n.prev !== 3){ _snd49(n, S.Wearing714 ? '714Equipped.ogg' : 'TakeOffHazmat.ogg'); n.prev = 3; }
          else if(S.BlurTimer >= 500){ if(S.Wearing714) S.Wearing714 = false; else S.WearingHazmat = 0; S.BlurTimer = 260; S.CameraShake = 2.0; }
        } else if(!S.GodMode){
          S.CurrCameraZoom = 20.0; S.BlurTimer = 500.0;
          S.DeathMSG = 'An active instance of SCP-049-2 was discovered in [REDACTED]. Terminated by Nine-Tailed Fox.';
          Eng.audio.play('SFX/Horror/Horror13.ogg', { vol:1 }); _snd49(n, 'Kidnap' + rand(1,2) + '.ogg', 20);
          n.state = 3; n.frame = 537; kill(); return;
        }
      } else {
        n.curr = curve(n.speed, n.curr, 20.0); _mv49(n, S.x, S.z); if(n.prev === 3) n.prev = 2;
        if(dist < 3.0) _anim49(n, Math.max(Math.min(n.frame, 428), 387), 463, n.curr*38);
        else if(n.frame > 428){ _anim49(n, Math.min(n.frame, 463), 498, n.curr*38, false); if(n.frame > 497.9) n.frame = 358; }
        else _anim49(n, Math.max(Math.min(n.frame, 358), 346), 393, n.curr*38);
      }
    } else {
      // look for the player along the room grid
      if(n.path && n.pi < n.path.length){
        const t = n.path[n.pi]; n.curr = curve(n.speed, n.curr, 20.0); _mv49(n, t[0], t[1]);
        if(Math.hypot(t[0] - n.x, t[1] - n.z) < 0.3) n.pi++;
        _anim49(n, Math.max(Math.min(n.frame, 358), 346), 393, n.curr*38);
        if(n.prev === 0 && !(n.sc && n.sc.playing)){ _snd49(n, 'Searching' + (rand(1,30) === 1 ? 7 : rand(1,6)) + '.ogg'); n.prev = 1; }
        if(rand(1,600) === 1 && !(n.sc && n.sc.playing)) n.prev = 0;
        n.stuck += F; if(n.stuck > 70*6){ n.stuck = 0; if(Math.hypot(n.x - n.lx, n.z - n.lz) < 0.8){ n.path = null; n.ptimer = 70*5; } n.lx = n.x; n.lz = n.z; }
      } else {
        n.curr = 0; n.ptimer += F; _anim49(n, 269, 345, 0.2);
        if(n.ptimer > 70*3){
          n.ptimer = 0; const a = _room49(n.x, n.z), b = _room49(S.x, S.z); _g49();
          n.path = _bfs49(a, b); n.pi = 0; n.stuck = 0; n.lx = n.x; n.lz = n.z;
          if(n.path && n.path.length > 1 && Math.hypot(n.path[0][0] - n.x, n.path[0][1] - n.z) < 0.5) n.pi = 1;
          if(!n.path){ n.tp = (n.tp || 0) + 1; if(n.tp > 2){ n.tp = 0; _tele49(n, false); } }
        }
      }
    }
    if(n.curr > 0.005 && ((prevF < 361 && n.frame >= 361) || (prevF < 377 && n.frame >= 377) || (prevF < 431 && n.frame >= 431) || (prevF < 447 && n.frame >= 447))) play2(E49_S + 'Step' + rand(1,3) + '.ogg', n.x, n.y, n.z, 8, 0.9);
  } else {
    // out of range: teleport closer or go idle for a minute (NPCs.bb TeleportCloser)
    if(n.loop && n.loop.gain) n.loop.gain.gain.value = 0;
    if(rand(1,3) === 1) _tele49(n, false); else n.idle = 70*60;
  }
  n.state2 = Math.max(n.state2 - F, 0);
}
function _mv49(n, tx, tz){
  const yaw = Math.atan2(-(tx - n.x), tz - n.z)/RAD; n.yaw = curveAngle(yaw, n.yaw, 10);
  const pos = [n.x, n.y + 0.4, n.z], sp = n.curr*F; Eng.moveCollider(pos, -sinD(n.yaw)*sp, 0, cosD(n.yaw)*sp, 0.23, 0.23); n.x = pos[0]; n.z = pos[2];
  // open doors on the way (plain doors only)
  for(const d of DOORS){ if(d.open || d.locked || d.keycard > 0 || d.cp) continue; if(Math.abs(d.x - n.x) < 1.3 && Math.abs(d.z - n.z) < 1.3 && Math.abs(d.y - n.y) < 1.5) useDoor(d, false); }
}
function _tele49(n, fromIdle){   // a room two or three doors from the player, out of sight
  _g49(); const pr = _room49(S.x, S.z); if(!pr) return false; const c = [];
  for(const a of pr.nb49 || []) for(const b of a.nb49 || []) if(b !== pr && !(pr.nb49 || []).includes(b)) c.push(b);
  for(let i = c.length - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  for(const r of c){
    const g = Eng.groundAt(r.wx, 4.0, r.wz, 8); if(!g) continue;
    if(Eng.segClear(S.x, S.camY, S.z, r.wx, g.y + 1.2, r.wz)) continue;
    n.x = r.wx; n.z = r.wz; n.y = g.y; n.path = null; n.ptimer = 70*2; n.hide = false; return true;
  }
  return false;
}
function push049(list){
  const n = E49.n; if(!n || n.hide || !E49.mdl || Math.hypot(n.x - S.x, n.z - S.z) > 60) return;
  E49.mdl.setFrame(Math.round(n.frame));
  const s = 1.2*(E49.sc || 1);
  list.push({ mdl:E49.mdl, M:Eng.mat.trs([n.x, n.y - 0.0, n.z], n.yaw + (E49.yo || 0), E49.po || 0, 0, [s, s, s]), amb:0.7, dir:0.4 });
}
function cmd049(a){
  const v = (a[0] || '').toLowerCase();
  if(!E49.loaded) return 'SCP-049 is still loading.';
  if(v === 'here' || v === 'spawn'){
    if(!E49.n && !_spawn49()) return 'no room2sl in this map';
    const n = E49.n; n.x = S.x - sinD(S.yaw)*8; n.z = S.z + cosD(S.yaw)*8; const g = Eng.groundAt(n.x, S.y + 1, n.z, 4); n.y = g ? g.y : S.y - 0.3; n.state = 2; n.idle = 0; n.hide = false; n.path = null; E49.trig = true; return 'SCP-049 placed 8 m ahead.';
  }
  if(v === 'off'){ if(E49.n){ E49.n.idle = 70*3600; E49.n.hide = true; } return 'SCP-049 removed.'; }
  return 'usage: 049 here|off';
}

const CON = {
  scp173(a){ spawn173Free(a[0] !== 'off').then(m => conPrint(m)); return 'working...'; },
  help(){ return 'commands: help, scp173 [on|off], clear, door [<n>|all] [open|close|toggle|lock|unlock], map, seed [<s>], godmode [on|off], heal, hurt <n>, shoot, kill, tp <x> <y> <z>, pos, give <item>, items, debug, reset, close'; },
  clear(){ conLog.textContent = ''; },
  close(){ setConsole(false); },
  door(a){ return doorCmd(a); },
  map(){ const p = MAP.at[(Math.round(S.x/SPACING) + MAP.start.x) + ',' + (Math.round(S.z/SPACING) + MAP.start.y)]; return 'seed ' + MAP.seed + '  ' + MAP.rooms.length + ' rooms, ' + MAP.doors.length + ' doors (' + MAP.lockedCount + ' locked, lead nowhere)\nS = start, 1 dead end, 2 straight, C corner, 3 T, 4 cross' + (p ? '\nyou are in cell (' + p.x + ',' + p.y + ') ' + p.tpl : '') + '\n' + mapAscii(MAP); },
  seed(a){ if(!a.length) return MAP.seed; setTimeout(() => { location.search = '?seed=' + encodeURIComponent(a.join(' ')); }, 50); return 'reloading with seed ' + a.join(' '); },
  godmode(a){ S.GodMode = a[0] ? a[0]==='on' || a[0]==='1' : !S.GodMode; return 'godmode ' + (S.GodMode?'ON':'OFF'); },
  '173'(a){ return cmd173(a); }, '049'(a){ return cmd049(a); },
  heal(){ S.Injuries = 0; S.Bloodloss = 0; S.Infect = 0; return 'healed'; },
  hurt(a){ S.Injuries += parseFloat(a[0]||'0.5'); return 'injuries = ' + S.Injuries.toFixed(2); },
  shoot(){ shoot(1.0); return 'bang'; },
  kill(){ const g = S.GodMode; S.GodMode = false; kill(); S.GodMode = g; return 'killed'; },
  pos(){ return `x ${S.x.toFixed(2)}  y ${S.camY.toFixed(2)}  z ${S.z.toFixed(2)}  yaw ${S.yaw.toFixed(0)}`; },
  tp(a){ const n = a.map(Number); if(n.length<3 || n.some(isNaN)) throw 'usage: tp <x> <y> <z>'; S.x=n[0]; S.camY=n[1]; S.z=n[2]; return 'teleported'; },
  items(){ return Object.keys(TPL).join(' '); },
  give(a){
    const tp = TPL[a[0]]; if(!tp) throw 'unknown item (see "items")';
    const g = Eng.groundAt(S.x, S.camY, S.z, 12);
    const it = { id:++lastItemId, t:tp, name:tp.name, x:S.x, z:S.z, y:(g?g.y:S.camY-1.2)+0.01, vy:0, yaw:rand(0,359), picked:false, state:0, dist:99 };
    if(tp.nav !== undefined) it.state = tp.nav === 3 ? 101 : 100;
    const m = tp.mdlData; if(m){ it.mdl = m.mdl; it.sc = m.sc; }
    items.push(it); return 'spawned ' + tp.name + ' at your feet';
  },
  debug(){ S.Debug = !S.Debug; return 'debug ' + (S.Debug?'ON':'OFF'); },
  reset(){ respawn(); return 'reset'; }
};
/* console additions: special-room teleports, SCP item aliases, SCP-1025 illnesses */
const SCP_ROOMS = { 173:'start', 914:'914', 372:'roompj', 205:'room205', 12:'room012', 1048:'room3pit', 714:'room2scps', 1025:'room2scps', 860:'room2scps', 427:'room2scps',
  1499:'room2scps2', 500:'room2scps2', 1123:'room1123', 1162:'room1162', 939:'room2storage', 66:'room2sl' };
const ROOM_ALIAS = { pj:'roompj', archive:'room1archive', closets:'room2closets', testroom:'room2testroom2', scps:'room2scps', storage:'room2storage', gw:'room2gw_b', sl:'room2sl', elevator:'room2elevator', info:'room4info', lock:'lockroom', 205:'room205', 12:'room012', 
  '012':'room012', '1123':'room1123', '1162':'room1162', scps2:'room2scps2', start:'start', '914':'914', storage3:'room3storage' };
function findRoomByName(q){
  q = String(q).toLowerCase(); if(!MAP) return null;
  const nm = SCP_ROOMS[parseInt(q, 10)] || ROOM_ALIAS[q] || q;
  if(nm === 'start') return MAP.start;
  return MAP.rooms.find(r => r.sp === nm || r.sp === 'room' + nm || (nm === 'room3pit' && r.pit)) || null;
}
function tpToRoom(r){
  const x = r.wx, z = r.wz; let g = null;
  for(const [dx, dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1.5,1.5],[-1.5,-1.5]]){ g = Eng.groundAt(x+dx, 2.5, z+dz, 12); if(g){ S.x = x+dx; S.z = z+dz; break; } }
  if(!g) throw 'no floor found in that room';
  S.camY = g.y + 1.3; S.CurrSpeed = 0; S.yaw = r.angle;
  return 'teleported to ' + (r.start ? 'start room' : (r.sp || r.tpl)) + ' (' + r.x + ',' + r.y + ')';
}
(() => {
  const baseTp = CON.tp, baseGive = CON.give, GIVE_ALIAS = { 714:'scp714', 1025:'scp1025', 860:'scp860', 1123:'scp1123', 1499:'scp1499', nvg:'nvgoggles', nav:'nav0', '300':'nav0', '310':'nav2', ultimate:'nav3', 500:'scp500', hand:'hand', cup:'emptycup' };
  Object.assign(CON, {
    tp(a){
      if(a.length === 1 || (a.length === 2 && a[0] === 'room')){
        const q = a[a.length-1], m = /^(\d+),(\d+)$/.exec(q);
        const r = m ? (MAP && MAP.at[q]) : findRoomByName(q);
        if(!r) throw 'no such room (see "rooms")';
        return tpToRoom(r);
      }
      return baseTp(a);
    },
    rooms(){
      if(!MAP) return 'no map';
      const sp = MAP.rooms.filter(r => r.sp || r.start).map(r => (r.start ? 'start' : r.sp) + ' (' + r.x + ',' + r.y + ')');
      return 'special rooms: ' + sp.join(', ') + '\nuse: tp <room|scp number|x,y> e.g. tp 914, tp 1162, tp scps, tp 12,5\nscp numbers: ' + Object.keys(SCP_ROOMS).join(' ');
    },
    give(a){ if(a[0] && !TPL[a[0]] && GIVE_ALIAS[String(a[0]).toLowerCase()]) a = [GIVE_ALIAS[String(a[0]).toLowerCase()], ...a.slice(1)]; return baseGive(a); },
    ver(){ return 'build __BUILD__'; },
    '205'(a){ if(!E205.R) return 'no SCP-205 room on this map'; E205.state = a[0] !== undefined ? Math.max(0, +a[0] || 0) : 1; E205.st2 = 0; E205.st3 = 0; return 'SCP-205 event state ' + E205.state + '  (1 = start; 13 = everyone shown; 65 = trigger the ending; 0 = off)'; },
    noclip(){ S.NoClip = !S.NoClip; S.DropSpeed = 0; return 'noclip ' + (S.NoClip ? 'ON  (WASD/stick fly toward where you look, Space up, C down, Shift fast)' : 'OFF'); },
    scp(){ return 'SCP items (give <key>): ' + Object.keys(TPL).filter(k => /^(leaflet|scp|nav|nvg|1123|doc|badge|emptycup|radio|clipboard|lostkey|coin|ticket|oldbadge|key|bat|supergasmask|gasmask)/.test(k)).join(' ') + '\naliases: 714 1025 860 1123 1499 500 nvg nav 310 ultimate\nteleports: tp <scp number> (see "rooms"); illnesses: disease <cold|pox|cancer|appendicitis|asthma|cardiac|cure>'; },
    disease(a){
      const names = ['cold','pox','cancer','appendicitis','asthma','cardiac'], q = String(a[0]||'').toLowerCase();
      if(q === 'cure'){ S.S1025 = [0,0,0,0,0,0]; return 'all SCP-1025 illnesses cured'; }
      let i = names.indexOf(q); if(i < 0 && /^[0-5]$/.test(q)) i = +q;
      if(i < 0) throw 'usage: disease <cold|pox|cancer|appendicitis|asthma|cardiac|cure>';
      S.S1025[i] = Math.max(1, S.S1025[i]); return 'infected with ' + names[i];
    },
  });
  const h = CON.help; CON.help = () => h() + ', ver, rooms, tp <room|scp#|x,y>, scp, disease, noclip, 205 [state]';
})();

function conRun(line){
  conPrint('> ' + line, 'cmd');
  const p = line.trim().split(/\s+/); const f = CON[p[0].toLowerCase()];
  if(!f){ conPrint('unknown command "' + p[0] + '" — try help', 'err'); return; }
  try{ const r = f(p.slice(1)); if(r) conPrint(r); }catch(e){ conPrint(String(e), 'err'); }
}
conIn.addEventListener('keydown', e=>{
  e.stopPropagation();
  if(e.code==='Backquote' || e.code==='F4' || e.code==='Escape'){ e.preventDefault(); setConsole(false); return; }
  if(e.code==='Enter'){ const v = conIn.value; conIn.value = ''; if(v.trim()){ conHist.push(v); conHi = conHist.length; conRun(v); } }
  else if(e.code==='ArrowUp'){ e.preventDefault(); if(conHi>0) conIn.value = conHist[--conHi]; }
  else if(e.code==='ArrowDown'){ e.preventDefault(); conHi = Math.min(conHi+1, conHist.length); conIn.value = conHist[conHi] || ''; }
});
conIn.addEventListener('keyup', e=>e.stopPropagation());
function conSend(){ const v = conIn.value; conIn.value = ''; if(v.trim()){ conHist.push(v); conHi = conHist.length; conRun(v); } conIn.focus(); }
$('consend').addEventListener('click', conSend);
$('conclose').addEventListener('click', ()=>setConsole(false));
$('consend').addEventListener('pointerdown', e=>e.preventDefault());
conEl.addEventListener('pointerdown', e=>e.stopPropagation());
window.addEventListener('keydown', e=>{
  if((e.code==='Backquote' || e.code==='F4') && !e.repeat){ e.preventDefault(); setConsole(!conOpen); }
}, true);

/* ============================================================
   Boot — fetch manifest, room, props, item models and sounds, then enable the button
   ============================================================ */
const ITEM_SPOTS = [['nvgoggles',12.0,3.2],['scp714',13.0,3.2],['scp1025',14.0,3.2],['scp860',15.0,3.2],['scp1123',16.0,3.2],['scp1499',17.0,3.2],['key2',12.0,4.4],['supergasmask',11.0,5.2],['nav0',13.0,4.4],['nav1',14.0,4.4],['nav2',15.0,4.4],['nav3',16.0,4.4],['bat',17.0,4.4],['vest',12.0,5.2],['finevest',13.0,5.2],['veryfinevest',14.0,5.2],['hazmatsuit',15.0,5.2],['firstaid',16.0,5.2],['finefirstaid',17.0,5.2],['firstaid2',12.0,6.4],['veryfinefirstaid',13.0,6.4],['scp500',14.0,6.4],['gasmask',15.0,6.4],['eyedrops',16.0,6.4],['eyedropsred',17.0,6.4],['fineeyedrops',12.0,7.6],['key1',13.0,7.6],['key3',14.0,7.6],['doc173',15.0,7.6],['bat',16.0,7.6],['killbat',17.0,7.6]];

const SOUND_LIST = [
  ...[0,1,2,3].map(i=>'SFX/Interact/PickItem'+i+'.ogg'),
  ...[1,2,3,4,5,6,7,8].flatMap(i=>['Step','Run','StepMetal','RunMetal'].map(n=>'SFX/Step/'+n+i+'.ogg')),
  'SFX/Character/D9341/Damage1.ogg','SFX/Interact/Button.ogg','SFX/Interact/Button2.ogg','SFX/Interact/KeycardUse1.ogg','SFX/Interact/KeycardUse2.ogg','SFX/Door/DoorOpen1.ogg','SFX/Door/DoorOpen2.ogg','SFX/Door/DoorOpen3.ogg','SFX/Door/DoorClose1.ogg','SFX/Door/DoorClose2.ogg','SFX/Door/DoorClose3.ogg','SFX/Door/BigDoorOpen1.ogg','SFX/Door/BigDoorOpen2.ogg','SFX/Door/BigDoorClose1.ogg','SFX/Door/BigDoorClose2.ogg','SFX/SCP/939/0Alert1.ogg','SFX/SCP/939/0Alert2.ogg','SFX/SCP/939/0Alert3.ogg','SFX/SCP/939/0Attack1.ogg','SFX/SCP/939/0Attack2.ogg','SFX/SCP/939/0Attack3.ogg','SFX/SCP/939/0Lure1.ogg','SFX/SCP/939/0Lure2.ogg','SFX/SCP/939/0Lure3.ogg','SFX/SCP/939/0Lure4.ogg','SFX/SCP/939/0Lure5.ogg','SFX/SCP/939/0Lure6.ogg','SFX/SCP/939/0Lure7.ogg','SFX/SCP/939/0Lure8.ogg','SFX/SCP/939/0Lure9.ogg','SFX/SCP/939/0Lure10.ogg','SFX/SCP/939/1Alert1.ogg','SFX/SCP/939/1Alert2.ogg','SFX/SCP/939/1Alert3.ogg','SFX/SCP/939/1Attack1.ogg','SFX/SCP/939/1Attack2.ogg','SFX/SCP/939/1Attack3.ogg','SFX/SCP/939/1Lure1.ogg','SFX/SCP/939/1Lure2.ogg','SFX/SCP/939/1Lure3.ogg','SFX/SCP/939/1Lure4.ogg','SFX/SCP/939/1Lure5.ogg','SFX/SCP/939/1Lure6.ogg','SFX/SCP/939/1Lure7.ogg','SFX/SCP/939/1Lure8.ogg','SFX/SCP/939/1Lure9.ogg','SFX/SCP/939/1Lure10.ogg','SFX/SCP/939/2Alert1.ogg','SFX/SCP/939/2Alert2.ogg','SFX/SCP/939/2Alert3.ogg','SFX/SCP/939/2Attack1.ogg','SFX/SCP/939/2Attack2.ogg','SFX/SCP/939/2Attack3.ogg','SFX/SCP/939/2Lure1.ogg','SFX/SCP/939/2Lure2.ogg','SFX/SCP/939/2Lure3.ogg','SFX/SCP/939/2Lure4.ogg','SFX/SCP/939/2Lure5.ogg','SFX/SCP/939/2Lure6.ogg','SFX/SCP/939/2Lure7.ogg','SFX/SCP/939/2Lure8.ogg','SFX/SCP/939/2Lure9.ogg','SFX/SCP/939/2Lure10.ogg','SFX/SCP/939/2Lure11.ogg','SFX/SCP/939/attack.ogg','SFX/General/Elevator/Beep.ogg','SFX/General/Elevator/Moving.ogg','SFX/Door/Door2Open1_dist.ogg','SFX/Music/Room3Storage.ogg','SFX/Interact/LeverFlip.ogg','SFX/Door/ElevatorOpen1.ogg','SFX/Door/ElevatorOpen2.ogg','SFX/Door/ElevatorOpen3.ogg','SFX/Door/ElevatorClose1.ogg','SFX/Door/ElevatorClose2.ogg','SFX/Door/ElevatorClose3.ogg','SFX/Door/Door2Open1.ogg','SFX/Door/Door2Open2.ogg','SFX/Door/Door2Open3.ogg','SFX/Door/Door2Close1.ogg','SFX/Door/Door2Close2.ogg','SFX/Door/Door2Close3.ogg','SFX/Step/SCP/StepSCP1.ogg','SFX/Step/SCP/StepSCP2.ogg','SFX/Step/SCP/StepSCP3.ogg','SFX/Step/SCP/StepSCP4.ogg','SFX/SCP/1499/Enter.ogg','SFX/SCP/1499/Exit.ogg','SFX/SCP/1499/Triggered.ogg','SFX/SCP/1499/Idle1.ogg','SFX/SCP/1499/Idle2.ogg','SFX/SCP/1499/Idle3.ogg','SFX/SCP/1499/Idle4.ogg','SFX/Music/1499.ogg','SFX/Music/1499Danger.ogg','SFX/General/Slash1.ogg','SFX/General/Slash2.ogg','SFX/Character/D9341/Cough1.ogg','SFX/Character/D9341/Cough2.ogg','SFX/Character/D9341/Cough3.ogg','SFX/SCP/1123/Touch.ogg','SFX/Horror/Horror7.ogg','SFX/SCP/205/Enter.ogg','SFX/SCP/1048A/Shriek.ogg','SFX/Character/Scientist/EmilyScream.ogg','SFX/Music/1123.ogg','SFX/Door/1123DoorOpen.ogg','SFX/SCP/1123/Officer1.ogg','SFX/SCP/1123/Officer2.ogg','SFX/SCP/1123/Officer3.ogg','SFX/SCP/1123/Gunshot.ogg','SFX/SCP/1123/Horror.ogg','SFX/SCP/1048A/Growth.ogg','SFX/SCP/372/Rustle0.ogg','SFX/SCP/372/Rustle1.ogg','SFX/SCP/372/Rustle2.ogg','SFX/Room/Storeroom/Escape1.ogg','SFX/Room/Storeroom/Escape2.ogg','SFX/Room/Intro/173Vent.ogg','SFX/Horror/Horror0.ogg','SFX/General/LightSwitch.ogg','SFX/SCP/173/NeckSnap1.ogg','SFX/SCP/173/NeckSnap2.ogg','SFX/SCP/205/Horror.ogg','SFX/Interact/LeverFlip.ogg','SFX/Music/012Golgotha.ogg','SFX/Music/012.ogg','SFX/SCP/012/Speech1.ogg','SFX/SCP/012/Speech2.ogg','SFX/SCP/012/Speech3.ogg','SFX/SCP/012/Speech4.ogg','SFX/SCP/012/Speech5.ogg','SFX/SCP/012/Speech6.ogg','SFX/SCP/012/Speech7.ogg','SFX/SCP/1162/Exchange0.ogg','SFX/SCP/1162/Exchange1.ogg','SFX/SCP/1162/Exchange2.ogg','SFX/SCP/1162/Exchange3.ogg','SFX/SCP/1162/Exchange4.ogg','SFX/SCP/1162/BodyHorrorExchange1.ogg','SFX/SCP/1162/BodyHorrorExchange2.ogg','SFX/SCP/1162/BodyHorrorExchange3.ogg','SFX/SCP/1162/BodyHorrorExchange4.ogg','SFX/SCP/914/DoorClose.ogg','SFX/SCP/914/DoorOpen.ogg','SFX/SCP/914/PlayerDeath.ogg','SFX/SCP/914/PlayerUse.ogg','SFX/SCP/914/Refining.ogg','SFX/General/Gunshot.ogg','SFX/General/BulletHit.ogg','SFX/Character/D9341/Heartbeat.ogg',
  ...[0,1,2,3,4].flatMap(i=>['SFX/Character/D9341/breath'+i+'.ogg','SFX/Character/D9341/breath'+i+'gas.ogg']),
  ...[0,1,2,3].map(i=>'SFX/Character/D9341/BloodDrip'+i+'.ogg'),
];
const AMB_FILES = { 4:'SFX/Ambient/Room ambience/ventilation.ogg' };   // RoomAmbience table index 4 (MapSystem.bb)
async function boot(){
  const go = $('go'), warn = $('lockwarn');
  const tick = setInterval(()=>{ go.textContent = 'LOADING ' + Math.round(Eng.progress()*100) + '%'; }, 120);
  try{
    Eng.init(view);
    await Eng.loadManifest();
    await Eng.loadMaterials('Data/materials.ini');
    audio();
    const roomP = (async () => { const sd = window.__menuSeed || new URLSearchParams(location.search).get('seed') || String(Math.floor(Math.random()*1e9)); MAP = generateMap(sd); addIntroRoom(); const r = await Eng.loadRoom('GFX/map/173_opt.rmesh', { defer:true }); for(const R of MAP.rooms){ if(R.start) continue; await Eng.loadRoom(R.file, { into:r, x:R.wx, z:R.wz, yaw:R.angle, defer:true, wpOut: R.intro ? INTRO_WP : undefined }); } Eng.finishRoom(r); DOOR_SPECS.push(...MAP.doors); if(MAP.r914) DOOR_SPECS.push(...make914Doors(MAP.r914)); DOOR_SPECS.push(...makeSpecialDoors(MAP.rooms)); return r; })();
    const sndP = Eng.audio.loadAll([...SOUND_LIST, ...Object.values(AMB_FILES)]);
    ROOM = await roomP;
    // item models (shared meshes, per-template texture override)
    const tex = {};
    for(const [k,[path,sc,texPath]] of Object.entries(MODEL)){
      const base = await Eng.loadModel(path, ['GFX/items']);
      let parts = base.parts;
      if(texPath){ const t = await Eng.getTexture(texPath, ['GFX/items','']); parts = parts.map(p=>Object.assign({}, p, { tex:t, color:[1,1,1,1] })); }
      tex[k] = { mdl:{ parts }, sc };
    }
    window.__ITEMMODEL = tex;
    await loadDoors();
    await load914();
    try{ await load012(); }catch(e){ console.warn('012 assets', e); }
    try{ await load205(); }catch(e){ console.warn('205 assets', e); }
    try{ await load372(); }catch(e){ console.warn('372 assets', e); }
    for(const [k,m] of Object.entries(tex)) TPL[k].mdlData = m;
    await sndP;
    for(const e of ROOM.sounds){ const f = AMB_FILES[e.id]; if(f) AMB.push({ file:f, x:e.x, y:e.y, z:e.z, range:e.range, h:null }); }
    for(const k of Object.keys(ASSETS)){ const r = Eng.real(ASSETS[k]); ASSETS[k] = r ? encodeURI(r) : ''; }
    $('blinkic').src = ASSETS.hud_blinkicon; $('stamic').src = ASSETS.hud_sprinticon; $('hand').src = ASSETS.hud_hand;
    resetState();
    if(INTRO.p) await Promise.race([INTRO.p, new Promise(r => setTimeout(r, 25000))]);
    for(const it of items){ const m = it.t.mdlData; if(m){ it.mdl = m.mdl; it.sc = m.sc; } }
    clearInterval(tick); go.disabled = false; go.textContent = 'ENTER THE CHAMBER';
    requestAnimationFrame(frame);
  }catch(e){
    clearInterval(tick); console.error(e);
    go.textContent = 'FAILED TO LOAD';
    warn.textContent = (location.protocol === 'file:' ? 'This page must be served over HTTP (run start_server.bat / start_server.sh in this folder, then open http://localhost:8000). ' : '') + String(e.message || e);
  }
}
window.__scp = { E49, INTRO, S, Eng, spawn173Free, E939, D1499, enter1499, E2S2, DOORS, E012, E205, N372, E1048, B1048, E1123, trigger1123, Inventory, setHit1(){ mouseHit1 = true; }, update1162, use1123, updateScpFx, in1123Room, get M914(){ return M914; }, use914, spawnItem, NAV, get MAP(){ return MAP; }, DOORS, useDoor, CON, conRun, setConsole, S, Inventory, get items(){return items;}, keys, hit, TPL, setF:(v)=>{F=v;}, pickItem, shoot, dropItem, kill, get F(){return F;}, Eng, get ROOM(){return ROOM;} };

// ---------------- Main menu (port of Menu.bb UpdateMainMenu; DOM instead of Blitz draw calls) ----------------
const MENU = (() => {
  const root = document.getElementById('menu'); if(!root) return null;
  const stage = document.getElementById('stage');
  const U = n => 'calc(var(--u)*' + n + ')';
  const place = (el, x, y, w, h) => { const s = el.style; s.left = U(x); s.top = U(y); if(w!==undefined){ s.width = U(w); s.height = U(h); } return el; };
  const mk = (cls, parent, txt) => { const e = document.createElement('div'); e.className = cls; if(txt!==undefined) e.textContent = txt; (parent||root).appendChild(e); return e; };
  function fit(){ root.style.setProperty('--u', (stage.clientHeight / 1024) + 'px'); }
  fit(); addEventListener('resize', fit); setInterval(fit, 700);

  // sounds / music
  const clickSnd = () => { try{ const a = new Audio('SFX/Interact/Button.ogg'); a.volume = .7; a.play().catch(()=>{}); }catch(e){} };
  let music = null, musicOn = false;
  function startMusic(){
    if(musicOn) return; musicOn = true;
    try{ music = new Audio('SFX/Music/Menu.ogg'); music.loop = true; music.volume = .5; music.play().catch(()=>{ musicOn = false; }); }catch(e){}
  }
  function stopMusic(){
    if(!music) return; const m = music; music = null;
    const t = setInterval(()=>{ m.volume = Math.max(0, m.volume - .05); if(m.volume <= 0){ m.pause(); clearInterval(t); } }, 60);
  }
  root.addEventListener('pointerdown', startMusic);
  root.addEventListener('keydown', e => e.stopPropagation(), true);
  root.addEventListener('keyup', e => e.stopPropagation(), true);

  // static background layers
  const back = mk('mback'); const f173 = mk('m173'); const fx = mk('mfx'); const foot = mk('mfoot');
  const main = mk('mmain');

  // flickering text (Menu.bb: MenuBlinkTimer(1))
  const STRS = ["DON'T BLINK","DON'T BLINK","DON'T BLINK","Secure. Contain. Protect.","Secure. Contain. Protect.","You want happy endings? Fuck you.","You want happy endings? Fuck you.","You want happy endings? Fuck you.","Sometimes we would have had time to scream.","Sometimes we would have had time to scream.","Sometimes we would have had time to scream.","NIL","NO","black white black white black white gray","Stone does not care","9341","It controls the doors","e8m106]af173o+079m895w914","NIL","It has taken over everything","The spiral is growing",'"Some kind of gestalt effect due to massive reality damage."'];
  let bT0 = 1, bD0 = 0, t1 = 1, d1 = 0, sx = 800, sy = 300, str = '';
  const R = (a,b) => a + Math.floor(Math.random()*(b-a+1));
  let last = performance.now();
  function tick(){
    const now = performance.now(), dt = Math.min(100, now - last); last = now;
    if(root.style.display === 'none') return;
    const F = dt / (1000/70);
    // 173 blink
    f173.style.display = ((Math.floor(now) % bT0) >= R(0, bD0)) ? 'block' : 'none';
    if(R(1,300) === 1){ bT0 = R(4000, 8000); bD0 = R(200, 500); }
    t1 -= F;
    if(t1 < d1){
      fx.style.display = 'block'; fx.textContent = str; place(fx, sx + R(-5,5), sy + R(-5,5));
      if(t1 < 0){ t1 = R(700,800); d1 = R(10,35); sx = R(700,1000); sy = R(100,600); str = STRS[R(0, STRS.length-1)]; }
    } else fx.style.display = 'none';
  }
  setInterval(tick, 16);

  // widgets
  const frame = (parent, x, y, w, h) => { const f = mk('mframe', parent); place(f, x, y, w, h); mk('minner', f); return f; };
  const button = (parent, x, y, w, h, txt, big, fn) => {
    const b = mk('mbtn' + (big === false ? ' small' : ''), parent); place(b, x, y, w, h); mk('minner', b); mk('mtxt', b, txt);
    b.addEventListener('click', e => { e.stopPropagation(); clickSnd(); fn(); }); return b;
  };
  const tick_ = (parent, x, y, on, fn, locked) => {
    const t = mk('mtick' + (on ? ' on' : ''), parent); place(t, x, y, 20, 20); mk('minner', t);
    if(!locked) t.addEventListener('click', e => { e.stopPropagation(); clickSnd(); fn(!on); }); return t;
  };
  const input = (parent, x, y, w, h, val, max, fn) => {
    const i = document.createElement('input'); i.className = 'minput'; i.value = val; i.maxLength = max; i.spellcheck = false; i.autocomplete = 'off';
    parent.appendChild(i); place(i, x, y, w, h); i.addEventListener('input', () => fn(i)); return i;
  };
  const label = (parent, x, y, txt, color) => { const l = mk('mlabel', parent, txt); place(l, x, y); if(color) l.style.color = color; return l; };

  // state
  const DIFF = [
    { name:'Safe',   col:'rgb(120,150,50)', desc:'The game can be saved any time. However, as in the case of SCP Objects, a Safe classification does not mean that handling it does not pose a threat.', perma:false, aggr:false, save:'anywhere', other:0 },
    { name:'Euclid', col:'rgb(200,200,0)',  desc:'In Euclid difficulty, saving is only allowed at specific locations marked by lit up computer screens. Euclid-class objects are inherently unpredictable, so that reliable containment is not always possible.', perma:false, aggr:false, save:'screens', other:1 },
    { name:'Keter',  col:'rgb(200,0,0)',    desc:'Keter-class objects are considered the most dangerous ones in Foundation containment. The same can be said for this difficulty level: the SCPs are more aggressive, and you have only one life - when you die, the game is over. ', perma:true, aggr:true, save:'quit', other:2 },
    { name:'Custom', col:'rgb(255,255,255)', desc:'', custom:true, perma:false, aggr:true, save:'anywhere', other:1 },
  ];
  const OTHER = ['Easy','Normal','Hard'];
  const st = { tab:0, name:'', seed:'', intro:true, diff:0, loading:false };

  function randomSeed(){
    if(R(1,15) === 1) return ['NIL','NO','d9341','5CP_I73','DONTBLINK','CRUNCH','die','HTAED','rustledjim','larry','JORGE','dirtymetal','whatpumpkin'][R(0,12)];
    let s = ''; const n = R(4,8);
    for(let i=0;i<n;i++) s += (R(1,3) === 1) ? String(R(0,9)) : String.fromCharCode(R(97,122));
    return s;
  }

  function render(){
    main.innerHTML = '';
    if(st.loading){ renderLoading(); return; }
    if(st.tab === 0){
      ['NEW GAME','LOAD GAME','OPTIONS','QUIT'].forEach((t,i) => button(main, 159, 286 + 100*i, 400, 70, t, true, () => {
        if(i === 0){ st.seed = randomSeed(); st.tab = 1; render(); }
        else if(i === 1){ st.tab = 2; render(); }
        else if(i === 2){ st.tab = 3; render(); }
        else { try{ window.close(); }catch(e){} document.title = 'SCP – Containment Breach'; root.classList.add('quit'); main.innerHTML = ''; const q = mk('mlabel', main, 'You can close this tab now.'); place(q, 159, 300); }
      }));
      return;
    }
    // sub tabs: header frame + BACK
    frame(main, 159, 286, 400, 70);
    const title = ['','NEW GAME','LOAD GAME','OPTIONS'][st.tab]; const h = mk('mtxt big', main, title); place(h, 159, 286, 400, 70);
    button(main, 579, 286, 160, 70, 'BACK', false, () => { st.tab = 0; render(); });
    const x = 160, y = 376;
    if(st.tab === 1){
      frame(main, x, y, 580, 330);
      label(main, x+20, y+20, 'Name:');
      input(main, x+150, y+15, 200, 30, st.name, 15, i => { i.value = i.value.replace(/[:.\/\\<>|?"*]/g,''); st.name = i.value; });
      label(main, x+20, y+60, 'Map seed:');
      input(main, x+150, y+55, 200, 30, st.seed, 15, i => { st.seed = i.value; });
      label(main, x+20, y+110, 'Enable intro sequence:');
      tick_(main, x+280, y+110, st.intro, v => { st.intro = v; render(); });
      label(main, x+20, y+150, 'Difficulty:');
      DIFF.forEach((d,i) => { tick_(main, x+20, y+180+30*i, st.diff === i, () => { st.diff = i; render(); }); label(main, x+60, y+180+30*i, d.name, d.col); });
      frame(main, x+150, y+155, 410, 150);
      const D = DIFF[st.diff];
      if(D.custom){
        tick_(main, x+160, y+165, D.perma, v => { D.perma = v; if(v) D.save = 'quit'; render(); }); label(main, x+200, y+165, 'Permadeath');
        tick_(main, x+160, y+195, D.save === 'anywhere' && !D.perma, v => { D.save = v ? 'anywhere' : 'screens'; render(); }, D.perma); label(main, x+200, y+195, 'Save anywhere');
        tick_(main, x+160, y+225, D.aggr, v => { D.aggr = v; render(); }); label(main, x+200, y+225, 'Aggressive NPCs');
        const ar = mk('marrow', main); place(ar, x+155, y+251, 21, 21);
        ar.addEventListener('click', e => { e.stopPropagation(); clickSnd(); D.other = (D.other + 1) % 3; render(); });
        label(main, x+200, y+255, 'Other difficulty factors: ' + OTHER[D.other]);
      } else {
        const d = mk('mrow', main, D.desc); place(d, x+160, y+160, 390, 140);
      }
      button(main, x+420, y+350, 160, 70, 'START', true, begin);
    } else if(st.tab === 2){
      frame(main, x, y, 580, 296);
      label(main, x+20, y+20, 'No saved games.');
    } else if(st.tab === 3){
      frame(main, x, y, 580, 330);
      label(main, x+20, y+20, 'Master volume:');
      const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round((window.__masterVol ?? .9) * 100); r.className = 'mrange'; main.appendChild(r); place(r, x+200, y+18, 300, 24);
      r.addEventListener('input', () => { window.__masterVol = r.value / 100; if(music) music.volume = r.value/200; });
      label(main, x+20, y+70, 'Options such as graphics and controls');
      label(main, x+20, y+95, 'use the defaults of the original game');
      label(main, x+20, y+120, '(mouse: sensitivity 0, smoothing 1.0).');
      label(main, x+20, y+170, 'The map seed and the difficulty chosen under');
      label(main, x+20, y+195, 'NEW GAME define the generated facility.');
    }
  }

  // START → load the game with the seed, then reveal the in-game briefing screen
  function begin(){
    let seed = (st.seed || '').trim(); if(!seed) seed = String(Date.now() % 1000000000);
    window.__menuSeed = seed; window.__difficulty = DIFF[st.diff]; window.__saveName = st.name || 'untitled'; window.__intro = !!st.intro;
    st.loading = true; stopMusic(); render();
    try{ window.__boot(); }catch(e){ console.error(e); }
  }
  let lt = null, anyKey = null;
  const hook = e => { if(anyKey) anyKey(e); };
  document.addEventListener('keydown', hook, true); document.addEventListener('pointerdown', hook, true);
  // ---- loading screen (Menu.bb DrawLoading / InitLoadingScreens) ----
  let LS = null;
  async function loadLS(){
    if(LS) return LS;
    const t = await (await fetch('Loadingscreens/loadingscreens.ini')).text(); LS = []; let cur = null;
    for(let ln of t.split(/\r?\n/)){
      ln = ln.trim(); let m;
      if(ln[0] === '['){ cur = { title: ln.slice(1, -1), txt: [] }; LS.push(cur); }
      else if(cur && (m = /^([^=]+?)\s*=\s*(.*)$/.exec(ln))){
        const k = m[1].toLowerCase(), v = m[2];
        if(k === 'image path') cur.img = v; else if(/^text[1-5]$/.test(k)) cur.txt[+k[4]-1] = v;
        else if(k === 'disablebackground') cur.nobg = v.trim().toLowerCase() === 'true' || v.trim() === '1';
        else if(k === 'align x') cur.ax = /left/i.test(v) ? -1 : /right/i.test(v) ? 1 : 0;
        else if(k === 'align y') cur.ay = /top|up/i.test(v) ? -1 : /bottom|down/i.test(v) ? 1 : 0;
      }
    }
    LS.forEach(l => { l.txt = l.txt.filter(Boolean); });
    return LS;
  }
  const CWM_TXT = ["A very fine radio might prove to be useful.","ThIS PLaCE WiLL BUrN","You cannot control it.","eof9nsd3jue4iwe1fgj","YOU NEED TO TRUST IT","Look my friend in the eye when you address him, isn't that the way of the gentleman?","???____??_???__????n?","Jorge has been expecting you.","Jorge has been expecting you.","???????????","Make her a member of the midnight crew.","oncluded that coming here was a mistake. We have to turn back.","This alloy contains the essence of my life."];
  async function renderLoading(){
    main.innerHTML = '';
    let list = []; try{ list = await loadLS(); }catch(e){ console.warn('loading screens', e); }
    const ls = list.length ? list[R(0, list.length-1)] : { title:'', txt:[], nobg:true, ax:0, ay:0 };
    // loading screens were laid out for a 768-high screen: scale = stageHeight/768 → 4/3 u
    const L = n => 'calc(var(--u)*' + (n * 4/3) + ')';
    const sh = document.createElement('div'); sh.className = 'lscr'; main.appendChild(sh);
    const Hh = 768, cy = Hh/2;
    const pos = (el, x, y) => { el.style.left = x; el.style.top = y; return el; };
    const setImg = (img, src, w0) => {
      img.onerror = () => { if(!img.dataset.lc){ img.dataset.lc = 1; img.src = src.replace(/[^\/]+$/, m => m.toLowerCase()); } };
      img.src = src;
    };
    if(!ls.nobg){ const bg = document.createElement('img'); bg.className = 'lbg'; setImg(bg, 'Loadingscreens/loadingback.jpg'); sh.appendChild(bg); }
    if(ls.img){
      const im = document.createElement('img'); im.className = 'lpic'; setImg(im, 'Loadingscreens/' + ls.img);
      im.onload = () => { im.style.width = L(im.naturalWidth); im.style.height = L(im.naturalHeight);
        im.style.left = ls.ax < 0 ? '0' : ls.ax > 0 ? 'calc(100% - ' + L(im.naturalWidth) + ')' : 'calc(50% - ' + L(im.naturalWidth/2) + ')';
        im.style.top = ls.ay < 0 ? '0' : ls.ay > 0 ? 'calc(100% - ' + L(im.naturalHeight) + ')' : 'calc(50% - ' + L(im.naturalHeight/2) + ')'; };
      sh.appendChild(im);
    }
    const txt = (cls, y, str) => { const d = document.createElement('div'); d.className = 'ltxt ' + cls; d.style.top = 'calc(50% + ' + L(y) + ')'; d.textContent = str; sh.appendChild(d); return d; };
    const pct = txt('l1', -100, 'LOADING - 0 %'), title = txt('l2', 80, ls.title), body = txt('l3', 120, '');
    const bar = document.createElement('div'); bar.className = 'lbar'; bar.style.left = 'calc(50% - ' + L(150) + ')'; bar.style.top = 'calc(50% - ' + L(70) + ')'; bar.style.width = L(304); bar.style.height = L(20); sh.appendChild(bar);
    const segs = []; for(let i = 0; i < 29; i++){ const s = document.createElement('div'); s.className = 'lseg'; s.style.left = L(3 + 10*i); s.style.top = L(3); s.style.width = L(8); s.style.height = L(14); s.style.display = 'none'; bar.appendChild(s); segs.push(s); }
    const prompt = txt('l1', 0, 'PRESS ANY KEY TO CONTINUE'); prompt.style.top = 'calc(100% - ' + L(50) + ')'; prompt.style.display = 'none';
    let ti = 0, done = false, cwmStr = '';
    lt = setInterval(() => {
      const go = document.getElementById('go'); let p = 0;
      const m = /(\d+)%/.exec(go.textContent);
      if(/FAILED/.test(go.textContent)){ clearInterval(lt); pct.textContent = 'FAILED TO LOAD'; return; }
      if(!go.disabled) p = 100; else if(m) p = Math.min(99, +m[1]);
      pct.textContent = 'LOADING - ' + p + ' %';
      const n = Math.max(1, ls.txt.length);
      if(ls.title !== 'CWM' && p > (100 / n) * (ti + 1) && ti < n - 1) ti++;
      segs.forEach((s, i) => { s.style.display = (i < Math.floor(298 * (p/100) / 10)) ? 'block' : 'none'; });
      if(ls.title === 'CWM'){
        let g = ''; for(let i = 0, c = R(2,9); i <= c; i++) g += String.fromCharCode(R(48,122)); title.textContent = g;
        if(!cwmStr) cwmStr = CWM_TXT[R(0, CWM_TXT.length-1)];
        let s2 = cwmStr.split(''); for(let i = 0, c = R(10,15); i < c; i++) s2[R(0, s2.length-1)] = String.fromCharCode(R(130,250)); body.textContent = s2.join('');
      } else body.textContent = ls.txt[ti] || '';
      if(p === 100 && !done){
        done = true; prompt.style.display = 'block';
        if(ls.title !== 'CWM'){ try{ const a = new Audio('SFX/Horror/Horror8.ogg'); a.volume = .8; a.play().catch(()=>{}); }catch(e){} }
        setTimeout(() => { anyKey = e => {
          if(e.type === 'keydown' && ['Shift','Control','Alt','Meta'].includes(e.key)) return;
          anyKey = null; clearInterval(lt); root.style.display = 'none'; document.getElementById('go').click();
        }; }, 400);
      }
    }, 100);
  }
  render();
  return { st, render };
})();

window.__boot = boot;
if(new URLSearchParams(location.search).get("seed")){ const m = document.getElementById("menu"); if(m) m.style.display = "none"; boot(); }
})();
