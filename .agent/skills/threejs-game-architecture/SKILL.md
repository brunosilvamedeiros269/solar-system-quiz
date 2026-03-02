---
title: Three.js Game Development
description: How to build games with Three.js, including game loops, ECS, animations, and best practices.
---

# Three.js Game Development

When building a fully-featured game instead of just a 3D visualization, you need a structured architecture. A common approach is using an Entity-Component-System (ECS) along with a robust Game Loop and Animation System.

## 1. The Game Loop (Fixed Timestep)

Games require a stable frame rate to ensure physics and logic run consistently regardless of the user's monitor refresh rate (e.g., 60Hz vs 144Hz).

Use a fixed timestep accumulator for game logic, while rendering runs as fast as `requestAnimationFrame` allows.

```javascript
import * as THREE from 'three';

const clock = new THREE.Clock();
const TIME_STEP = 1 / 60; // 60 updates per second
let accumulator = 0;

function gameLoop() {
  requestAnimationFrame(gameLoop);
  
  const frameTime = clock.getDelta();
  
  // Cap frameTime to prevent 'spiral of death' when lagging
  accumulator += Math.min(frameTime, 0.25); 

  while (accumulator >= TIME_STEP) {
    updateLogic(TIME_STEP); // ECS Systems, Physics, etc.
    accumulator -= TIME_STEP;
  }

  // Render everything based on the state after logic updates
  render(frameTime); 
}

function updateLogic(dt) {
  // Update game state
}

function render(dt) {
  // renderer.render(scene, camera)
}

gameLoop();
```

## 2. Entity-Component-System (ECS) Structure

ECS separates data (Components) from logic (Systems). Entities are simply IDs. This is much better for scalability in games than Object-Oriented inheritances.

* **Entity**: Just a unique ID (e.g., `const player = 1;`).
* **Component**: Pure data attached to an Entity (e.g., `Position { x, y, z }`, `Velocity { x, y, z }`).
* **System**: Logic that iterates over all Entities that have a specific set of Components.

### Simple ECS Implementation

```javascript
class World {
  constructor() {
    this.entities = new Map(); // Map<EntityId, Map<ComponentName, ComponentData>>
    this.systems = [];
    this.nextEntityId = 0;
  }

  createEntity() {
    const id = this.nextEntityId++;
    this.entities.set(id, new Map());
    return id;
  }

  addComponent(entityId, componentName, data) {
    this.entities.get(entityId).set(componentName, data);
  }

  getComponent(entityId, componentName) {
    return this.entities.get(entityId).get(componentName);
  }

  addSystem(systemFunction) {
    this.systems.push(systemFunction);
  }

  update(dt) {
    for (const system of this.systems) {
      system(this, dt);
    }
  }
}

// Usage Example:
const ecs = new World();

// 1. Create Data (Components)
const player = ecs.createEntity();
ecs.addComponent(player, 'Position', { x: 0, y: 0, z: 0 });
ecs.addComponent(player, 'Velocity', { x: 1, y: 0, z: 0 });
ecs.addComponent(player, 'Mesh', new THREE.Mesh(/* geometry, material */));

// 2. Create Logic (System)
function PhysicalMovementSystem(world, dt) {
  for (const [entityId, components] of world.entities.entries()) {
    if (components.has('Position') && components.has('Velocity')) {
      const pos = components.get('Position');
      const vel = components.get('Velocity');
      
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
      pos.z += vel.z * dt;

      // Sync logical position to visual Three.js Mesh
      if (components.has('Mesh')) {
        const mesh = components.get('Mesh');
        mesh.position.set(pos.x, pos.y, pos.z);
      }
    }
  }
}

ecs.addSystem(PhysicalMovementSystem);

// 3. Call `ecs.update(TIME_STEP)` inside your gameLoop's `updateLogic`
```

## 3. Handling Animations (GLTF & AnimationMixer)

When importing complex animated models (like characters exported from Blender), use `THREE.AnimationMixer`.

```javascript
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let mixer; // Declare globally or in your animation system

const loader = new GLTFLoader();
loader.load('models/character.glb', (gltf) => {
  const model = gltf.scene;
  scene.add(model);

  // Initialize Mixer
  mixer = new THREE.AnimationMixer(model);

  // Play the first animation (e.g., 'Idle' or 'Walk')
  const action = mixer.clipAction(gltf.animations[0]);
  action.play();
});

// Inside your `render(dt)` loop:
function render(dt) {
  if (mixer) {
    mixer.update(dt); // Crucial: Provide the delta time to advance the animation
  }
  renderer.render(scene, camera);
}
```

## Best Practices for Games in Three.js

1. **Object Pooling**: For projectiles, bullets, or frequently created/destroyed objects, initialize an array of hidden meshes upfront and reuse them instead of constantly calling `new THREE.Mesh()` and `scene.remove()`.
2. **Frustum Culling**: Three.js culls objects outside the camera view automatically. Ensure you don't manually disable this unless necessary.
3. **InstancedMesh**: If you render thousands of identical objects (trees, grass, enemies), use `THREE.InstancedMesh`. It sends one draw call to the GPU instead of thousands.
4. **Input Handling**: Decouple input events from logic. Have event listeners (`keydown`, `keyup`) simply write to an `InputState` object, and have a dedicated `InputSystem` read that state during the fixed logic update step.
