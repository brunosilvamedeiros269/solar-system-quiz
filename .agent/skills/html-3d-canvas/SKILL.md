---
title: HTML 3D Canvas with Three.js
description: Create a high-performance 3D canvas using Three.js in a Vite project
---

# HTML 3D Canvas with Three.js

This skill provides the standard approach for creating a 3D canvas using Three.js within a Vite project. When using this skill, follow these best practices for setup, rendering, and optimization.

## 1. Installation

First, ensure the user has the required packages installed:
```bash
npm install three
```

## 2. Basic Scene Setup

A standard Three.js setup requires a Scene, Camera, and Renderer. Add the canvas to `index.html`:

```html
<!-- index.html -->
<canvas id="webgl-canvas"></canvas>
```

Add CSS to ensure the canvas takes up the full screen or its container:

```css
/* style.css */
#webgl-canvas {
  position: absolute; /* or fixed, depending on use case */
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: -1; /* Send to background if used as a backdrop */
  outline: none;
}
```

## 3. Initialization Script

In your JavaScript file (e.g., `main.js`), import Three.js and initialize the core components:

```javascript
import * as THREE from 'three';

// 1. Canvas and Scene
const canvas = document.querySelector('#webgl-canvas');
const scene = new THREE.Scene();

// 2. Camera Configuration
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight
};

const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100);
camera.position.z = 3;
scene.add(camera);

// 3. Object (Example: Cube)
const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshNormalMaterial(); // Good for debugging
const mesh = new THREE.Mesh(geometry, material);
scene.add(mesh);

// 4. Renderer Initialization
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  alpha: true, // Transparent background if needed
  antialias: true // Smoother edges
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Performance optimization

// 5. Handling Window Resize
window.addEventListener('resize', () => {
  // Update sizes
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  // Update camera
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  // Update renderer
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// 6. Animation Loop
const clock = new THREE.Clock();

const tick = () => {
  const elapsedTime = clock.getElapsedTime();

  // Update objects (Rotation example)
  mesh.rotation.y = elapsedTime * 0.5;
  mesh.rotation.x = elapsedTime * 0.2;

  // Render
  renderer.render(scene, camera);

  // Call tick again on the next frame
  window.requestAnimationFrame(tick);
};

tick(); // Start the loop
```

## Best Practices

1. **Performance**: Always limit the pixel ratio to 2 (`Math.min(window.devicePixelRatio, 2)`) to avoid performance drops on high-density screens (like mobile devices).
2. **Dispose**: When dynamically removing objects, geometries, or materials from the scene, ensure you call their respective `.dispose()` methods to free up GPU memory.
3. **Lighting**: If using reactive materials (like `MeshStandardMaterial`), you must add lights (`AmbientLight`, `DirectionalLight`, etc.) to the scene, otherwise the objects will appear black.
4. **Vite Specifics**: Three.js handles its own assets slightly differently, but when importing textures in Vite, prefer importing them directly to get the correct URL during build time:
   ```javascript
   import colorTexture from './assets/textures/color.jpg';
   const textureLoader = new THREE.TextureLoader();
   const texture = textureLoader.load(colorTexture);
   ```
