# Whac a Soc! | NSUT Arcade

[Play Whac a Soc](https://nsut-whac-a-soc.vercel.app) | [Play APJ](https://nsut-apj-heist.vercel.app) | [Play Sports Complex](https://nsut-match-day.vercel.app)

![Arcade cabinet with the five society mascots](cabinet.png)

Hit the most moles from your favourite society before the 30-second timer expires. GDG, DevCom, IEEE, TDS and Decode compete for your attention. Streaks boost points, but recruitment uses raw hits. Tied leaders enter sudden death. The first hit wins.

Use Q W E, A S D and Z X C for the three rows, or click the board. Enter starts a round, P pauses and M toggles sound. This is an unofficial campus game.

Open Play.html offline or run npm ci and npm run build to generate dist/index.html. Run node checks.cjs and npm test with Edge installed.

## Aura

Each hit earns 10 Aura. An empty strike costs 5 and breaks your streak. Every fifth consecutive hit adds 25. Your first recruitment by each society adds 100. Completed rounds update lifetime Aura in this browser. Replay starts the round at zero.

## Senior Challenge

At 22 and 10 seconds remaining, all five societies appear. Follow the order above the board within 4.5 seconds. The first sequence has three targets for 60 extra Aura, the second has four for 100. A wrong strike or timeout ends that challenge. Regular hits still count towards recruitment.

![Senior Challenge](challenge.png)
