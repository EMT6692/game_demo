(() => {
  if (window.__miniSandboxAdventureLoaded) {
    console.warn("Mini Sandbox Adventure already initialized.");
    return;
  }
  window.__miniSandboxAdventureLoaded = true;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
canvas.tabIndex = 0;

const inventoryPanel = document.getElementById("inventory");
const recipeList = document.getElementById("recipes");
const craftingPanel = document.getElementById("crafting");
const messageBar = document.getElementById("messages");

const TILE_SIZE = 24;
const WORLD_WIDTH = 240;
const WORLD_HEIGHT = 120;
const WORLD_PIXEL_WIDTH = WORLD_WIDTH * TILE_SIZE;
const WORLD_PIXEL_HEIGHT = WORLD_HEIGHT * TILE_SIZE;

const MOVE_ACCEL = 520;
const MOVE_DECAY = 640;
const MAX_MOVE_SPEED = 160;
const JUMP_SPEED = 360;
const GRAVITY = 1500;
const MAX_FALL_SPEED = 900;
const DAY_LENGTH_SECONDS = 140;

const TILE_TYPES = {
  air: { solid: false, color: null, hardness: 0.1, drop: null },
  grass: { solid: true, color: "#4fba53", hardness: 0.7, drop: "dirt" },
  dirt: { solid: true, color: "#7a5135", hardness: 0.9, drop: "dirt" },
  stone: { solid: true, color: "#6c6f78", hardness: 1.6, drop: "stone" },
  wood: { solid: true, color: "#8d5a2b", hardness: 1.4, drop: "wood" },
  leaf: { solid: false, color: "#2f7440", hardness: 0.4, drop: null },
  copper_ore: { solid: true, color: "#c7723c", hardness: 2.1, drop: "copper_ore" },
  coal_ore: { solid: true, color: "#2e2e2e", hardness: 1.9, drop: "coal" },
  plank: { solid: true, color: "#cda36a", hardness: 0.8, drop: "plank" },
  torch: { solid: false, color: "#f7b733", hardness: 0.2, drop: "torch", light: 1 }
};

const ITEMS = {
  dirt: { name: "Dirt Block", type: "block", tile: "dirt", stack: 999, abbr: "DIR" },
  stone: { name: "Stone Block", type: "block", tile: "stone", stack: 999, abbr: "STN" },
  wood: { name: "Wood Log", type: "block", tile: "wood", stack: 999, abbr: "WOD" },
  plank: { name: "Wood Plank", type: "block", tile: "plank", stack: 999, abbr: "PLK" },
  torch: { name: "Torch", type: "block", tile: "torch", stack: 99, abbr: "TOR" },
  copper_ore: { name: "Copper Ore", type: "material", stack: 999, abbr: "CuO" },
  copper_bar: { name: "Copper Bar", type: "material", stack: 999, abbr: "CuB" },
  coal: { name: "Coal", type: "material", stack: 999, abbr: "COL" },
  starter_pickaxe: { name: "Starter Pickaxe", type: "tool", stack: 1, abbr: "SPK", power: 1, speed: 1 },
  copper_pickaxe: { name: "Copper Pickaxe", type: "tool", stack: 1, abbr: "CPK", power: 1.6, speed: 1.2 }
};

const RECIPES = [
  {
    id: "plank",
    name: "Wood Plank x4",
    output: { item: "plank", count: 4 },
    inputs: [{ item: "wood", count: 1 }]
  },
  {
    id: "torch",
    name: "Torch x3",
    output: { item: "torch", count: 3 },
    inputs: [{ item: "coal", count: 1 }, { item: "plank", count: 1 }]
  },
  {
    id: "copper_bar",
    name: "Copper Bar",
    output: { item: "copper_bar", count: 1 },
    inputs: [{ item: "copper_ore", count: 2 }, { item: "coal", count: 1 }]
  },
  {
    id: "copper_pickaxe",
    name: "Copper Pickaxe",
    output: { item: "copper_pickaxe", count: 1 },
    inputs: [{ item: "copper_bar", count: 3 }, { item: "plank", count: 2 }]
  }
];

const world = Array.from({ length: WORLD_HEIGHT }, () => new Array(WORLD_WIDTH).fill("air"));
const surfaceHeights = new Array(WORLD_WIDTH).fill(WORLD_HEIGHT - 1);

const player = {
  x: WORLD_PIXEL_WIDTH / 2,
  y: 0,
  width: 20,
  height: 44,
  vx: 0,
  vy: 0,
  onGround: false
};

const camera = { x: 0, y: 0 };
const keys = {};
const pointer = { x: canvas.width / 2, y: canvas.height / 2, worldX: 0, worldY: 0, left: false };
let placeQueued = false;
let currentMining = null;
let timeOfDay = 0;
let lastTimestamp = performance.now();
let inventory = Array.from({ length: 10 }, () => ({ item: null, count: 0 }));
let activeSlot = 0;
let inventoryDirty = true;
let craftingDirty = true;
let messageTimeout;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getTile(x, y) {
  if (x < 0 || x >= WORLD_WIDTH) {
    return "stone";
  }
  if (y < 0) {
    return "air";
  }
  if (y >= WORLD_HEIGHT) {
    return "stone";
  }
  return world[y][x];
}

function setTile(x, y, id) {
  if (x < 0 || x >= WORLD_WIDTH || y < 0 || y >= WORLD_HEIGHT) {
    return;
  }
  world[y][x] = id;
}

function isSolidTile(x, y) {
  const id = getTile(x, y);
  const tile = TILE_TYPES[id];
  return tile ? tile.solid : false;
}

function generateWorld() {
  let ground = Math.floor(WORLD_HEIGHT * 0.45);
  let slope = 0;
  for (let x = 0; x < WORLD_WIDTH; x++) {
    slope += (Math.random() - 0.5) * 0.6;
    slope = clamp(slope, -2, 2);
    ground = clamp(ground + Math.round(slope), 28, 80);
    surfaceHeights[x] = ground;

    for (let y = ground; y < WORLD_HEIGHT; y++) {
      if (y === ground) {
        setTile(x, y, "grass");
      } else if (y < ground + 5) {
        setTile(x, y, "dirt");
      } else {
        setTile(x, y, "stone");
      }
    }
  }

  carveCaves();
  sprinkleOre("copper_ore", 90, 40, 90);
  sprinkleOre("coal_ore", 110, 32, 85);
  growTrees();
}

function carveCaves() {
  for (let i = 0; i < 55; i++) {
    const cx = Math.floor(Math.random() * WORLD_WIDTH);
    const cy = Math.floor(Math.random() * (WORLD_HEIGHT - 30)) + 25;
    const rx = Math.floor(Math.random() * 5) + 3;
    const ry = Math.floor(Math.random() * 4) + 2;

    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const wx = cx + dx;
        const wy = cy + dy;
        if (wx < 0 || wx >= WORLD_WIDTH || wy < 0 || wy >= WORLD_HEIGHT) {
          continue;
        }
        const nx = dx / rx;
        const ny = dy / ry;
        if (nx * nx + ny * ny <= 1 && wy > surfaceHeights[wx] + 4) {
          setTile(wx, wy, "air");
        }
      }
    }
  }
}

