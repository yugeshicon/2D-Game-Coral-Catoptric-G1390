# G1390 : Coral Catoptric

## 1. Project Overview
Coral Catoptric is a 2D underwater puzzle game where players tilt coral-mounted mirrors to guide sunlight beams into solar receivers. Complete each level by solving reflection puzzles while avoiding changing tide barriers.

## 2. Game Levels

| Level | Name | Difficulty |
|---|---|---|
| Level 1 | Shallow Reef Threshold | Introduction |
| Level 2 | Ebb & Flood Channel | Intermediate |
| Level 3 | Abyssal Prism Atoll | Advanced |

## 3. Main Features
- Interactive mirror tilting and sunlight reflection.
- Three challenging underwater puzzle levels.
- Multiple reflectors and solar receivers.
- Changing ebb and flood tide barriers.
- Moving buoyant mirrors and obstacles.
- Dual sunbeam challenges in Level 3.
- Timer and Reef Integrity tracking.
- Score and star rewards.
- Level progression and automatic saving.
- Sound effects and audio controls.

## 4. Game Controls

| Key / Input | Action |
|---|---|
| A / ← | Tilt Selected Mirror Left |
| D / → | Tilt Selected Mirror Right |
| Shift | Fine Mirror Adjustment |
| Tab | Select Next Mirror |
| Shift + Tab | Select Previous Mirror |
| 1–5 | Select Mirror Node |
| Mouse Drag | Aim Mirror |
| Mouse Wheel | Adjust Mirror Angle |
| P / Esc | Pause / Resume |
| R | Restart Level |
| Touch | Aim and Adjust Mirrors |

**Mobile:** Use touch controls to select and aim mirrors directly.

## 5. Technologies Used
- HTML5
- CSS3
- JavaScript (ES6)
- HTML5 Canvas
- Web Audio API
- Browser Local Storage

## 6. Project Structure

```text
G1390 - Coral Catoptric/
│
├── index.html
│
├── css/
│   └── styles.css
│
├── js/
│   ├── audio.js
│   ├── config.js
│   ├── input.js
│   ├── levels.js
│   ├── main.js
│   ├── physics.js
│   ├── renderer.js
│   ├── state.js
│   └── ui.js
│
└── README.md
```

## 7. How to Run
1. Download or clone the project.
2. Open the project folder in VS Code.
3. Open `index.html` using Live Server.
4. Play the game in your browser.

## 8. Progress Saving
The game uses Browser Local Storage to save unlocked levels, completed levels, best scores, stars, best times, and audio preferences.

**Note:** Clearing browser data may delete saved game progress.

## 9. Project Information

| Category | Details |
|---|---|
| Project Name | Coral Catoptric |
| Project Code | G1390 |
| Game Type | 2D Underwater Puzzle Game |
| Total Levels | 3 |
| Platform | Web Browser |
| Languages | HTML, CSS, JavaScript |

---

*Guide the sunlight. Master the mirrors. Restore the reef.*