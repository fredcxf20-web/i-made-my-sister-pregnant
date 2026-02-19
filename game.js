import * as THREE from "https://unpkg.com/three@0.161.0/build/three.module.js";

const container = document.getElementById("game");
const snacksLabel = document.getElementById("snacks");
const statusLabel = document.getElementById("status");
const restartBtn = document.getElementById("restart");

const map = [
  ["floor", "floor", "floor", "floor", "table", "table", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor"],
  ["floor", "cage", "cage", "floor", "table", "table", "floor", "floor", "floor", "rug", "rug", "rug", "floor", "floor", "floor"],
  ["floor", "cage", "cage", "floor", "floor", "floor", "floor", "floor", "floor", "rug", "hazard", "rug", "floor", "floor", "floor"],
  ["floor", "floor", "floor", "floor", "couch", "couch", "couch", "floor", "floor", "rug", "rug", "rug", "floor", "floor", "floor"],
  ["floor", "floor", "floor", "floor", "couch", "couch", "couch", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor"],
  ["floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "hazard", "floor", "floor", "floor", "floor"],
  ["floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor"],
  ["floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor"],
  ["floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor"],
  ["floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor", "floor"],
];

const tileMeta = {
  floor: { walkable: true, color: 0x8b7652, roughness: 0.92, metalness: 0.05, height: 0.1 },
  rug: { walkable: true, color: 0x7c2525, roughness: 0.95, metalness: 0.02, height: 0.09 },
  cage: { walkable: true, color: 0x9098a1, roughness: 0.45, metalness: 0.5, height: 0.1 },
  couch: { walkable: false, color: 0x3e4d65, roughness: 0.8, metalness: 0.1, height: 1.1 },
  table: { walkable: false, color: 0x6d563a, roughness: 0.7, metalness: 0.1, height: 1.45 },
  hazard: { walkable: true, color: 0x4b1111, roughness: 0.8, metalness: 0.1, height: 0.1 },
};

const snacksSeed = [
  { x: 4, y: 2, found: false },
  { x: 8, y: 5, found: false },
  { x: 13, y: 8, found: false },
  { x: 2, y: 7, found: false },
  { x: 11, y: 1, found: false },
];

const TILE = 1;
const rows = map.length;
const cols = map[0].length;
const worldWidth = cols * TILE;
const worldDepth = rows * TILE;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1d2737);
scene.fog = new THREE.Fog(0x1d2737, 9, 30);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 100);

const hemi = new THREE.HemisphereLight(0xc8d6f5, 0x504536, 0.7);
scene.add(hemi);

const moonLight = new THREE.DirectionalLight(0xdde9ff, 1.2);
moonLight.position.set(8, 15, 7);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.left = -12;
moonLight.shadow.camera.right = 12;
moonLight.shadow.camera.top = 12;
moonLight.shadow.camera.bottom = -12;
scene.add(moonLight);

const fillLight = new THREE.PointLight(0xffca8f, 0.85, 30);
fillLight.position.set(cols * 0.75, 3, rows * 0.3);
scene.add(fillLight);

const houseGroup = new THREE.Group();
scene.add(houseGroup);

const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x908f95, roughness: 0.8, metalness: 0.08 });
const wallHeight = 2.6;
const wallThickness = 0.25;

function addWall(width, depth, x, z) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, depth), wallMaterial);
  wall.position.set(x, wallHeight / 2, z);
  wall.castShadow = true;
  wall.receiveShadow = true;
  houseGroup.add(wall);
}

addWall(worldWidth + wallThickness * 2, wallThickness, worldWidth / 2 - 0.5, -wallThickness / 2);
addWall(worldWidth + wallThickness * 2, wallThickness, worldWidth / 2 - 0.5, worldDepth - 1 + wallThickness / 2);
addWall(wallThickness, worldDepth, -wallThickness / 2, worldDepth / 2 - 0.5);
addWall(wallThickness, worldDepth, worldWidth - 1 + wallThickness / 2, worldDepth / 2 - 0.5);

const floorMeshes = [];
for (let y = 0; y < rows; y += 1) {
  for (let x = 0; x < cols; x += 1) {
    const type = map[y][x];
    const meta = tileMeta[type];
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, meta.height, 0.98),
      new THREE.MeshStandardMaterial({ color: meta.color, roughness: meta.roughness, metalness: meta.metalness }),
    );

    tile.position.set(x, meta.height / 2, y);
    tile.receiveShadow = true;
    tile.castShadow = type === "couch" || type === "table";

    if (type === "hazard") {
      tile.material.emissive = new THREE.Color(0x300000);
      tile.material.emissiveIntensity = 0.7;
    }

    if (type === "table") {
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.12, 0.95),
        new THREE.MeshStandardMaterial({ color: 0x5a4228, roughness: 0.6, metalness: 0.05 }),
      );
      top.position.y = 0.7;
      top.castShadow = true;
      tile.add(top);
    }

    houseGroup.add(tile);
    floorMeshes.push(tile);
  }
}