function sprinkleOre(type, attempts, minDepth, maxDepth) {
  for (let i = 0; i < attempts; i++) {
    const cx = Math.floor(Math.random() * WORLD_WIDTH);
    const cy = Math.floor(Math.random() * (maxDepth - minDepth)) + minDepth;
    const radius = Math.floor(Math.random() * 3) + 2;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const wx = cx + dx;
        const wy = cy + dy;
        if (wx < 0 || wx >= WORLD_WIDTH || wy < 0 || wy >= WORLD_HEIGHT) {
          continue;
        }
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= radius - Math.random() * 0.8 && getTile(wx, wy) === "stone") {
          setTile(wx, wy, type);
        }
      }
    }
  }
}

function growTrees() {
  for (let x = 2; x < WORLD_WIDTH - 2; x++) {
    if (Math.random() > 0.08) {
      continue;
    }
    const ground = surfaceHeights[x];
    const above = ground - 1;
    if (ground <= 0 || above <= 2) {
      continue;
    }
    if (getTile(x, ground) !== "grass") {
      continue;
    }
    let clear = true;
    for (let y = above; y > above - 6; y--) {
      if (getTile(x, y) !== "air") {
        clear = false;
        break;
      }
    }
    if (!clear) {
      continue;
    }
    const height = Math.floor(Math.random() * 3) + 4;
    for (let h = 0; h < height; h++) {
      setTile(x, above - h, "wood");
    }
    const canopyTop = above - height;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const wx = x + dx;
        const wy = canopyTop + dy;
        if (wx < 0 || wx >= WORLD_WIDTH || wy < 0 || wy >= WORLD_HEIGHT) {
          continue;
        }
        if (Math.abs(dx) + Math.abs(dy) <= 3 && getTile(wx, wy) === "air") {
          setTile(wx, wy, "leaf");
        }
      }
    }
  }
}

