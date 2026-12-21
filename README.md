# CHERRY RACER

A 1989-style arcade racer for C4 Cherry Cola. Drive a continuous route from the coast to the neon city before the 1:52 timer runs out. The four stages share one stretch of pseudo-3D road, with their own art, terrain, traffic density and scenery.

## Play locally

From this folder, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000). Use an HTTP server rather than opening the HTML file directly, because the game loads JavaScript modules. There is no build step, package install, external font, or network dependency in the game.

| Action | Keyboard | USB gamepad with standard mapping |
| --- | --- | --- |
| Steer | Left/Right or A/D | Left stick or D-pad |
| Accelerate | Up or W | A/Cross, right trigger, or D-pad Up |
| Brake | Down or S | B/Circle, left trigger, or D-pad Down |
| Start / confirm / race again | Enter or Space | Start |
| Pause / resume | P, Escape, or Enter | Start or Select |
| Fullscreen / sound / CRT | F / M / C | Use footer controls |

On phones, rotate to landscape for the best view. Slide your left thumb between the steering buttons and use your right thumb to hold Gas or Brake. Release Gas to coast. The rotate prompt can be dismissed to play in portrait. During initials entry, type a three-letter tag, or use left/right to select a slot and up/down to change its letter. Press Enter or Start to save. The five best scores are stored locally in the browser on that device and origin. Use the same URL and browser profile to keep them between sessions.

Holding the throttle down builds toward a higher top speed. At the top end, tight bends can push the car wide. Lift off or tap the brake before the curve, then get back on the gas as the road opens up. Watch for the corner cue and tire smoke. C4 turbo adds grip while the boost lasts, and the shoulder scrubs speed quickly.

Cherries are worth 100 points times the current multiplier; every third consecutive pickup raises it, up to ×8. Missing a cherry keeps the chain going, but collisions reset it. Passing cars earns 60 points, and fast close passes add 230 times the current multiplier. Cherry Cola cans add 300 points and trigger 3.75 seconds of turbo. During turbo, smashing through a traffic car blasts it off the road and adds 500 points times your multiplier. Finishing earns 2,400 points plus 65 points for each second left. The canyon sometimes has a rider on the road. Give that horse room.

The first hit damages the car and gives you a brief grace period. A C4 Cherry Cola pickup repairs the damage and activates turbo. A second hit while damaged causes a rollover and Game Over. The horse and Canmandos can wreck your car in one hit unless C4 turbo is active. Press R or choose Race Again on the crash screen for a short restart countdown.

The Nightfall Jump spans a broken stretch of road in Cherry City. Grab one of the three Cherry Cola cans on the approach and keep your speed over the lip. Steer through the airborne cherry trail and land for a 1,200-point bonus. Without the jump, the lower road scrubs speed and still takes you to the finish. Clear the jump to post a leaderboard score.

Near halfway, the Canmandos overtake you, ease off briefly, then cut across the lane. Brake or steer clear, or hit them while C4 turbo is active.

## Publish to GitHub Pages

Create a repository with the contents of this folder at its root. In the repository's Pages settings, deploy from the root of the default branch. All assets and modules use relative paths so the same files work at a project URL such as `/cherry-racer/`. Nothing in the game requires a backend.

## Raspberry Pi arcade setup

Copy this folder to the Pi and run the same localhost server from it. In the graphical session, open the URL in Chromium. For cabinet use, start Chromium with `--kiosk http://127.0.0.1:8000/?arcade=1`. The browser executable may be named `chromium` or `chromium-browser` depending on the OS image. Keep its normal persistent profile if you want scores to survive a reboot.

- A USB arcade encoder in **keyboard mode** can map joystick left/right to arrow keys, gas to Up, brake to Down, Start to Enter and pause to P. Use separate gas and brake buttons for comfortable driving.
- With a **gamepad encoder**, make sure its buttons and axes match `GAMEPAD` in [src/config.js](src/config.js). Nonstandard encoders may emit different button numbers; change that table or use keyboard mode.
- Some browser configurations require an initial keyboard, mouse, or touch gesture before audio plays, even if Start works on the controller. Have a wired Start key or accessible touch/mouse input available during setup.
- Use the 640 × 360 game at a 16:9 output resolution. For 4:3 cabinets, the game centers and letterboxes instead of stretching. Start with CRT off and confirm smooth play on your Pi before enabling it.

Physical Pi, encoder, display and speaker testing remains to be done on the final cabinet.

## Artwork and audio handoff

The generated title illustration is [assets/title.jpg](assets/title.jpg). The supplied transparent [Cherry Cola render](assets/cherry-cola-render.png) is sampled into the pixel pickup and roadside billboard. The billboard uses the supplied campaign art as a reference for its black grid, gold type, and racing stripes. The in-game cherry sprite is drawn from the supplied reference. Other Canvas art comes from original sprite and panorama shapes. To drop in a sprite, place a transparent PNG in `assets/` and set its relative `src` (remove `crop` when supplying a ready-to-use frame or sheet) in `ASSETS` in [src/config.js](src/config.js). The source image must contain tightly packed equal-sized frames in a single horizontal row. Frame sizes below are width × height. Keep each subject centered horizontally, with contact at the bottom of the frame. Use transparent backgrounds and hard pixel edges.

| Manifest key | Frame size | Frames and orientation |
| --- | ---: | --- |
| playerRoll | 144 × 136 | 4: tipped, on its side, upside down, wrecked upright |
| player | 132 × 68 | 1: rear view. Steering motion is applied by the renderer |
| traffic | 72 × 38 | 4: rear view, four paint variants |
| cherry | 32 × 34 | 1: front facing, pair of cherries; bobbing is rendered separately |
| can | 27 × 43 | 1: upright, front facing, Cherry Cola only |
| commandoJeep | 138 × 118 | 3: straight rear, rear three-quarter, and side view facing right |
| horse | 76 × 84 | 4: left stride, suspension, right stride, double kick |
| billboard | 164 × 92 | 14: one pair per slogan in `BILLBOARD_LINES`, with the left-shoulder pole first and right-shoulder pole second |
| palm | 77 × 128 | 1: upright with trunk at ground |
| cactus | 59 × 100 | 1: upright with base at ground |
| orchard | 91 × 105 | 1: cherry tree |
| lamp | 46 × 119 | 1: neon street lamp |
| finish | 164 × 40 | 1: checkered overhead banner |

[art.js](src/art.js) builds the placeholder sprites and backdrops. Replace `landscape()` with images sized 640 × 200 for the opaque sky and 768 × 100 for the transparent far/near panoramas. The panoramas repeat horizontally so their edges must tile. Provide both dusk and night city versions. The title image is a 16:9 illustration with space on the left for live title text.

[road.js](src/road.js) controls track profiles, scenery spacing, traffic and pickup spawns. [game.js](src/game.js) implements driving, collision, points, timer, HUD and interfaces. [audio.js](src/audio.js) is an independent Web Audio module that plays [Turbo Thrill](assets/turbo-thrill.mp3) and synthesizes the game’s sound effects; keep `unlock`, `mute`, `tick` and `effect` as the adapter interface when substituting licensed audio. The player car uses a custom rear-view sprite, and the can uses the supplied render. The optional pit-crew intro is not part of this build.

Title image generated with the built-in image tool. See [the prompt](assets/title-prompt.txt).
