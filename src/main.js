import * as THREE from 'three';
import { gsap } from 'gsap';

// --- Scene Setup ---
const canvas = document.querySelector('#bg-canvas');
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true
});

renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);

// --- Space Environment ---
scene.background = new THREE.Color(0x020205);
scene.fog = new THREE.FogExp2(0x020205, 0.0001); // Reduced from 0.001

// --- Starfield Background ---
const starGeometry = new THREE.BufferGeometry();
const starCount = 10000;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount * 3; i++) {
  starPositions[i] = (Math.random() - 0.5) * 2000;
}
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.7 });
const stars = new THREE.Points(starGeometry, starMaterial);
scene.add(stars);

// --- 3D Spiral Galaxy (Intro & Background) ---
const galaxyParams = {
  count: 30000,
  size: 0.1,
  radius: 80,
  branches: 4,
  spin: 1.5,
  randomness: 0.25,
  randomnessPower: 3,
  insideColor: '#7d26cd',
  outsideColor: '#00a2ff'
};

let galaxyGeometry = null;
let galaxyMaterial = null;
let galaxyPoints = null;
let coreMesh = null;

const generateGalaxy = () => {
  if (galaxyPoints !== null) {
    galaxyGeometry.dispose();
    galaxyMaterial.dispose();
    scene.remove(galaxyPoints);
  }
  if (coreMesh !== null) {
    scene.remove(coreMesh);
  }

  // --- Galaxy Core ---
  const coreGeometry = new THREE.SphereGeometry(2, 32, 32);
  const coreMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.8
  });
  coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);

  // Add core glow
  const coreGlowGeom = new THREE.SphereGeometry(6, 32, 32);
  const coreGlowMat = new THREE.MeshBasicMaterial({
    color: 0x7d26cd,
    transparent: true,
    opacity: 0.3
  });
  const coreGlow = new THREE.Mesh(coreGlowGeom, coreGlowMat);
  coreMesh.add(coreGlow);
  coreMesh.visible = false; // Hidden by default
  scene.add(coreMesh);

  // --- Galaxy Particles ---
  galaxyGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(galaxyParams.count * 3);
  const colors = new Float32Array(galaxyParams.count * 3);

  const colorInside = new THREE.Color(galaxyParams.insideColor);
  const colorOutside = new THREE.Color(galaxyParams.outsideColor);

  for (let i = 0; i < galaxyParams.count; i++) {
    const i3 = i * 3;

    // Position
    const radius = Math.random() * galaxyParams.radius;
    const spinAngle = radius * galaxyParams.spin;
    const branchAngle = (i % galaxyParams.branches) / galaxyParams.branches * Math.PI * 2;

    const randomX = Math.pow(Math.random(), galaxyParams.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * galaxyParams.randomness * radius;
    const randomY = Math.pow(Math.random(), galaxyParams.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * (galaxyParams.randomness / 2) * radius;
    const randomZ = Math.pow(Math.random(), galaxyParams.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * galaxyParams.randomness * radius;

    positions[i3 + 0] = Math.cos(branchAngle + spinAngle) * radius + randomX;
    positions[i3 + 1] = randomY;
    positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;

    // Color
    const mixedColor = colorInside.clone();
    mixedColor.lerp(colorOutside, radius / galaxyParams.radius);

    colors[i3 + 0] = mixedColor.r;
    colors[i3 + 1] = mixedColor.g;
    colors[i3 + 2] = mixedColor.b;
  }

  galaxyGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  galaxyGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  galaxyMaterial = new THREE.PointsMaterial({
    size: galaxyParams.size,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true
  });

  galaxyPoints = new THREE.Points(galaxyGeometry, galaxyMaterial);
  galaxyPoints.visible = false; // Hidden by default
  scene.add(galaxyPoints);
};

generateGalaxy();

// --- Solar System Background (Visible after intro) ---
const solarSystemGroup = new THREE.Group();
solarSystemGroup.visible = true;
scene.add(solarSystemGroup);

// Sun
const sunGeom = new THREE.SphereGeometry(150, 64, 64);
const sunMat = new THREE.MeshBasicMaterial({ color: 0xffdd00 });
const sun = new THREE.Mesh(sunGeom, sunMat);

// Multi-layered Sun Glow
const sunGlowInner = new THREE.Mesh(
  new THREE.SphereGeometry(180, 64, 64),
  new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.6 })
);
const sunGlowOuter = new THREE.Mesh(
  new THREE.SphereGeometry(250, 64, 64),
  new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.2 })
);
sun.add(sunGlowInner, sunGlowOuter);
solarSystemGroup.add(sun);

// Planet Creator Helper
const createPlanet = (radius, distance, color, speed, ring = false, ringColor = 0xaaaaaa) => {
  const planetGroup = new THREE.Group();
  const geometry = new THREE.SphereGeometry(radius, 48, 48); // Smoother spheres
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.5, // Less rough for better highlights
    metalness: 0.3,
    emissive: color,
    emissiveIntensity: 0.1 // Subtle self-illumination
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.x = distance;
  planetGroup.add(mesh);

  if (ring) {
    const ringGeom = new THREE.TorusGeometry(radius * 2.2, 0.4, 16, 128);
    const ringMat = new THREE.MeshStandardMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.x = distance;
    ringMesh.rotation.x = Math.PI / 2.2;
    planetGroup.add(ringMesh);
  }

  // Orbital Path
  const curve = new THREE.EllipseCurve(0, 0, distance, distance, 0, 2 * Math.PI, false, 0);
  const points = curve.getPoints(256); // Smoother orbits
  const orbitGeom = new THREE.BufferGeometry().setFromPoints(points);
  const orbitMat = new THREE.LineBasicMaterial({ color: 0x00a2ff, transparent: true, opacity: 0.2 });
  const orbitLine = new THREE.Line(orbitGeom, orbitMat);
  orbitLine.rotation.x = Math.PI / 2;
  scene.add(orbitLine);

  return { group: planetGroup, mesh, speed, distance };
};