function findSpawnPoint() {
  const center = Math.floor(WORLD_WIDTH / 2);
  for (let radius = 0; radius < WORLD_WIDTH / 2; radius++) {
    const direction = radius % 2 === 0 ? 1 : -1;
    const offset = Math.floor(radius / 2) * direction;
    const x = clamp(center + offset, 1, WORLD_WIDTH - 2);
    const ground = surfaceHeights[x];
    const top = ground - 1;
    if (top < 2) {
      continue;
    }
    if (getTile(x, top) === "air" && getTile(x, top - 1) === "air") {
      return { x, y: top - 1 };
    }
  }
  return { x: center, y: 5 };
}

function showMessage(text) {
  if (!text) {
    return;
  }
  messageBar.textContent = text;
  messageBar.classList.remove("hidden");
  clearTimeout(messageTimeout);
  messageTimeout = setTimeout(() => {
    messageBar.classList.add("hidden");
  }, 2400);
}

function addItem(itemId, amount) {
  const itemDef = ITEMS[itemId];
  if (!itemDef || amount <= 0) {
    return false;
  }
  let remaining = amount;
  if (itemDef.stack > 1) {
    for (let i = 0; i < inventory.length; i++) {
      const slot = inventory[i];
      if (slot.item === itemId && slot.count < itemDef.stack) {
        const add = Math.min(itemDef.stack - slot.count, remaining);
        slot.count += add;
        remaining -= add;
        if (remaining <= 0) {
          break;
        }
      }
    }
  }
  while (remaining > 0) {
    const emptyIndex = inventory.findIndex((slot) => slot.item === null);
    if (emptyIndex === -1) {
      showMessage("Inventory full");
      inventoryDirty = true;
      craftingDirty = true;
      return false;
    }
    const slot = inventory[emptyIndex];
    const toPlace = itemDef.stack > 1 ? Math.min(itemDef.stack, remaining) : 1;
    slot.item = itemId;
    slot.count = toPlace;
    remaining -= toPlace;
  }
  inventoryDirty = true;
  craftingDirty = true;
  return true;
}

function countItem(itemId) {
  return inventory.reduce((acc, slot) => (slot.item === itemId ? acc + slot.count : acc), 0);
}

function removeItems(itemId, amount, options = {}) {
  if (amount <= 0) {
    return true;
  }
  const slotOnly = options.slotOnly;
  if (slotOnly !== undefined) {
    const slot = inventory[slotOnly];
    if (!slot || slot.item !== itemId || slot.count < amount) {
      return false;
    }
    slot.count -= amount;
    if (slot.count <= 0) {
      slot.item = null;
      slot.count = 0;
    }
    inventoryDirty = true;
    craftingDirty = true;
    return true;
  }
  if (countItem(itemId) < amount) {
    return false;
  }
  let remaining = amount;
  for (let i = 0; i < inventory.length && remaining > 0; i++) {
    const slot = inventory[i];
    if (slot.item !== itemId) {
      continue;
    }
    const take = Math.min(slot.count, remaining);
    slot.count -= take;
    remaining -= take;
    if (slot.count <= 0) {
      slot.item = null;
      slot.count = 0;
    }
  }
  inventoryDirty = true;
  craftingDirty = true;
  return true;
}

function canCraft(recipe) {
  return recipe.inputs.every((input) => countItem(input.item) >= input.count);
}

