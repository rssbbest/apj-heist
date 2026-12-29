# Chit Happens

[**Play Chit Happens at APJ**](https://nsut-apj-heist.vercel.app) | [Play Sports Complex](https://nsut-match-day.vercel.app) | [Sports source](https://github.com/rssbbest/nsut-games/tree/sports-complex)

Double-click **dist/Play.html** to play offline. Use Chrome or Edge with hardware acceleration. The root index.html is a source template.

## A run through APJ

The class rep has left four answer chits in APJ 1, 10, 7 and 11. Head to the bus near APJ 5 after taking all four. You have 150 seconds. Classroom strikes and guard warnings have separate counters. Guards check your ID and charge 100 Aura per catch. After two warnings the third guard catch confiscates your ID. The three deductions cover the normal 300 Aura loss. Use the back staircase to move between APJ 1 and 10. Each pair has its own flight (1/10, 2/9, 3/8, 4/7, 5/6). Check M for the plan. Gold slips appear only in those four rooms. The other seven rooms each offer one green cup of chai, eight seconds and an extra paper plane.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrows | Left stick |
| Enter, pick up, exit | E | Interact |
| Sit or stand | F, or E when prompted | Sit / Stand |
| Throw a distraction | Space | Plane |
| Map | M | Map |
| Pause | P or Escape | Pause |
| Answer quiz | 1, 2, 3 | Tap answer |

Guards also lock on, stop patrolling and watch your last known position. The suspicion sound means you have been spotted. A heartbeat speeds up as the red bar fills. Use Pause to mute or restore sound effects.

Lecturers pause at each part of the room. Once they spot you they stop scanning, track you and check the last place they saw you for about three seconds. The red bar measures immediate detection. Doubt carries across the run and grows faster if you move or throw a plane while watched. The closest chair gets a green ring when free or a red ring when taken. You cannot displace an existing student. Stop at a nearby empty seat with F to hide and lose 10 percentage points per second. F again returns you to your original spot. The bus clock keeps running.

Below 60% doubt, getting caught by a lecturer gives you seven seconds to choose an excuse with 1, 2, 3 or a tap. A convincing answer preserves the chance and buys 3.5 seconds. A lecturer accepts one excuse per room. Each successful excuse sets a lasting 18-point minimum per pass for the rest of the run. Guards and CCTV do not accept excuses.

Hide behind furniture or leave the coloured sight cones before the detection meter fills. Planes distract people for 3.25 seconds. CCTV continues watching. The APJ 11 blackout is a good time to move.

## Scoring

First win +500 Aura, repeat +100, loss −300. One five-second surprise quiz on the second chit changes Aura by ±50 when the run ends. Every new run starts at 0 Aura. The HUD counts only guard fines and the quiz bonus or penalty from this run. The results screen includes the win or loss reward. Lifetime Aura, best score, wins and card eligibility use local browser storage. They belong to this standalone game and do not update the campus website.

## Project

Node 22.12+ and npm are for development only. Run npm ci once on a new machine. Run npm test for rules and path tests, npm run build for the standalone build and npm run preview for the Edge screenshots. The preview requires installed Microsoft Edge. npm run format formats sources.

- src/map.js defines paired doors, corridors, elevations and wayfinding.
- src/logic.js handles collisions, visibility, patrols, timers and rewards.
- src/sound.js synthesizes footsteps, the alert, heartbeat and other effects.
- src/attention.js defines gaze, seat slots and excuses.
- src/models.js builds characters and procedural geometry.
- src/campus.js builds the connected hall and classroom interiors.
- src/view.js handles lighting, camera, animation and visibility meshes.
- src/atlas.js draws the map.
- src/main.js and src/style.css provide controls, interface and saves.
- tests includes logic tests, a simulated walk with active patrols and headless browser checks.

The layout is a playable interpretation of the supplied description. The stair dimensions and bus location are game design choices. South-facing entrances use a low cutaway to keep the player visible. Geometry, textures, dialogue and sound cues are generated in code. Three.js is MIT licensed and the build embeds its license. No footage or assets from the reference game are bundled.


## Deploy to Vercel

Import this repository at its root. The build produces dist/index.html for the site homepage and keeps dist/Play.html for offline use. The root index.html is the source template.