const planets = [
  createPlanet(12, 350, 0x999999, 0.012), // Mercury
  createPlanet(18, 550, 0xe3bb76, 0.009), // Venus
  createPlanet(20, 750, 0x00a2ff, 0.007), // Earth
  createPlanet(14, 950, 0xff4422, 0.006), // Mars
  createPlanet(50, 1400, 0xd39c7e, 0.003), // Jupiter
  createPlanet(42, 1850, 0xffcc88, 0.002, true, 0xcba170), // Saturn
  createPlanet(30, 2300, 0x82b3d1, 0.0015, true, 0xadd8e6), // Uranus
  createPlanet(28, 2700, 0x3e54e8, 0.001)  // Neptune
];

planets.forEach(p => solarSystemGroup.add(p.group));

// --- Asteroid Belt ---
const asteroidCount = 2000;
const asteroidGeom = new THREE.BufferGeometry();
const asteroidPos = new Float32Array(asteroidCount * 3);

for (let i = 0; i < asteroidCount; i++) {
  const i3 = i * 3;
  const distance = 950 + Math.random() * 200; // adjusted for Mega scale
  const angle = Math.random() * Math.PI * 2;

  asteroidPos[i3 + 0] = Math.cos(angle) * distance;
  asteroidPos[i3 + 1] = (Math.random() - 0.5) * 50;
  asteroidPos[i3 + 2] = Math.sin(angle) * distance;
}

asteroidGeom.setAttribute('position', new THREE.BufferAttribute(asteroidPos, 3));
const asteroidMat = new THREE.PointsMaterial({ color: 0x888888, size: 2.5 }); // larger points for Mega zoom
const asteroidBelt = new THREE.Points(asteroidGeom, asteroidMat);
solarSystemGroup.add(asteroidBelt);

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4); // Subtle ambient
const sunLight = new THREE.PointLight(0xffffff, 100, 5000); // Strong light from Sun
sunLight.position.set(0, 0, 0);
scene.add(ambientLight, sunLight);

// --- Camera ---
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 50000);
camera.position.set(0, 2000, 3000); // Start further out
camera.lookAt(0, 0, 0);

// --- Interaction & Scroll ---
const scrollWaypoints = [
  { p: { x: 0, y: 2000, z: 3000 }, r: { x: -Math.PI / 4, y: 0, z: 0 } },  // Home (Top view)
  { p: { x: 800, y: 200, z: 1200 }, r: { x: -0.1, y: 0.5, z: 0 } },      // About (Inner planets)
  { p: { x: -1500, y: 400, z: 800 }, r: { x: 0, y: -0.8, z: 0 } },      // Systems (Jupiter/Saturn)
  { p: { x: 0, y: 100, z: 2500 }, r: { x: -0.05, y: 0, z: 0 } },        // Work (Outer planets)
  { p: { x: 0, y: 5000, z: 500 }, r: { x: -Math.PI / 2, y: 0, z: 0 } }    // Contact (God view)
];

const updateCameraOnScroll = () => {
  const scrollY = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const scrollFraction = scrollY / maxScroll;

  // Find index and interpolation factor
  const waypointIndex = Math.min(
    Math.floor(scrollFraction * (scrollWaypoints.length - 1)),
    scrollWaypoints.length - 2
  );
  const factor = (scrollFraction * (scrollWaypoints.length - 1)) % 1;

  const start = scrollWaypoints[waypointIndex];
  const end = scrollWaypoints[waypointIndex + 1];

  // Animate Camera Position
  gsap.to(camera.position, {
    x: start.p.x + (end.p.x - start.p.x) * factor,
    y: start.p.y + (end.p.y - start.p.y) * factor,
    z: start.p.z + (end.p.z - start.p.z) * factor,
    duration: 0.5,
    ease: "power2.out"
  });

  // Animate Camera Rotation
  gsap.to(camera.rotation, {
    x: start.r.x + (end.r.x - start.r.x) * factor,
    y: start.r.y + (end.r.y - start.r.y) * factor,
    z: start.r.z + (end.r.z - start.r.z) * factor,
    duration: 0.5,
    ease: "power2.out"
  });
};

window.addEventListener('scroll', updateCameraOnScroll);

// Animation Loop
const animate = () => {
  requestAnimationFrame(animate);

  if (solarSystemGroup.visible) {
    planets.forEach(p => {
      p.group.rotation.y += p.speed; // Orbital motion
      p.mesh.rotation.y += 0.01;      // Axis rotation
    });
    sun.rotation.y += 0.002;
    asteroidBelt.rotation.y += 0.0003;
  }

  stars.rotation.y += 0.00005;

  renderer.render(scene, camera);
};

animate();

// Resizing
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Smooth Scroll
document.querySelectorAll('nav a').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const id = this.getAttribute('href');
    document.querySelector(id).scrollIntoView({ behavior: 'smooth' });
  });
});