function craftRecipe(recipe) {
  if (!canCraft(recipe)) {
    showMessage("Missing materials");
    return false;
  }
  const consumed = [];
  for (const requirement of recipe.inputs) {
    removeItems(requirement.item, requirement.count);
    consumed.push(requirement);
  }
  const success = addItem(recipe.output.item, recipe.output.count);
  if (!success) {
    for (const requirement of consumed) {
      addItem(requirement.item, requirement.count);
    }
    showMessage("Inventory full");
    return false;
  }
  showMessage(`Crafted ${recipe.name}`);
  return true;
}

function renderInventory() {
  if (!inventoryDirty) {
    return;
  }
  inventoryDirty = false;
  inventoryPanel.innerHTML = "";
  inventory.forEach((slot, index) => {
    const slotDiv = document.createElement("div");
    slotDiv.className = "inventory-slot";
    if (index === activeSlot) {
      slotDiv.classList.add("active");
    }
    slotDiv.dataset.index = String(index);
    if (slot.item) {
      const itemDef = ITEMS[slot.item];
      const label = itemDef.abbr || itemDef.name.slice(0, 3).toUpperCase();
      slotDiv.textContent = label;
      if (itemDef.stack > 1 && slot.count > 1) {
        const countSpan = document.createElement("div");
        countSpan.className = "count";
        countSpan.textContent = slot.count;
        slotDiv.appendChild(countSpan);
      }
    } else {
      slotDiv.textContent = String(index + 1);
    }
    inventoryPanel.appendChild(slotDiv);
  });
}

function renderRecipes() {
  if (!craftingDirty) {
    return;
  }
  craftingDirty = false;
  recipeList.innerHTML = "";
  RECIPES.forEach((recipe) => {
    const li = document.createElement("li");
    const can = canCraft(recipe);
    if (can) {
      li.classList.add("craftable");
    }
    const requirementText = recipe.inputs
      .map((input) => `${input.count}× ${ITEMS[input.item].name}`)
      .join(", ");
    li.textContent = `${recipe.name} — ${requirementText}`;
    li.addEventListener("click", () => {
      if (craftRecipe(recipe)) {
        craftingDirty = true;
        renderInventory();
        renderRecipes();
      }
    });
    recipeList.appendChild(li);
  });
}

function getActiveItem() {
  const slot = inventory[activeSlot];
  if (!slot || !slot.item) {
    return null;
  }
  return { ...slot, def: ITEMS[slot.item], slotIndex: activeSlot, item: slot.item };
}

function getActiveTool() {
  const active = getActiveItem();
  if (!active || active.def.type !== "tool") {
    return null;
  }
  return active;
}

function withinReach(tileX, tileY) {
  const reach = 6 * TILE_SIZE;
  const centerX = tileX * TILE_SIZE + TILE_SIZE / 2;
  const centerY = tileY * TILE_SIZE + TILE_SIZE / 2;
  const playerCenterX = player.x + player.width / 2;
  const playerCenterY = player.y + player.height / 2;
  const dx = centerX - playerCenterX;
  const dy = centerY - playerCenterY;
  return Math.hypot(dx, dy) <= reach;
}

function intersectsPlayer(tileX, tileY) {
  const px = player.x;
  const py = player.y;
  const pw = player.width;
  const ph = player.height;
  const bx = tileX * TILE_SIZE;
  const by = tileY * TILE_SIZE;
  return !(
    bx + TILE_SIZE <= px ||
    bx >= px + pw ||
    by + TILE_SIZE <= py ||
    by >= py + ph
  );
}

function attemptPlace() {
  const active = getActiveItem();
  if (!active) {
    showMessage("No item selected");
    return;
  }
  if (active.def.type !== "block") {
    showMessage("Select a block to place");
    return;
  }
  const tileX = pointer.worldX;
  const tileY = pointer.worldY;
  if (!withinReach(tileX, tileY)) {
    showMessage("Out of reach");
    return;
  }
  if (getTile(tileX, tileY) !== "air") {
    return;
  }
  if (intersectsPlayer(tileX, tileY)) {
    showMessage("Cannot place inside player");
    return;
  }
  setTile(tileX, tileY, active.def.tile);
  removeItems(active.item, 1, { slotOnly: active.slotIndex });
  inventoryDirty = true;
  craftingDirty = true;
}

