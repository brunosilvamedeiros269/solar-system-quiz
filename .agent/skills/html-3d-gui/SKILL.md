---
title: HTML UI Over 3D Canvas
description: How to build and structure HTML-based graphical user interfaces on top of a Three.js canvas.
---

# HTML UI Over 3D Canvas

While Three.js provides `CSS2DRenderer` and `CSS3DRenderer` for placing HTML elements *inside* 3D space, standard Heads-Up Displays (HUDs), menus, scoreboards, and typical app GUIs should be pure HTML/CSS layered *on top* of the WebGL canvas using standard CSS positioning.

## 1. Document Structure

The most critical step is the HTML/CSS layout. You need a wrapper that contains both the canvas layer and the UI layer.

### HTML

```html
<div id="game-container">
  <!-- The base WebGL Layer -->
  <canvas id="webgl-canvas"></canvas>

  <!-- The UI Overlay Layer -->
  <div id="ui-layer">
    
    <!-- Top HUD Example -->
    <header class="hud-header">
      <div class="score">Score: <span id="score-val">0</span></div>
      <div class="health">HP: <span id="health-val">100</span></div>
    </header>

    <!-- Main Menu Example -->
    <div id="main-menu" class="overlay-panel">
      <h1>Start Game</h1>
      <button id="start-btn">Play Now</button>
    </div>

  </div>
</div>
```

### CSS Styling

```css
/* Container holds everything and prevents scrolling */
#game-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: #000;
}

/* Base Canvas */
#webgl-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1; /* Lowest z-index */
  outline: none;
}

/* The invisible container stretching over the canvas to hold UI elements */
#ui-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 10; /* Higher than canvas */
  
  /* CRITICAL: Allow clicks to pass through empty UI space to the 3D canvas underneath */
  pointer-events: none; 
}

/* Re-enable pointer events for actual interactive UI elements */
.hud-header, .overlay-panel, button {
  pointer-events: auto; 
}

/* General UI Styling */
.hud-header {
  display: flex;
  justify-content: space-between;
  padding: 20px;
  color: white;
  font-family: sans-serif;
  text-shadow: 1px 1px 2px black;
}

.overlay-panel {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.8);
  padding: 40px;
  border-radius: 10px;
  text-align: center;
  color: white;
}

button {
  padding: 10px 20px;
  font-size: 1.2rem;
  cursor: pointer;
}
```

## 2. Bridging JavaScript Logic

Decouple your Three.js logic from your UI logic. Create a simple event-driven system or use UI update functions that your Game Loop can call.

```javascript
// ui.js (or handled directly in main logic)

const UI = {
  scoreEl: document.getElementById('score-val'),
  healthEl: document.getElementById('health-val'),
  menuEl: document.getElementById('main-menu'),
  startBtn: document.getElementById('start-btn'),

  init(startGameCallback) {
    this.startBtn.addEventListener('click', () => {
      this.hideMenu();
      startGameCallback();
    });
  },

  updateScore(newScore) {
    this.scoreEl.innerText = newScore;
  },

  updateHealth(newHealth) {
    this.healthEl.innerText = newHealth;
    if (newHealth <= 20) {
      this.healthEl.style.color = 'red';
    }
  },

  showMenu() {
    this.menuEl.style.display = 'block';
  },

  hideMenu() {
    this.menuEl.style.display = 'none';
  }
};

export default UI;
```

### Integration in Game Loop

```javascript
import UI from './ui.js';
import * as THREE from 'three';

let gameState = {
  active: false,
  score: 0,
  health: 100
};

// 1. Initialize UI with a callback to start the game
UI.init(() => {
  gameState.active = true;
  gameState.score = 0;
  gameState.health = 100;
  UI.updateScore(gameState.score);
  UI.updateHealth(gameState.health);
  
  // E.g., spawn player into Three.js scene here
});

// 2. Main Game Loop
function gameLoop() {
  requestAnimationFrame(gameLoop);

  if (gameState.active) {
    // Game is running, update logic
    
    // Example: Player found a coin
    // gameState.score += 10;
    // UI.updateScore(gameState.score);

    // Example: Player died
    if (gameState.health <= 0) {
      gameState.active = false;
      UI.showMenu(); // Show Game Over menu
    }
  }

  // renderer.render(scene, camera);
}

gameLoop();
```

## Best Practices

1. **Pointer Events**: Using `pointer-events: none;` on the main UI wrapper container and `pointer-events: auto;` on specific buttons/panels is the absolute best way to ensure OrbitControls, Raycasters, or custom mouse dragging on the 3D canvas still works seamlessly through the UI.
2. **React/Vue Integration**: If you are using React or Vue, the concept is identical. Keep the `<canvas>` entirely separate from the React/Vue component tree if you're using Vanilla Three.js, or use `react-three-fiber` if you want them tightly coupled. If keeping them separate, use a State Manager (like Zustand, Redux, or Vuex) to let the 3D engine trigger state changes that the UI framework reacts to without direct DOM manipulation.
3. **Responsive UI**: WebGL canvases scale easily, but UI is rigid. Always use CSS `flexbox`, `grid`, `vmin`, `vmax`, or percentages to ensure your layout overlays correctly regardless of phone or desktop browser window resizing.
