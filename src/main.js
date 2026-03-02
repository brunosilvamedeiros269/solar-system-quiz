import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { quizData } from './quizData.js';
import './style.css';

// 1. Canvas and Scene
const canvas = document.querySelector('#webgl-canvas');
const scene = new THREE.Scene();

// 2. Lighting
// Emissive Sun PointLight
const pointLight = new THREE.PointLight(0xffffff, 3.5, 500);
scene.add(pointLight);

// Slight ambient light to see dark sides of planets
const ambientLight = new THREE.AmbientLight(0x222222);
scene.add(ambientLight);

// 3. Solar System Objects
// Sun
const sunGeometry = new THREE.SphereGeometry(3, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
scene.add(sun);

// Planets Data (Scaled relatively for visualization)
const planetsData = [
  { name: 'Mercury', color: 0xaaaaaa, radius: 0.4, distance: 7, speed: 0.04 },
  { name: 'Venus', color: 0xffd085, radius: 0.9, distance: 11, speed: 0.015 },
  { name: 'Earth', color: 0x2288ff, radius: 1, distance: 16, speed: 0.01 },
  { name: 'Mars', color: 0xff4422, radius: 0.6, distance: 22, speed: 0.008 },
  { name: 'Jupiter', color: 0xd9a066, radius: 2.2, distance: 34, speed: 0.002 },
  { name: 'Saturn', color: 0xead6b8, radius: 1.8, distance: 48, speed: 0.0009, rings: { inner: 2.4, outer: 4, color: 0xead6b8 } },
  { name: 'Uranus', color: 0x88ddff, radius: 1.2, distance: 62, speed: 0.0004, rings: { inner: 1.6, outer: 2.2, color: 0x88ddff } },
  { name: 'Neptune', color: 0x2244aa, radius: 1.1, distance: 74, speed: 0.0001 }
];

const planets = [];
const sphereGeometry = new THREE.SphereGeometry(1, 64, 64);
const ringGeometryBase = new THREE.RingGeometry(1, 1.1, 64);

planetsData.forEach(data => {
  // Create a pivot for orbit around sun
  const pivot = new THREE.Object3D();
  scene.add(pivot);

  const material = new THREE.MeshStandardMaterial({
    color: data.color,
    roughness: 0.6,
    metalness: 0.1
  });

  const mesh = new THREE.Mesh(sphereGeometry, material);
  mesh.scale.set(data.radius, data.radius, data.radius);
  mesh.position.x = data.distance;

  // Orbit path line
  const pathGeometry = new THREE.RingGeometry(data.distance - 0.05, data.distance + 0.05, 128);
  const pathMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.1
  });
  const pathMesh = new THREE.Mesh(pathGeometry, pathMaterial);
  pathMesh.rotation.x = Math.PI / 2;
  scene.add(pathMesh);

  // Planetary rings
  if (data.rings) {
    const ringGeometry = new THREE.RingGeometry(data.rings.inner, data.rings.outer, 64);
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: data.rings.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      roughness: 0.4
    });
    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.rotation.x = Math.PI / 2;
    // Add rings *to the planet mesh* so they follow the planet
    mesh.add(ringMesh);
  }

  pivot.add(mesh);

  // Tag mesh with name for Quiz logic
  mesh.userData = { name: data.name };

  // Create HTML Label
  const label = document.createElement('div');
  label.className = 'planet-label';
  label.innerText = data.name;

  // Add event listeners for the HTML label
  label.addEventListener('mouseenter', () => {
    gameState.isHoveringPlanet = true;
    document.body.style.cursor = 'pointer';
  });

  label.addEventListener('mouseleave', () => {
    gameState.isHoveringPlanet = false;
    document.body.style.cursor = 'default';
  });

  label.addEventListener('click', () => {
    startQuiz(data.name);
  });

  document.getElementById('ui-layer').appendChild(label);

  planets.push({
    pivot: pivot,
    mesh: mesh,
    speed: data.speed,
    distance: data.distance,
    label: label
  });
});

// Adding Stars
const starsGeometry = new THREE.BufferGeometry();
const starsCount = 4000;
const posArray = new Float32Array(starsCount * 3);

for (let i = 0; i < starsCount * 3; i++) {
  posArray[i] = (Math.random() - 0.5) * 400; // Large spread
}
starsGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const starsMaterial = new THREE.PointsMaterial({
  size: 0.1,
  color: 0xffffff,
  transparent: true,
  opacity: 0.8
});
const stars = new THREE.Points(starsGeometry, starsMaterial);
scene.add(stars);

// 4. Camera Configuration
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight
};

const camera = new THREE.PerspectiveCamera(60, sizes.width / sizes.height, 0.1, 1000);
camera.position.set(0, 50, 100);
scene.add(camera);

// 5. Orbit Controls
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxDistance = 300;
controls.minDistance = 5;