function startMining(tileX, tileY, tileDef) {
  const tool = getActiveTool();
  const toolPower = tool ? tool.def.power : 0.6;
  const toolSpeed = tool ? tool.def.speed : 0.6;
  const breakTime = tileDef.hardness / (toolPower * toolSpeed);
  currentMining = {
    x: tileX,
    y: tileY,
    progress: 0,
    breakTime
  };
}

function updateMining(dt) {
  if (!pointer.left) {
    currentMining = null;
    return;
  }
  const tileX = pointer.worldX;
  const tileY = pointer.worldY;
  if (!withinReach(tileX, tileY)) {
    currentMining = null;
    return;
  }
  const tileId = getTile(tileX, tileY);
  if (!tileId || tileId === "air") {
    currentMining = null;
    return;
  }
  const tileDef = TILE_TYPES[tileId];
  if (!tileDef || tileDef.hardness <= 0) {
    currentMining = null;
    return;
  }
  if (!currentMining || currentMining.x !== tileX || currentMining.y !== tileY) {
    startMining(tileX, tileY, tileDef);
  }
  if (!currentMining) {
    return;
  }
  const tool = getActiveTool();
  const toolPower = tool ? tool.def.power : 0.6;
  const toolSpeed = tool ? tool.def.speed : 0.6;
  currentMining.breakTime = tileDef.hardness / (toolPower * toolSpeed);
  currentMining.progress += dt;
  if (currentMining.progress >= currentMining.breakTime) {
    breakTile(tileX, tileY, tileId, tileDef);
    currentMining = null;
  }
}

function breakTile(tileX, tileY, tileId, tileDef) {
  setTile(tileX, tileY, "air");
  if (tileId === "leaf") {
    if (Math.random() < 0.25) {
      addItem("wood", 1);
    }
    return;
  }
  if (tileId === "stone" && Math.random() < 0.1) {
    addItem("coal", 1);
  }
  if (tileDef.drop) {
    addItem(tileDef.drop, 1);
  }
}

function updatePointerWorld() {
  pointer.worldX = Math.floor((pointer.x + camera.x) / TILE_SIZE);
  pointer.worldY = Math.floor((pointer.y + camera.y) / TILE_SIZE);
}

function updatePlayerPhysics(dt) {
  const left = keys["KeyA"] || keys["ArrowLeft"];
  const right = keys["KeyD"] || keys["ArrowRight"];
  const jump = keys["Space"] || keys["KeyW"] || keys["ArrowUp"];

  if (left && !right) {
    player.vx = clamp(player.vx - MOVE_ACCEL * dt, -MAX_MOVE_SPEED, MAX_MOVE_SPEED);
  } else if (right && !left) {
    player.vx = clamp(player.vx + MOVE_ACCEL * dt, -MAX_MOVE_SPEED, MAX_MOVE_SPEED);
  } else {
    const decay = MOVE_DECAY * dt;
    if (player.vx > 0) {
      player.vx = Math.max(0, player.vx - decay);
    } else if (player.vx < 0) {
      player.vx = Math.min(0, player.vx + decay);
    }
  }

  if (jump && player.onGround) {
    player.vy = -JUMP_SPEED;
    player.onGround = false;
  }

  player.vy = clamp(player.vy + GRAVITY * dt, -MAX_FALL_SPEED, MAX_FALL_SPEED);

  movePlayer(player.vx * dt, 0);
  movePlayer(0, player.vy * dt);
}

