SCP - CONTAINMENT BREACH · WEB PORT  (real room / models / textures / sounds)
=============================================================================
Play:   needs to be served over HTTP (browsers block fetch() from file://)
          Windows:   double-click  start_server.bat
          Mac/Linux: ./start_server.sh      (or: python3 -m http.server 8000)
        then open  http://localhost:8000

What is real (taken unmodified, original file names and folders, from github.com/Regalis11/scpcb):
  GFX/map/173_opt.rmesh + 173_lm1/2.png + every texture it references   -> the room, loaded by an RMesh reader written from MapSystem.bb:LoadRMesh
  GFX/map/Props/*.x                                                      -> the room's prop models (monitors, lamps, chairs, ...)
  GFX/items/*.x / *.b3d (+ textures, INV*.jpg icons, doc173.jpg)          -> item models and inventory icons
  GFX/*.png                                                              -> HUD icons
  SFX/**/*.ogg                                                           -> footsteps, pick-up, heartbeat, breathing, gunshot, ambience
  Data/materials.ini                                                     -> footstep surface lookup
  manifest.json (generated)                                              -> lower-case -> real path table, because Blitz3D is case-insensitive and web servers are not

What is ported from the BlitzBasic source (js/game.js): MovePlayer (stamina, sprint, crouch, injuries, bloodloss, gravity),
MouseLook, blinking, items + 10-slot inventory, item use (first aid, vests, hazmat, gas mask, eyedrops, SCP-500, ...), Shoot() damage model,
LightVolume / fog from options.ini.  js/engine.js is a small WebGL2 engine (RMesh / DirectX .x incl. compressed / B3D readers, lightmapped
renderer, triangle-grid ellipsoid collision, WebAudio).

Controls: WASD move, Shift sprint, C crouch, Space blink, Tab inventory, click/E pick up, right-click/Q put away, H get shot, G god mode, R reset, F3 debug.
Touch: left thumb walk, right thumb look/tap to pick up, on-screen buttons.

LICENSE: SCP - Containment Breach is by Joonas Rikkonen (Regalis) / Undertow Games and contributors, licensed CC BY-SA 3.0.
This port is released under the same license (CC BY-SA 3.0) and is an unofficial fan port. Based on the work of the SCP Foundation community (scp-wiki.net).
See Credits.txt (from the repository) for the full credits.

TEST GUARD: walk into the chamber (past z=5) and the guard (GFX/npcs/guard.b3d) shouts and fires via the ported Shoot().

CONSOLE: press ` (backtick) or F4, or the CON button on touch. Type "help". Example: "guard off" / "guard on" / "guard toggle" / "guard reset" / "guard here".

DAMAGE FX: ported from Main.bb/NPCs.bb/Dreamfilter.bb - Shoot() one-frame camera jolt + LightVolume*1.2, feedback blur (BlurVolume), true camera roll, injury limp/zoom pulses, Kill() head-drop camera, death blur/fade. Not ported: muzzle-flash particle sprite.

DOORS: the six real CreateDoor calls of the 'start' room (MapSystem.bb), same positions, angles and open/locked states: containment door (open, big), 4 normal doors, one single-slab door. Two test changes: the west corridor door (10.6, 2.4) is a Level 3 keycard door with buttons, and the west end door (-2.5, 0.25) is unlocked. Console: door / door <n> open|close|toggle|lock|unlock.

MAP: RANDOM GRID (port of MapSystem.bb CreateMap)
- The start room sits at the bottom of an 18x18 grid (options.ini 'map size'); the hallway random walk, the 'force more ROOM1 / ROOM4 / ROOM2C'
  passes, shape + angle choice per cell and the east/south boundary doors are ported from CreateMap. Cells are 8 m (RoomSpacing).
- Rooms use the real generic zone-1 meshes from rooms.ini (endroom, room1archive, room2, room2_2..5, room2C, room2c2, room3, room3_2/3,
  room4, room4_2), picked by commonness. They are static: no FillRoom scripting (items, NPCs, tesla, elevators), and only zone-1 templates are used everywhere.
- Every opening that leads nowhere (e.g. the checkpoint stub at the end of a corridor) gets a LOCKED door (my rule; the original has nothing there).
  Doors between connected rooms are normal: closed, or open with a 1 in 5 chance like the original (Max(Rand(-3,1),0)).
- Seed: add ?seed=<text> to the URL for a repeatable map (the seed goes through Main.bb's GenerateSeedNumber, the RNG itself is not Blitz's).
- Console: 'map' prints the layout + your cell, 'seed <text>' reloads with that seed, 'door' lists every door.
- Distant rooms are not drawn (fog ends at ~15 m) but all collision stays loaded.

------------------------------------------------------------
S-NAV NAVIGATOR AND SCP-914
------------------------------------------------------------
S-NAV (Main.bb "navigator"/"nav" case): four variants - S-NAV 300, S-NAV, S-NAV 310, S-NAV Ultimate. Select one from the inventory
and the real Navigator.png HUD appears bottom-right, the screen darkens (darkA >= 0.5) and the map is drawn exactly like the
original: 24 px cells, one roombord image per side that has no neighbouring room, map centred on you, arrow = your heading.
- 300 and plain S-NAV only show rooms you have been near (MapFound: every room within 12 m); 310 and Ultimate show the whole map.
- 300 / plain: "MAP DATABASE OFFLINE" blinks; plain S-NAV is drawn in red. Battery drains 0.005*FPSfactor per tick while held (state <= 100);
  Ultimate (state 101) never drains. Battery meter uses GFX/navigator/batterymeter.png.
- Drag a 9V battery onto a navigator in the inventory to recharge it (original messages kept). 18V does not fit.
- Not ported: the Ultimate's SCP-173/106/096/049/895 detection circles (those NPCs do not exist in this port).

SCP-914: one random R1 room of the generated map becomes machineroom_opt.rmesh (rooms.ini [914], picked like SetRoom: 0.3 * #R1 rooms).
- Doors: intake + output booth doors (dir 4, no buttons) and the big keycard-2 door with the two buttons from FillRoom.
- Key (914key.x) and knob (914knob.x): look at them within 1.0 m (hand icon), hold the mouse button and drag left/right.
  The knob snaps to rough / coarse / 1:1 / fine / very fine; turn the key a half turn to start. On touch: tap the key/knob to grab, drag to turn, tap elsewhere to release.
- Cycle timings are the original ones: 2 s intake closes, 2.6 s death sound, 3 s, key returns at 6 s, 12 s items are refined and the booths open.
  Standing in the intake booth: Rough kills you (original death message), Coarse injures you, 1:1 inverts the mouse, Fine / Very fine = SCP-914 "super" effect, you are moved to the output booth.
- Use914 table ported for: gas mask, vest, hazmat suit, first aid kits, keycards 1-5, playing card/mastercard/quarter, S-NAV, batteries, eyedrops, SCP-500-01, document.
  Keycard odds are the original NORMAL-difficulty odds. Level 5 -> mastercard (no Omni card here). New items: Level 2/4/5 key cards, playing card,
  mastercard, quarters, electronic components, 18V battery, super gas mask, hazmat suit (fine), "super" eyedrops (eyes stuck shut for a long time).
- Quirks kept on purpose: the "is there an item in the intake booth" test in the original compares against 200 and 104 metres (no RoomScale),
  so ANY unpicked item in the world starts the cycle. Without it the key still turns but nothing starts.
- Not ported: decals left by Rough/Coarse refining, the documents lying around the room (only SCP-173 document exists), Pill/SCP-427/Origami results (those items pass through unchanged), 914 music.
- A first aid kit lies at its original spot in the room. The test room now has Level 2 key card and one of each S-NAV (row of items on the near side) to try this with.

------------------------------------------------------------
HUD (desktop) now copies DrawGUI of the real game
------------------------------------------------------------
No crosshair, no key-hint text. Blink/stamina bars use the original layout and BlinkMeter.jpg / StaminaMeter.jpg segments (scaled from a 1080-line screen),
30x30 boxed icons (red outline while eyes are irritated), the item pickup hand is HandSymbol2 and drifts towards the item like the original,
the centred hand appears for doors/buttons/914 and messages sit at screen centre + 200 px. Touch mode keeps its own layout.
Super gas mask (and the "fine" hazmat suit) refill stamina like Main.bb (+1 % of the missing stamina per tick), so sprinting is effectively endless.
S-NAV Ultimate never drains and shows no battery meter. 914 keycard-door buttons were fixed (the second button was placed relative to the room instead of the door).

Console on touch devices: SEND and CLOSE buttons next to the input line.

Decals: floor sprites (engine: E.addDecal, alpha-blended, 2*size wide like ScaleSprite). While bleeding (Bloodloss > 0) blood drops spawn under you exactly like MovePlayer
(blooddrop1/2.png, size Rnd(0.03,0.08)*Min(Injuries,3)); 914 Rough/Coarse leave decal1.png where an item was destroyed. Cleared on respawn.
Port addition: once Injuries <= 1.0, Bloodloss wears off (0.02/tick) so the pulsing zoom/heartbeat/blur from a partial heal go away; the original never lowers it again.

SPECIAL (SCP) ROOMS
Zone-1 special rooms are placed with the original CreateMap/SetRoom logic (roompj, 914, room1archive, room205, lockroom, room1162,
room2closets, room2testroom2, room2scps, room2storage, room2gw_b, room2sl, room012, room2scps2, room1123, room2elevator,
room3storage, room4info) using their real _opt.rmesh files. Their ground-floor doors (keycard levels, open/locked state, button
positions) and the items this port has (key cards, gas mask, batteries, S-NAV 300) come from each FillRoom block.
Not ported: events/NPCs, documents/SCP items that don't exist here, underground/upper-floor doors, lift/heavy door models
(plain doors are used), room1archive's level-6 card (uses level 5).

SCP ITEMS / DOCUMENTS (special rooms)
Real models, icons and document images: SCP-714 (ring: put on/take off), SCP-1025 (random book page, as in the original), SCP-860 key,
SCP-1123 skull, SCP-1499 mask, Night Vision Goggles (put on/off: removes darkness, green tint; also in the test room), cup, radio, clipboard,
Emily Ross' badge and the documents 372/939/1048/1048-A/714/427/1123/1162/1499/500. Pick-up/inventory work for all; effects exist for 714
and the goggles only (860/1123/1499 dimension events, radio, cup refills, etc. are not ported). The three hand/underground items are skipped.

SCP OBJECT FUNCTIONS (ported from Main.bb)
- SCP-714: stamina capped at 10 while worn; also blocks the 1025 and 1123 effects.
- SCP-1025: shows a random book page; reading it gives that illness (cold, chicken pox, lung cancer, appendicitis, asthma, cardiac arrest) with the
  original effects (cough sounds, stamina drain, itch/ache messages, asthma slowdown, heartbeat/blur/death). SCP-500 cures all.
- SCP-1123: touching it outside its room kills (original death message); inside its room it only flashes (the dream-room event is not ported).
- SCP-1499: original put-on progress bar and wear toggle (cancels gas mask / goggles, blocked by hazmat). The 1499 dimension is not ported.
Still not ported: SCP-860 forest, radio channels, clipboard contents, cup (SCP-294 only), SCP-427.

SCP-1162 (room1162): the hole at the right-hand wall works as in UpdateEvents.bb — click it with an inventory item for a random-slot trade
(Blitz operator precedence kept), empty slots cost 5 injuries for a random item (death above 15), and a 1-in-8 chance for a nostalgia item
(Lost Key, Coin, Movie Ticket, Old Badge; the Disciplinary Hearing paper has no image file in the data and is left out). Real sounds.

CONSOLE ADDITIONS
rooms                       list the special rooms of this seed with grid coordinates
tp <room|scp#|x,y>          teleport to a room: tp 914, tp 1162, tp 12, tp scps, tp roompj, tp 15,16 (old "tp x y z" still works)
scp                         list SCP items, aliases and teleports
give <item>                 now also accepts 714 1025 860 1123 1499 500 nvg nav 310 ultimate
disease <name|cure>         SCP-1025 illnesses: cold pox cancer appendicitis asthma cardiac, or cure

DEATH SCREEN: original DrawMenu death layout (pausemenu.jpg panel, Courier fonts, framed button) with a single Reset button.
SCP-012 (room012): underground door opens when you approach it, scroll platform rises, music, compulsion (forced turn/walk toward the scroll, heartbeat/blur/zoom),
the three writing stages with the original messages/sounds, death by blood loss. SCP-714 blocks it. Known issue: the paper on the scroll may render black.
Not ported: the lever model, the blinking light sprite, the severed hand.
Console: "ver" prints the build id.