// 6. Renderer Initialization
// Anti-aliasing provides much smoother planet edges
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
  alpha: false
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
// renderer.shadowMap.enabled = true; // Shadows can be enabled if desired

// 7. Handling Window Resize
window.addEventListener('resize', () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// 8. Quiz Logic and Raycaster
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const gameState = {
  isQuizActive: false,
  isHoveringPlanet: false,
  currentPlanet: null,
  currentQuestion: null
};

// UI Elements
const modalEl = document.getElementById('quiz-modal');
const planetNameEl = document.getElementById('planet-name');
const questionEl = document.getElementById('quiz-question');
const optionsEl = document.getElementById('quiz-options');
const feedbackEl = document.getElementById('quiz-feedback');
const closeBtn = document.getElementById('close-btn');

closeBtn.addEventListener('click', () => {
  modalEl.style.display = 'none';
  gameState.isQuizActive = false;
});

window.addEventListener('click', (event) => {
  if (gameState.isQuizActive) return; // Ignore clicks if quiz is open

  // Calculate pointer position in normalized device coordinates (-1 to +1)
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  // Filter meshes we want to click (planets)
  const interactableMeshes = planets.map(p => p.mesh);

  const intersects = raycaster.intersectObjects(interactableMeshes);

  if (intersects.length > 0) {
    const clickedMesh = intersects[0].object;
    const planetName = clickedMesh.userData.name;
    startQuiz(planetName);
  }
});

// Detect Hover to pause animations
window.addEventListener('mousemove', (event) => {
  if (gameState.isQuizActive) return;

  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const interactableMeshes = planets.map(p => p.mesh);
  const intersects = raycaster.intersectObjects(interactableMeshes);

  if (intersects.length > 0) {
    gameState.isHoveringPlanet = true;
    document.body.style.cursor = 'pointer';
  } else {
    gameState.isHoveringPlanet = false;
    document.body.style.cursor = 'default';
  }
});

function startQuiz(planetName) {
  if (!quizData[planetName]) return;

  gameState.isQuizActive = true;
  gameState.currentPlanet = planetName;

  // Pick random question
  const questionsList = quizData[planetName];
  const qIndex = Math.floor(Math.random() * questionsList.length);
  const qData = questionsList[qIndex];
  gameState.currentQuestion = qData;

  // Update DOM
  planetNameEl.innerText = planetName + " Quiz";
  questionEl.innerText = qData.question;
  feedbackEl.innerText = "";
  feedbackEl.className = "feedback"; // Reset formatting
  optionsEl.innerHTML = ""; // Clear existing options

  qData.options.forEach((optionText, index) => {
    const btn = document.createElement('button');
    btn.innerText = optionText;
    btn.addEventListener('click', () => handleAnswer(index));
    optionsEl.appendChild(btn);
  });

  modalEl.style.display = 'flex';
}

function handleAnswer(selectedIndex) {
  const isCorrect = selectedIndex === gameState.currentQuestion.correctIndex;

  // Disable buttons so user can't click multiple times
  const buttons = optionsEl.querySelectorAll('button');
  buttons.forEach(b => b.disabled = true);

  if (isCorrect) {
    feedbackEl.innerText = "Correct! Great job.";
    feedbackEl.className = "feedback correct";

    // Auto close after 2 seconds on correct answer
    setTimeout(() => {
      modalEl.style.display = 'none';
      gameState.isQuizActive = false;
    }, 2000);
  } else {
    feedbackEl.innerText = "Incorrect. Try again!";
    feedbackEl.className = "feedback wrong";

    // Auto reset for retry
    setTimeout(() => {
      feedbackEl.innerText = "";
      buttons.forEach(b => b.disabled = false);
    }, 1500);
  }
}

// 9. Animation Loop
const tick = () => {
  // Only animate if quiz is not active and mouse is not hovering a planet
  if (!gameState.isQuizActive && !gameState.isHoveringPlanet) {
    // Animate sun rotation
    sun.rotation.y += 0.002;

    // Animate planets
    planets.forEach(p => {
      // Planet orbiting sun
      p.pivot.rotation.y += p.speed;
      // Planet rotating on its own axis
      p.mesh.rotation.y += 0.01;
    });
  }

  // Update label positions based on 3D projection
  planets.forEach(p => {
    const vec = new THREE.Vector3();
    p.mesh.getWorldPosition(vec);
    vec.project(camera);

    // If planet is behind camera, hide label
    if (vec.z > 1) {
      p.label.style.display = 'none';
      return;
    }

    const x = (vec.x * 0.5 + 0.5) * window.innerWidth;
    const y = (vec.y * -0.5 + 0.5) * window.innerHeight;

    p.label.style.display = 'block';
    p.label.style.left = `${x}px`;
    p.label.style.top = `${y - 25}px`; // Slight offset above the planet
  });

  // Update controls
  controls.update();

  // Render
  renderer.render(scene, camera);

  window.requestAnimationFrame(tick);
};

tick();