function movePlayer(dx, dy) {
  if (dx !== 0) {
    player.x += dx;
    if (dx > 0) {
      const right = Math.floor((player.x + player.width) / TILE_SIZE);
      const top = Math.floor(player.y / TILE_SIZE);
      const bottom = Math.floor((player.y + player.height - 1) / TILE_SIZE);
      for (let y = top; y <= bottom; y++) {
        if (isSolidTile(right, y)) {
          player.x = right * TILE_SIZE - player.width - 0.01;
          player.vx = 0;
          break;
        }
      }
    } else {
      const left = Math.floor(player.x / TILE_SIZE);
      const top = Math.floor(player.y / TILE_SIZE);
      const bottom = Math.floor((player.y + player.height - 1) / TILE_SIZE);
      for (let y = top; y <= bottom; y++) {
        if (isSolidTile(left, y)) {
          player.x = (left + 1) * TILE_SIZE + 0.01;
          player.vx = 0;
          break;
        }
      }
    }
  }

  if (dy !== 0) {
    player.y += dy;
    if (dy > 0) {
      const bottom = Math.floor((player.y + player.height) / TILE_SIZE);
      const left = Math.floor(player.x / TILE_SIZE);
      const right = Math.floor((player.x + player.width - 1) / TILE_SIZE);
      for (let x = left; x <= right; x++) {
        if (isSolidTile(x, bottom)) {
          player.y = bottom * TILE_SIZE - player.height - 0.01;
          player.vy = 0;
          player.onGround = true;
          break;
        }
      }
    } else {
      const top = Math.floor(player.y / TILE_SIZE);
      const left = Math.floor(player.x / TILE_SIZE);
      const right = Math.floor((player.x + player.width - 1) / TILE_SIZE);
      for (let x = left; x <= right; x++) {
        if (isSolidTile(x, top)) {
          player.y = (top + 1) * TILE_SIZE + 0.01;
          player.vy = 0;
          break;
        }
      }
    }
  }
}

function updateCamera() {
  const targetX = player.x + player.width / 2 - canvas.width / 2;
  const targetY = player.y + player.height / 2 - canvas.height / 2;
  camera.x = clamp(targetX, 0, Math.max(0, WORLD_PIXEL_WIDTH - canvas.width));
  camera.y = clamp(targetY, 0, Math.max(0, WORLD_PIXEL_HEIGHT - canvas.height));
}

function lerpColor(a, b, t) {
  const colorA = parseInt(a.slice(1), 16);
  const colorB = parseInt(b.slice(1), 16);
  const rA = (colorA >> 16) & 0xff;
  const gA = (colorA >> 8) & 0xff;
  const bA = colorA & 0xff;
  const rB = (colorB >> 16) & 0xff;
  const gB = (colorB >> 8) & 0xff;
  const bB = colorB & 0xff;
  const r = Math.round(rA + (rB - rA) * t);
  const g = Math.round(gA + (gB - gA) * t);
  const blue = Math.round(bA + (bB - bA) * t);
  return `rgb(${r}, ${g}, ${blue})`;
}

function getSkyColors() {
  const dayTop = "#6facff";
  const dayBottom = "#c7e1ff";
  const nightTop = "#0a1633";
  const nightBottom = "#111933";
  const sun = Math.sin(timeOfDay * Math.PI * 2);
  const t = (sun + 1) / 2; // 0 at night, 1 at noon
  const top = lerpColor(nightTop, dayTop, t);
  const bottom = lerpColor(nightBottom, dayBottom, t);
  return { top, bottom };
}

