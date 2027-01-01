<img src="docs/readme/banner_en.jpg" width="100%" alt="ai-yokai-house — Yokai Boarding House, teach chores by praise. Solo personal project, Dec 2026, a web game built with an AI coding tool (Claude). Useful work from 19 to 56% (good teacher, 7 days, mean of 60); teacher guessed 78% of the time (from behavior alone, chance 17%); no server (learning runs in the browser)">

<div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-learner_from_scratch-F7DF1E?logo=javascript&logoColor=black) ![three.js](https://img.shields.io/badge/three.js-r160-000000?logo=threedotjs&logoColor=white) ![Learning](https://img.shields.io/badge/learning-Bayesian_linear_regression-6A4C93) ![Node.js](https://img.shields.io/badge/Node.js-built--in_tests-339933?logo=nodedotjs&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-deployed-222222?logo=github&logoColor=white)

**Try it → [moriochoradio.github.io/ai-yokai-house](https://moriochoradio.github.io/ai-yokai-house/)**

[한국어](README.md) | **English**

</div>

> [!IMPORTANT]
> A solo personal project made with an AI coding tool (Claude). What I did and what AI did are listed [below](#work-split-with-ai). The sentence templates for speech and diaries are prewritten; what gets said and written comes from the values learned so far. The game itself is in Korean.

## At a glance

<table>
<tr><th width="130" align="left">Intent</th><td>Let people teach chores by praise and scolding to yokai (spirits of folklore) new to the human world, and watch them change according to the teaching</td></tr>
<tr><th align="left">Period · Team</th><td>Dec 30 – 31, 2026 · solo (31 commits before this cleanup)</td></tr>
<tr><th align="left">Stack</th><td>JavaScript (the learner is written without libraries) · three.js r160 · GitHub Pages. No server and no outside AI service</td></tr>
<tr><th align="left">My role</th><td><b>Proposed the heroines, a beginner snow woman and a cat-eared girl (my own idea), had the options for a character base compared, set the direction of the outfits and both hairstyles, created the public repository and deployed to GitHub Pages</b></td></tr>
<tr><th align="left">Key results</th><td>Seven days with a teacher who praises good work and scolds accidents takes useful work <b>from 19% to 56%</b> and accidents from 21% to 2% (simulated teacher, mean of 60)<br>Guessing which of six teachers raised her from behavior alone is right <b>281 times out of 360 (78%)</b>; chance is 17%<br><b>15 install-free tests</b> pass (run on 2026-12-31)</td></tr>
</table>

<p align="center">
<a href="#1-why-i-built-it">Why I built it</a> ·
<a href="#2-what-it-does">What it does</a> ·
<a href="#3-how-i-built-it">How I built it</a> ·
<a href="#4-results-and-limits">Results and limits</a> ·
<a href="#5-review">Review</a> ·
<a href="#code-and-running-it">Code and running it</a>
</p>

## 1. Why I built it

In most caring games, praise is a button that raises an affection number. Here praise and scolding really change what happens next. Praise at the wrong moment builds the wrong habit, and scolding alone never teaches what should be done.

| Problem | Today | This project |
|---|---|---|
| **Praise&nbsp;is&nbsp;just&nbsp;a&nbsp;number** | Press a button and affection goes up | Praise and scolding are shared out over what was just done, and change what is chosen next |
| **Scripted&nbsp;accidents** | Accident scenes are written in advance | They come from soup temperature, water on the floor, ice and strength combining |
| **Hidden&nbsp;thoughts** | You cannot tell why something was done | The mind screen shows the changed values as they are |

## 2. What it does

Seorin, a snow woman, moves in, and on the third morning cat-eared Nabi is found asleep in the kitchen. They choose their own chores; a day takes 2 – 3 minutes and ends with a diary. Every seventh day you only watch and get a report card, and on the fourteenth night Seorin writes a letter.

<img src="docs/readme/screens_en.jpg" width="100%" alt="Four game screens (the UI is in Korean). 1 Title screen: Seorin and Nabi side by side in the kitchen, with buttons to continue, start over and open the photo studio. 2 Frozen floor: Seorin and Nabi startled in a kitchen turned to ice. 3 Decorated kitchen: small lights, a snowflake mobile and a picture on the wall. 4 Photo studio: Seorin making a heart with both hands and Nabi with one hand raised">

<p align="center"><sub>1 is the deployed page, captured on 2026-12-31 in a browser that cannot run 3D, so it shows pictures and text. 2 – 4 are scenes framed and shot with the game's own drawing code.</sub></p>

| User | What they can do |
|---|---|
| **Someone teaching** | Teach with praise `1`, scolding `2`, demonstrations `3` (three a day) and snacks `4` (two a day). `Tab` chooses who to talk to. Nabi only listens well while her tail is up |
| **Someone watching** | See what was learned through the diary, report card, accident album and mind screen |
| **Someone decorating** | Meet the goal of the day to collect kitchen decorations, and choose poses and faces in the photo studio to save as a picture |
| **Someone who wants to get closer** | On the title screen or at night, **곁에 있기** (Stay close) lets you hold eye contact, high-five and play rock-paper-scissors with Seorin and Nabi, give gifts and pick outfits. Names and lines change as you grow closer; what they learned does not |
| **Someone poking them** | Click Seorin or Nabi and the reaction depends on how close you are. It does not affect learning |

## 3. How I built it

A Bayesian linear regression that predicts the teacher's reaction (it adjusts both how much praise a chore will get and how sure that is) changes inside the browser with every reaction. Human reactions are taken to be about 0.2 to 4 seconds late, and credit is shared over the chores in that window. Strength is learned per thing touched, such as water, food or dishes, so learning to wash dishes gently also makes mopping gentler. The framework comes from TAMER (Knox and Stone, 2009).

```mermaid
flowchart LR
    R[Heroines proposed · look decided<br/>beginner snow woman and cat ears] --> A[Inborn habits<br/>full strength · play]
    A --> B[Look at the situation<br/>choose a chore and strength]
    B --> C[Kitchen physics<br/>soup · water · ice · dishes]
    C --> D[Teacher's reaction<br/>praise · scold · demonstrate]
    D --> E[Learn<br/>Bayesian linear regression]
    E --> B
    C --> F[Diary · accident album<br/>report card · letter]
    F --> P[Deploy<br/>GitHub Pages]
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class R,P mine
    class A,B,C,D,E,F plain
```

<p align="center"><sub>Thick red border = steps I decided · gray = parts made with the AI coding tool (Claude)</sub></p>

**Some things were put in beforehand.** Inborn habits, the list of situations she can see and chores she can do, the working motions and the pathfinding are not learned. She is drawn a little more to a pot about to boil over and to finished soup from the start, and she slightly notices wasted effort, such as stirring an empty pot, without being told. All of it is in the [development notes](docs/development.md#배우는-방법) (in Korean).

### Work split with AI

| | Work |
|---|---|
| **AI&nbsp;coding&nbsp;tool** | Designing the game rules and the learning method, code, tests and measuring, character drafts and 3D art, lines and diary sentences, the docs and this README cleanup |
| **Me** | Proposed a beginner snow woman and a cat-eared character instead of the suggested "beginner android". Had a VRoid base compared and set the direction of the outfits. Decided on Seorin's wavy hair and a character with a long straight hime cut. Created the public repository and turned on GitHub Pages to deploy it |

<table>
<tr><th width="90" align="left">Situation</th><td>When a program did the teaching in the real game, screen included, the time between soup being done and burning was too short, and <b>not one bowl of soup came out in five days</b>.</td></tr>
<tr><th align="left">Action</th><td>Boiling was slowed, and she was made a little more drawn to a pot about to boil over and to finished soup (commit <code>c3b5c70</code>). The notes state that this pull was put in, not learned.</td></tr>
<tr><th align="left">Result</th><td>In 6 houses run for seven days each, praising and scolding by results alone gave <b>0.2 – 1 bowl</b> a day, and telling her beforehand plus demonstrating gave <b>1.2 – 2.3 bowls</b>.</td></tr>
</table>

## 4. Results and limits

| Item | Result |
|---|---|
| By&nbsp;way&nbsp;of&nbsp;teaching | Useful work, day one to day seven: good teacher **19 → 56%** · praises anything **7 → 4%** · only scolds **20 → 14%** · praises freezing **6 → 0%** · reacts 6.5 seconds late **12 → 9%** · says nothing **12 → 13%** (60 Seorins per simulated teacher) |
| Who&nbsp;taught&nbsp;her | Guessing among six teachers from the last three days of behavior: **281 of 360 right (78%)**, chance 17%. The late-reacting teacher was guessed only 20 times out of 60 |
| Learning&nbsp;by&nbsp;watching | With only Seorin taught and not a word to Nabi, Nabi's useful work still rises from 9% to 18%. If she cannot see, it goes from 7% to 7% (60 houses each) |
| Measuring&nbsp;again | `node tools/trial.cjs 60 7`, run again on 2026-12-31, matches the [saved output](docs/trial.txt) **character for character** |
| Automated&nbsp;tests | **All 44 pass**: 15 tests of the kitchen rules and the learner, 9 of the closeness panel's counting and lines, 6 of the hand shapes and wrists, and 14 that cover the screen, longer stays and gestures (Node 24, 2027-01-01) |

> [!WARNING]
> **Limits** — There is no record yet of a real person teaching; every number above comes from rule-based teachers. Even the best-taught Seorin scores 60 – 66, short of the ideal order that knows all the kitchen rules (82), and she does not learn to plan ahead for boiling, serving and clearing. The test in the real game covers only 6 houses, so its values jump around. The browser used for this cleanup cannot run 3D, so how smoothly it moves was not seen, and sound and real phones were not checked either.

## 5. Review

Running simulated teachers led to several fixes in the game. When every stir of the soup was praised she stirred all day, with 93% useful work but a score in the 30s, so stirring finished soup again no longer counts as useful. The face was first sculpted in code alone, dropped because it looked stiff, and rebuilt on a VRoid sample model.

**If I did it again**, I would collect records of people teaching by hand and see whether the numbers measured with simulated teachers hold up.

## Code and running it

| Location | Contents |
|---|---|
| [`src/house.js`](src/house.js) · [`src/mind.js`](src/mind.js) | Kitchen physics and chores · the learner and inborn habits |
| [`src/play.js`](src/play.js) · [`src/lines.js`](src/lines.js) | Flow of a day, physical work, diary · lines and album titles |
| [`kit/`](kit) · [`heroines/`](heroines) | Toolkit for cartoon-style 3D characters · Seorin and Nabi |
| [`tools/trial.cjs`](tools/trial.cjs) | The simulated-teacher test |

```bash
git clone https://github.com/MoriochoRadio/ai-yokai-house.git
cd ai-yokai-house
start index.html                                       # Windows. Use open on macOS, xdg-open on Linux
node --test tests/house.test.cjs tests/mind.test.cjs tests/bond.test.cjs tests/hands.test.cjs   # 30 tests, nothing to install
npm run trial                                          # simulated teachers, nothing to install
npm install && npm test                                # all 44, screen included
```

A browser is all it takes to play; there is nothing to install, no login and no key. The game saves at the end of each day, only in the player's browser, and can be erased in the settings.

## More

| Document | Contents |
|---|---|
| [Teaching&nbsp;test&nbsp;results](docs/results.md) | Day-by-day tables per teacher, Nabi, the test in the real game, what was not checked (in Korean) |
| [Development&nbsp;notes](docs/development.md) | Folders, learning method, help given, art, addresses useful for testing (in Korean) |
| [Full&nbsp;project&nbsp;notes](docs/프로젝트_기록.md) | The entire previous README (the lodgers and their faces, what each button does; in Korean) |

<sub>External material: three.js (MIT) · VRoid sample model HairSample_Female (CC0) · fonts Do Hyeon, Gowun Dodum and Gaegu (OFL 1.1, loaded from Google Fonts) · all characters are adults · code [MIT License](LICENSE) · third-party items [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)</sub>