const hamster = new THREE.Group();
const body = new THREE.Mesh(
  new THREE.SphereGeometry(0.23, 32, 20),
  new THREE.MeshStandardMaterial({ color: 0xcdb8a8, roughness: 0.62, metalness: 0.05 }),
);
body.scale.set(1.4, 0.9, 1.05);
body.castShadow = true;
hamster.add(body);

const belly = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 20, 18),
  new THREE.MeshStandardMaterial({ color: 0xe3d6ca, roughness: 0.7, metalness: 0.03 }),
);
belly.position.set(0, -0.05, 0.17);
belly.scale.set(1.1, 0.75, 0.8);
hamster.add(belly);

for (const offsetX of [-0.13, 0.13]) {
  const ear = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xb79b8d, roughness: 0.7, metalness: 0.02 }),
  );
  ear.position.set(offsetX, 0.16, -0.03);
  ear.castShadow = true;
  hamster.add(ear);
}

scene.add(hamster);

let snackMeshes = [];
let snacks = [];
let player = { x: 1, y: 1 };
let gameOver = false;
let bobTimer = 0;

function worldPos(x, y) {
  return new THREE.Vector3(x, 0.12, y);
}

function currentTile(x, y) {
  return map[y]?.[x];
}

function isWalkable(x, y) {
  const type = currentTile(x, y);
  return Boolean(type && tileMeta[type].walkable);
}

function updateStats() {
  const found = snacks.filter((s) => s.found).length;
  snacksLabel.textContent = `Snacks: ${found} / ${snacks.length}`;
}

function clearSnackMeshes() {
  for (const mesh of snackMeshes) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  snackMeshes = [];
}

function spawnSnacks() {
  clearSnackMeshes();
  snacks.forEach((snack, idx) => {
    const crumb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.08, 1),
      new THREE.MeshStandardMaterial({ color: 0xf2d38b, roughness: 0.7, metalness: 0.12, emissive: 0x2f2200, emissiveIntensity: 0.35 }),
    );
    crumb.position.set(snack.x, 0.22, snack.y);
    crumb.castShadow = true;
    crumb.userData.index = idx;
    snackMeshes.push(crumb);
    scene.add(crumb);
  });
}

function resetGame() {
  player = { x: 1, y: 1 };
  snacks = snacksSeed.map((s) => ({ ...s }));
  gameOver = false;
  statusLabel.textContent = "Status: Sneaking...";
  updateStats();
  spawnSnacks();
}

function movePlayer(dx, dy) {
  if (gameOver) return;

  const nx = player.x + dx;
  const ny = player.y + dy;

  if (!isWalkable(nx, ny)) {
    statusLabel.textContent = "Status: You bonked into furniture.";
    return;
  }

  player.x = nx;
  player.y = ny;

  if (currentTile(nx, ny) === "hazard") {
    gameOver = true;
    statusLabel.textContent = "Status: Danger caught you. Restart to escape again.";
  }

  for (let i = 0; i < snacks.length; i += 1) {
    const snack = snacks[i];
    if (!snack.found && snack.x === nx && snack.y === ny) {
      snack.found = true;
      if (snackMeshes[i]) {
        snackMeshes[i].visible = false;
      }
      statusLabel.textContent = "Status: Crunch! Delicious crumb found.";
    }
  }

  const found = snacks.filter((s) => s.found).length;
  if (found === snacks.length && !gameOver) {
    gameOver = true;
    statusLabel.textContent = "Status: You collected all crumbs and survived!";
  }

  updateStats();
}

function resize() {
  const width = container.clientWidth;
  const height = container.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
    event.preventDefault();
  }

  if (key === "arrowup" || key === "w") movePlayer(0, -1);
  if (key === "arrowdown" || key === "s") movePlayer(0, 1);
  if (key === "arrowleft" || key === "a") movePlayer(-1, 0);
  if (key === "arrowright" || key === "d") movePlayer(1, 0);
});

restartBtn.addEventListener("click", resetGame);

function animate() {
  requestAnimationFrame(animate);
  bobTimer += 0.05;

  const target = worldPos(player.x, player.y);
  hamster.position.lerp(target, 0.18);
  hamster.position.y = 0.19 + Math.sin(bobTimer * 2.4) * 0.02;

  const camTarget = new THREE.Vector3(player.x + 2.8, 4.2, player.y + 4.2);
  camera.position.lerp(camTarget, 0.08);
  camera.lookAt(hamster.position.x, 0.2, hamster.position.z);

  snackMeshes.forEach((crumb, idx) => {
    if (snacks[idx]?.found) return;
    crumb.rotation.y += 0.03;
    crumb.position.y = 0.23 + Math.sin(bobTimer * 2 + idx) * 0.03;
  });

  renderer.render(scene, camera);
}

resetGame();
resize();
animate();