function renderWorld() {
  const { top, bottom } = getSkyColors();
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const startX = Math.max(0, Math.floor(camera.x / TILE_SIZE) - 1);
  const endX = Math.min(WORLD_WIDTH, Math.ceil((camera.x + canvas.width) / TILE_SIZE) + 1);
  const startY = Math.max(0, Math.floor(camera.y / TILE_SIZE) - 1);
  const endY = Math.min(WORLD_HEIGHT, Math.ceil((camera.y + canvas.height) / TILE_SIZE) + 1);
  const torches = [];

  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const tileId = getTile(x, y);
      if (!tileId || tileId === "air") {
        continue;
      }
      const tile = TILE_TYPES[tileId];
      if (!tile || !tile.color) {
        continue;
      }
      const screenX = x * TILE_SIZE - camera.x;
      const screenY = y * TILE_SIZE - camera.y;
      ctx.fillStyle = tile.color;
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      if (tile.light) {
        torches.push({ x: screenX + TILE_SIZE / 2, y: screenY + TILE_SIZE / 2 });
      }
    }
  }

  ctx.globalCompositeOperation = "lighter";
  for (const torch of torches) {
    const radial = ctx.createRadialGradient(torch.x, torch.y, 0, torch.x, torch.y, 80);
    radial.addColorStop(0, "rgba(247, 183, 51, 0.6)");
    radial.addColorStop(1, "rgba(247, 183, 51, 0)");
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(torch.x, torch.y, 80, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
}

function renderPlayer() {
  const screenX = player.x - camera.x;
  const screenY = player.y - camera.y;
  ctx.fillStyle = "#2f68b4";
  ctx.fillRect(screenX, screenY + 14, player.width, 24);
  ctx.fillStyle = "#8f5a2a";
  ctx.fillRect(screenX, screenY + 38, player.width, 6);
  ctx.fillStyle = "#edc38b";
  ctx.fillRect(screenX + player.width / 4, screenY, player.width / 2, 14);
  ctx.strokeStyle = "#000000";
  ctx.strokeRect(screenX, screenY, player.width, player.height);
}

function renderPointer() {
  const tileX = pointer.worldX;
  const tileY = pointer.worldY;
  const screenX = tileX * TILE_SIZE - camera.x;
  const screenY = tileY * TILE_SIZE - camera.y;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
  ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
  if (currentMining) {
    const ratio = clamp(currentMining.progress / currentMining.breakTime, 0, 1);
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(screenX, screenY + TILE_SIZE - 4, TILE_SIZE * ratio, 4);
  }
}

function render() {
  renderWorld();
  renderPlayer();
  renderPointer();
}

function update(dt) {
  if (dt > 0.05) {
    dt = 0.05;
  }
  if (placeQueued) {
    attemptPlace();
    placeQueued = false;
  }
  updatePlayerPhysics(dt);
  updateCamera();
  updatePointerWorld();
  updateMining(dt);
  timeOfDay = (timeOfDay + dt / DAY_LENGTH_SECONDS) % 1;
  renderInventory();
  renderRecipes();
}

function gameLoop(timestamp) {
  const dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

function setupControls() {
  document.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    keys[event.code] = true;
    if (!event.repeat) {
      if (event.code === "KeyE") {
        inventoryPanel.classList.toggle("hidden");
      } else if (event.code === "KeyC") {
        craftingPanel.classList.toggle("hidden");
      } else if (event.code === "Digit0") {
        activeSlot = 9;
        inventoryDirty = true;
        renderInventory();
      } else if (event.code.startsWith("Digit")) {
        const index = Number(event.code.slice(5)) - 1;
        if (index >= 0 && index < inventory.length) {
          activeSlot = index;
          inventoryDirty = true;
          renderInventory();
        }
      }
    }
  });

  document.addEventListener("keyup", (event) => {
    keys[event.code] = false;
  });

  window.addEventListener("blur", () => {
    for (const key in keys) {
      keys[key] = false;
    }
    pointer.left = false;
    placeQueued = false;
    currentMining = null;
  });

  inventoryPanel.addEventListener("click", (event) => {
    const slotDiv = event.target.closest(".inventory-slot");
    if (!slotDiv) {
      return;
    }
    const index = Number(slotDiv.dataset.index);
    if (!Number.isNaN(index)) {
      activeSlot = index;
      inventoryDirty = true;
      renderInventory();
    }
  });

  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("mousedown", (event) => {
    canvas.focus();
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    if (event.button === 0) {
      pointer.left = true;
    }
    if (event.button === 2) {
      placeQueued = true;
    }
  });

  window.addEventListener("mouseup", (event) => {
    if (event.button === 0) {
      pointer.left = false;
    }
    if (event.button === 2) {
      placeQueued = false;
    }
  });

  window.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
  });
}

function initInventory() {
  inventory = Array.from({ length: 10 }, () => ({ item: null, count: 0 }));
  addItem("starter_pickaxe", 1);
  addItem("dirt", 40);
  addItem("wood", 20);
  addItem("torch", 12);
  inventoryDirty = true;
  craftingDirty = true;
  renderInventory();
  renderRecipes();
}

function init() {
  messageBar.classList.add("hidden");
  generateWorld();
  const spawn = findSpawnPoint();
  player.x = spawn.x * TILE_SIZE;
  player.y = spawn.y * TILE_SIZE;
  setupControls();
  initInventory();
  lastTimestamp = performance.now();
  requestAnimationFrame(gameLoop);
}

init();
})();

