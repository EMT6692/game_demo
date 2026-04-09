(function () {
  if (window.__microTerrariaLoaded) {
    console.warn("Micro Terraria already initialized.");
    return;
  }
  window.__microTerrariaLoaded = true;
  const TILE_SIZE = 24;
  const WORLD_WIDTH = 180;
  const WORLD_HEIGHT = 72;
  const GRAVITY = 0.35;
  const TERMINAL_VELOCITY = 10;
  const DAY_LENGTH_MS = 240000; // 4 鍒嗛挓涓€涓樇澶?
  
  const TILE_TYPES = {
      air: {
          id: "air",
          name: "Air",
          solid: false,
          color: "transparent",
          hardness: 0,
          drop: null,
          light: 0
      },
      dirt: {
          id: "dirt",
          name: "Dirt",
          solid: true,
          color: "#8c6239",
          hardness: 1,
          drop: "dirt",
          light: 0
      },
      grass: {
          id: "grass",
          name: "Grass",
          solid: true,
          color: "#5daa3d",
          hardness: 1.1,
          drop: "dirt",
          light: 0
      },
      stone: {
          id: "stone",
          name: "Stone",
          solid: true,
          color: "#676d75",
          hardness: 2,
          drop: "stone",
          light: 0
      },
      wood: {
          id: "wood",
          name: "Wood",
          solid: true,
          color: "#9c6b41",
          hardness: 1.3,
          drop: "wood",
          light: 0
      },
      leaf: {
          id: "leaf",
          name: "Leaves",
          solid: false,
          color: "#87c06b",
          hardness: 0.7,
          drop: "wood",
          light: 0
      },
      sand: {
          id: "sand",
          name: "Sand",
          solid: true,
          color: "#c9b26d",
          hardness: 0.9,
          drop: "sand",
          light: 0
      },
      ore: {
          id: "ore",
          name: "Crystal Ore",
          solid: true,
          color: "#5af2ff",
          hardness: 3,
          drop: "crystal",
          light: 0.15
      },
      torch: {
          id: "torch",
          name: "Torch",
          solid: false,
          color: "#ffcf66",
          hardness: 0.4,
          drop: "torch",
          light: 0.75
      },
      workbench: {
          id: "workbench",
          name: "Workbench",
          solid: true,
          color: "#8d5b2f",
          hardness: 1.5,
          drop: "workbench",
          light: 0
      }
  };

const ITEM_DEFS = {
      dirt: { id: "dirt", name: "Dirt Block", icon: "🧱", placeTile: "dirt" },
      stone: { id: "stone", name: "Stone Block", icon: "🗿", placeTile: "stone" },
      wood: { id: "wood", name: "Wood Log", icon: "🪵", placeTile: "wood" },
      sand: { id: "sand", name: "Sand Block", icon: "🏖️", placeTile: "sand" },
      crystal: { id: "crystal", name: "Crystal Shard", icon: "🔷", placeTile: "ore" },
      torch: { id: "torch", name: "Torch", icon: "🔥", placeTile: "torch" },
      plank: { id: "plank", name: "Wood Plank", icon: "🪚", placeTile: "wood" },
      workbench: { id: "workbench", name: "Workbench", icon: "🛠️", placeTile: "workbench" },
      gel: { id: "gel", name: "Gel", icon: "🟦" },
      herb: { id: "herb", name: "Herb", icon: "🌿" },
      apple: { id: "apple", name: "Apple", icon: "🍎" }
  };

const CRAFTING_RECIPES = [
      {
          id: "torch",
          name: "Torch",
          requires: { wood: 1, gel: 1 },
          produces: { torch: 2 },
          description: "Provides basic light (about 5 tiles)."
      },
      {
          id: "plank",
          name: "Wood Plank",
          requires: { wood: 3 },
          produces: { plank: 3 },
          description: "Useful structural block."
      },
      {
          id: "workbench",
          name: "Workbench",
          requires: { plank: 10 },
          produces: { workbench: 1 },
          description: "Unlocks additional recipes."
      },
      {
          id: "potion",
          name: "Herbal Potion",
          requires: { herb: 2, apple: 1 },
          produces: { healthPotion: 1 },
          description: "Restores 40 health instantly."
      }
  ];

ITEM_DEFS.healthPotion = { id: "healthPotion", name: "鑽夎嵂鑽墏", icon: "馃И" };
  
  const WEATHER_TYPES = [
      { id: "clear", name: "鏅存湕", skyTint: "rgba(0,0,0,0)", spawnBoost: 0 },
      { id: "rain", name: "灏忛洦", skyTint: "rgba(79,169,255,0.2)", spawnBoost: 0.2 },
      { id: "storm", name: "鏆撮", skyTint: "rgba(46,74,120,0.35)", spawnBoost: 0.6 }
  ];
  
  const DEFAULT_STATE = {
      world: [],
      lights: [],
      drops: [],
      player: {
          x: 0,
          y: 0,
          width: 0.8,
          height: 1.8,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: false,
          health: 100,
          maxHealth: 100,
          stamina: 100,
          maxStamina: 100,
          toolPower: 0.45,
          reach: 5,
          selectedSlot: 0
      },
      inventory: new Array(8).fill(null),
      enemies: [],
      projectiles: [],
      dayTime: Math.random(),
      dayCount: 1,
      weather: WEATHER_TYPES[0],
      paused: false,
      lastWeatherChange: 0
  };
  
  let state = structuredClone(DEFAULT_STATE);
  let inventoryDirty = true;
  let craftingDirty = true;
  
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const healthBar = document.getElementById("health-bar");
  const staminaBar = document.getElementById("stamina-bar");
  const timeLabel = document.getElementById("time-label");
  const weatherLabel = document.getElementById("weather-label");
  const inventoryEl = document.getElementById("inventory");
  const craftingPanel = document.getElementById("crafting");
  const craftingList = document.getElementById("crafting-list");
  const pauseOverlay = document.getElementById("pause-overlay");
  const messageFeed = document.getElementById("message-feed");
  const resetBtn = document.getElementById("reset-btn");
  
  const camera = { x: 0, y: 0, width: canvas.width / TILE_SIZE, height: canvas.height / TILE_SIZE };
  
  const keys = new Map();
  let mouse = {
      x: 0,
      y: 0,
      worldX: 0,
      worldY: 0,
      left: false,
      right: false
  };
  
  let lastTick = performance.now();
  let miningTarget = null;
  let saveCooldown = 0;
  let weatherTimer = 0;
  
  function structuredClone(obj) {
      return JSON.parse(JSON.stringify(obj));
  }
  
  function noise(seed) {
      return Math.sin(seed * 12.9898) * 43758.5453 - Math.floor(Math.sin(seed * 12.9898) * 43758.5453);
  }
  
  function initWorld() {
      state.world = new Array(WORLD_WIDTH).fill(0).map(() => new Array(WORLD_HEIGHT).fill("air"));
  
      const groundHeight = Math.floor(WORLD_HEIGHT * 0.45);
  
      for (let x = 0; x < WORLD_WIDTH; x++) {
          const surfaceVariation = Math.floor((noise(x * 0.12) - 0.5) * 9);
          const surface = groundHeight + surfaceVariation;
          const biomeSeed = noise(x * 0.03);
          const hasTree = noise(x * 0.08) > 0.75;
  
          for (let y = 0; y < WORLD_HEIGHT; y++) {
              if (y < surface) {
                  state.world[x][y] = "air";
              } else if (y === surface) {
                  state.world[x][y] = biomeSeed > 0.6 ? "sand" : "grass";
              } else if (y < surface + 6) {
                  state.world[x][y] = biomeSeed > 0.6 ? "sand" : "dirt";
              } else {
                  const oreChance = noise(x * 0.17 + y * 0.19);
                  if (oreChance > 0.88 && y > WORLD_HEIGHT * 0.55) {
                      state.world[x][y] = "ore";
                  } else {
                      state.world[x][y] = "stone";
                  }
              }
          }
  
          if (hasTree) {
              growTree(x, groundHeight + surfaceVariation);
          }
      }
  
      state.player.x = WORLD_WIDTH / 2;
      state.player.y = WORLD_HEIGHT * 0.35;
  }
  
  function growTree(x, surfaceY) {
      const height = 4 + Math.floor(noise((x + surfaceY) * 0.2) * 5);
      for (let i = 1; i < height; i++) {
          if (surfaceY + i < WORLD_HEIGHT) state.world[x][surfaceY + i] = "wood";
      }
      const canopyRadius = 2;
      for (let dx = -canopyRadius; dx <= canopyRadius; dx++) {
          for (let dy = height - 1; dy <= height + canopyRadius; dy++) {
              if (state.world[x + dx] && state.world[x + dx][surfaceY + dy] !== undefined) {
                  const distance = Math.abs(dx) + Math.abs(dy - height);
                  if (distance <= canopyRadius + 1) {
                      state.world[x + dx][surfaceY + dy] = "leaf";
                  }
              }
          }
      }
  }
  
  function loadSave() {
      const raw = localStorage.getItem("micro-terraria-save");
      if (!raw) {
          initWorld();
          seedStarterInventory();
          addMessage("New world generated!");
          return;
      }
      try {
          const data = JSON.parse(raw);
          state = Object.assign(structuredClone(DEFAULT_STATE), data);
          // 鍏煎鏃х増鏈?
          state.inventory = state.inventory || new Array(8).fill(null);
          while (state.inventory.length < 8) state.inventory.push(null);
          if (state.inventory.length > 8) state.inventory = state.inventory.slice(0, 8);
          state.lights = state.lights || [];
          inventoryDirty = true;
          craftingDirty = true;
          addMessage(`娆㈣繋鍥炴潵锛岀 ${state.dayCount} 澶╃殑鏃呯▼缁х画锛乣);
      } catch (err) {
          console.error(err);
          initWorld();
          seedStarterInventory();
          addMessage("Save load failed. Regenerating world.");
      }
  }
  
  function saveGame() {
      localStorage.setItem("micro-terraria-save", JSON.stringify({
          world: state.world,
          player: state.player,
          inventory: state.inventory,
          enemies: state.enemies,
          drops: state.drops,
          dayTime: state.dayTime,
          dayCount: state.dayCount,
          weather: state.weather,
          lastWeatherChange: state.lastWeatherChange,
          lights: state.lights
      }));
  }
  
  function seedStarterInventory() {
      state.inventory[0] = { itemId: "wood", count: 20 };
      state.inventory[1] = { itemId: "dirt", count: 30 };
      state.inventory[2] = { itemId: "torch", count: 5 };
      state.inventory[3] = { itemId: "apple", count: 2 };
      state.inventory[4] = { itemId: "gel", count: 3 };
      inventoryDirty = true;
  }
  
  function worldTile(x, y) {
      if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return "air";
      return state.world[x][y];
  }
  
  function setTile(x, y, tileId) {
      if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return;
      state.world[x][y] = tileId;
  }
  
  function isSolidAt(x, y) {
      const tile = TILE_TYPES[worldTile(x, y)];
      return tile?.solid || false;
  }
  
  function toTileCoord(value) {
      return Math.floor(value);
  }
  
  function rectCollides(x, y, w, h) {
      for (let tx = Math.floor(x); tx < Math.ceil(x + w); tx++) {
          for (let ty = Math.floor(y); ty < Math.ceil(y + h); ty++) {
              if (isSolidAt(tx, ty)) return true;
          }
      }
      return false;
  }
  
  function addItemToInventory(itemId, count = 1) {
      for (let i = 0; i < state.inventory.length; i++) {
          const slot = state.inventory[i];
          if (slot && slot.itemId === itemId) {
              slot.count += count;
              inventoryDirty = true;
              return true;
          }
      }
      for (let i = 0; i < state.inventory.length; i++) {
          if (!state.inventory[i]) {
              state.inventory[i] = { itemId, count };
              inventoryDirty = true;
              return true;
          }
      }
      addMessage("鑳屽寘宸叉弧锛岀墿鍝佹帀钀藉湪鍦伴潰銆?, "warn");
      spawnDrop(state.player.x, state.player.y - 0.5, itemId, count);
      return false;
  }
  
  function consumeItem(slotIndex, count = 1) {
      const slot = state.inventory[slotIndex];
      if (!slot || slot.count < count) return false;
      slot.count -= count;
      if (slot.count <= 0) state.inventory[slotIndex] = null;
      inventoryDirty = true;
      return true;
  }
  
  function spawnDrop(x, y, itemId, count = 1, vx = 0, vy = -1) {
      state.drops.push({ x, y, vx, vy, itemId, count, ttl: 60 * 30 });
  }
  
  function addMessage(text, level = "info") {
      const el = document.createElement("div");
      el.className = `message ${level}`;
      el.textContent = text;
      messageFeed.prepend(el);
      setTimeout(() => el.remove(), 4000);
  }
  
  function updateInventoryUI() {
      inventoryEl.innerHTML = "";
      state.inventory.forEach((slot, index) => {
          const slotEl = document.createElement("div");
          slotEl.className = "inventory-slot";
          if (index === state.player.selectedSlot) slotEl.classList.add("selected");
          if (slot) {
              const item = ITEM_DEFS[slot.itemId] || { icon: "鉂?, name: slot.itemId };
              const icon = document.createElement("div");
              icon.className = "item-icon";
              icon.textContent = item.icon;
              const count = document.createElement("div");
              count.className = "count";
              count.textContent = slot.count;
              slotEl.append(icon, count);
              slotEl.title = `${item.name} 脳${slot.count}`;
          }
          slotEl.addEventListener("click", () => {
              state.player.selectedSlot = index;
                  inventoryDirty = true;
          });
          inventoryEl.append(slotEl);
      });
          inventoryDirty = false;
  }
  
  function updateCraftingUI() {
      craftingList.innerHTML = "";
      CRAFTING_RECIPES.forEach(recipe => {
          const li = document.createElement("li");
          li.className = "crafting-item";
          const left = document.createElement("span");
          left.textContent = recipe.name;
          const right = document.createElement("span");
          const reqText = Object.entries(recipe.requires).map(([id, qty]) => `${ITEM_DEFS[id]?.icon || "鉂?}脳${qty}`).join("  ");
          right.textContent = reqText;
          li.append(left, right);
          const canCraft = canCraftRecipe(recipe);
          if (!canCraft) li.style.opacity = 0.45;
          li.addEventListener("click", () => {
              if (craftRecipe(recipe)) {
                  addMessage(`鍚堟垚 ${recipe.name} 鎴愬姛锛乣);
              } else {
                  addMessage("鏉愭枡涓嶈冻鎴栭渶姹傛湭婊¤冻銆?, "warn");
              }
          });
          li.title = recipe.description;
          craftingList.append(li);
      });
      craftingDirty = false;
  }
  
  function canCraftRecipe(recipe) {
      const workbenchNeeded = ["workbench"].includes(recipe.id);
      if (workbenchNeeded && !nearWorkbench()) return false;
      const counts = {};
      state.inventory.forEach(slot => {
          if (!slot) return;
          counts[slot.itemId] = (counts[slot.itemId] || 0) + slot.count;
      });
      return Object.entries(recipe.requires).every(([id, qty]) => (counts[id] || 0) >= qty);
  }
  
  function craftRecipe(recipe) {
      if (!canCraftRecipe(recipe)) return false;
      Object.entries(recipe.requires).forEach(([id, qty]) => {
          let remaining = qty;
          for (let i = 0; i < state.inventory.length; i++) {
              const slot = state.inventory[i];
              if (!slot || slot.itemId !== id) continue;
              const use = Math.min(remaining, slot.count);
              slot.count -= use;
              remaining -= use;
              if (slot.count <= 0) state.inventory[i] = null;
              if (remaining <= 0) break;
          }
      });
      Object.entries(recipe.produces).forEach(([id, qty]) => addItemToInventory(id, qty));
      inventoryDirty = true;
      craftingDirty = true;
      return true;
  }
  
  function nearWorkbench() {
      const px = Math.floor(state.player.x);
      const py = Math.floor(state.player.y);
      for (let dx = -3; dx <= 3; dx++) {
          for (let dy = -2; dy <= 2; dy++) {
              if (worldTile(px + dx, py + dy) === "workbench") return true;
          }
      }
      return false;
  }
  
  function updateBars() {
      const { health, maxHealth, stamina, maxStamina } = state.player;
      healthBar.style.width = `${(health / maxHealth) * 100}%`;
      staminaBar.style.width = `${(stamina / maxStamina) * 100}%`;
  }
  
  function updateTimeUI() {
      const t = state.dayTime;
      let label = "榛庢槑";
      if (t >= 0.1 && t < 0.45) label = "鐧芥樇";
      else if (t >= 0.45 && t < 0.6) label = "榛勬槒";
      else if (t >= 0.6 && t < 0.9) label = "澶滄櫄";
      else if (t >= 0.9) label = "鍑屾櫒";
      timeLabel.textContent = label;
      weatherLabel.textContent = state.weather.name;
  }
  
  function updateCamera() {
      camera.x = state.player.x - camera.width / 2;
      camera.y = state.player.y - camera.height / 2;
      camera.x = Math.max(0, Math.min(WORLD_WIDTH - camera.width, camera.x));
      camera.y = Math.max(0, Math.min(WORLD_HEIGHT - camera.height, camera.y));
  }
  
  function handleInput(dt) {
      const player = state.player;
      const moveSpeed = keys.get("ShiftLeft") && player.stamina > 0 ? 6 : 3.5;
      const targetVx = (keys.get("KeyA") ? -moveSpeed : 0) + (keys.get("KeyD") ? moveSpeed : 0);
      if (keys.get("ShiftLeft") && targetVx !== 0) {
          player.stamina = Math.max(0, player.stamina - 15 * dt);
      } else {
          player.stamina = Math.min(player.maxStamina, player.stamina + 8 * dt);
      }
      player.vx += (targetVx - player.vx) * 0.4;
  
      if ((keys.get("Space") || keys.get("KeyW")) && player.onGround) {
          player.vy = -6.8;
          player.onGround = false;
      }
  }
  
  function stepPhysics(dt) {
      const player = state.player;
      player.vy = Math.min(TERMINAL_VELOCITY, player.vy + GRAVITY);
  
      const nextX = player.x + player.vx * dt;
      if (!rectCollides(nextX - player.width / 2, player.y - player.height, player.width, player.height)) {
          player.x = nextX;
      } else {
          while (!rectCollides(player.x + Math.sign(player.vx) * 0.01 - player.width / 2, player.y - player.height, player.width, player.height)) {
              player.x += Math.sign(player.vx) * 0.01;
          }
          player.vx = 0;
      }
  
      let nextY = player.y + player.vy * dt;
      if (!rectCollides(player.x - player.width / 2, nextY - player.height, player.width, player.height)) {
          player.y = nextY;
          player.onGround = false;
      } else {
          const direction = Math.sign(player.vy);
          while (!rectCollides(player.x - player.width / 2, player.y + direction * 0.01 - player.height, player.width, player.height)) {
              player.y += direction * 0.01;
          }
          if (direction > 0) player.onGround = true;
          player.vy = 0;
      }
  
      if (player.y > WORLD_HEIGHT - 2) {
          player.health -= 25 * dt;
          if (player.health <= 0) respawnPlayer();
      }
  }
  
  function respawnPlayer() {
      addMessage("浣犳浜嗭紝浣嗙簿绁炴案瀛樸€?, "warn");
      state.player.health = state.player.maxHealth;
      state.player.x = WORLD_WIDTH / 2;
      state.player.y = WORLD_HEIGHT * 0.3;
      state.player.vx = 0;
      state.player.vy = 0;
  }
  
  function updateDayNight(dt) {
      state.dayTime += dt / (DAY_LENGTH_MS / 1000);
      if (state.dayTime >= 1) {
          state.dayTime -= 1;
          state.dayCount += 1;
          addMessage(`鏂扮殑涓€澶╋紝绗?${state.dayCount} 澶┿€俙);
          rollWeather();
      }
  
      weatherTimer += dt;
      if (weatherTimer > 45) {
          weatherTimer = 0;
          if (Math.random() < 0.25) rollWeather();
      }
  }
  
  function rollWeather() {
      const index = Math.floor(Math.random() * WEATHER_TYPES.length);
      state.weather = WEATHER_TYPES[index];
      addMessage(`澶╂皵鍙樺寲锛?{state.weather.name}`);
  }
  
  function updateMouseWorld() {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      mouse.worldX = camera.x + (mouse.x * scaleX) / TILE_SIZE;
      mouse.worldY = camera.y + (mouse.y * scaleY) / TILE_SIZE;
  }
  
  function tryMining(dt) {
      if (!mouse.left) {
          miningTarget = null;
          return;
      }
      const tx = Math.floor(mouse.worldX);
      const ty = Math.floor(mouse.worldY);
      const tileId = worldTile(tx, ty);
      if (tileId === "air") {
          miningTarget = null;
          return;
      }
      const distance = Math.hypot(tx + 0.5 - state.player.x, ty + 0.5 - (state.player.y - 0.9));
      if (distance > state.player.reach) {
          miningTarget = null;
          return;
      }
      const tile = TILE_TYPES[tileId];
      if (!miningTarget || miningTarget.x !== tx || miningTarget.y !== ty) {
          miningTarget = { x: tx, y: ty, progress: 0, threshold: tile.hardness / state.player.toolPower };
      }
      miningTarget.progress += dt;
      if (miningTarget.progress >= miningTarget.threshold) {
          setTile(tx, ty, "air");
          if (tile.drop) addItemToInventory(tile.drop);
          else addMessage(`${tile.name} 宕╄惤鎴愮矇鏈€俙, "warn");
          if (tileId === "torch") {
              state.lights = state.lights.filter(light => Math.floor(light.x) !== tx || Math.floor(light.y) !== ty);
          }
          miningTarget = null;
      }
  }
  
  function tryPlace() {
      if (!mouse.right) return;
      const slot = state.inventory[state.player.selectedSlot];
      if (!slot) return;
      const itemDef = ITEM_DEFS[slot.itemId];
      if (!itemDef?.placeTile) return;
  
      const tx = Math.floor(mouse.worldX);
      const ty = Math.floor(mouse.worldY);
      if (worldTile(tx, ty) !== "air") return;
      const distance = Math.hypot(tx + 0.5 - state.player.x, ty + 0.5 - (state.player.y - 0.9));
      if (distance > state.player.reach + 1.5) return;
      if (rectCollides(tx, ty, 1, 1) && tileIntersectsPlayer(tx, ty)) return;
  
      if (!consumeItem(state.player.selectedSlot)) return;
      setTile(tx, ty, itemDef.placeTile);
      if (itemDef.placeTile === "torch") state.lights.push({ x: tx + 0.5, y: ty + 0.5, power: 6 });
      mouse.right = false;
  }
  
  function tileIntersectsPlayer(tx, ty) {
      const px1 = state.player.x - state.player.width / 2;
      const px2 = state.player.x + state.player.width / 2;
      const py1 = state.player.y - state.player.height;
      const py2 = state.player.y;
      return !(tx + 1 <= px1 || tx >= px2 || ty + 1 <= py1 || ty >= py2);
  }
  
  function updateDrops(dt) {
      for (let i = state.drops.length - 1; i >= 0; i--) {
          const drop = state.drops[i];
          drop.vy = Math.min(drop.vy + GRAVITY * dt * 2, TERMINAL_VELOCITY);
          drop.x += drop.vx * dt;
          drop.y += drop.vy * dt;
          if (drop.y > WORLD_HEIGHT) {
              state.drops.splice(i, 1);
              continue;
          }
          const dist = Math.hypot(drop.x - state.player.x, drop.y - state.player.y);
          if (dist < 1.2) {
              if (addItemToInventory(drop.itemId, drop.count)) {
                  state.drops.splice(i, 1);
                  inventoryDirty = true;
                  continue;
              }
          }
          drop.ttl -= dt;
          if (drop.ttl <= 0) state.drops.splice(i, 1);
      }
  }
  
  function spawnEnemies(dt) {
      const isNight = state.dayTime >= 0.55 && state.dayTime <= 0.95;
      const spawnChance = (isNight ? 0.7 : 0.2) + state.weather.spawnBoost;
      if (Math.random() < spawnChance * dt * 0.25 && state.enemies.length < 16) {
          const spawnX = state.player.x + (Math.random() > 0.5 ? 20 + Math.random() * 15 : -20 - Math.random() * 15);
          const clampedX = Math.max(2, Math.min(WORLD_WIDTH - 2, spawnX));
          const spawnY = findSurface(clampedX);
          state.enemies.push({
              x: clampedX,
              y: spawnY - 1,
              vx: 0,
              vy: 0,
              width: 0.9,
              height: 1.2,
              health: 30,
              damage: 12,
              type: Math.random() < 0.5 ? "slime" : "crawler",
              cooldown: 0
          });
      }
  }
  
  function findSurface(x) {
      for (let y = 0; y < WORLD_HEIGHT; y++) {
          if (isSolidAt(Math.floor(x), y)) {
              return y;
          }
      }
      return WORLD_HEIGHT - 1;
  }
  
  function updateEnemies(dt) {
      for (let i = state.enemies.length - 1; i >= 0; i--) {
          const enemy = state.enemies[i];
          enemy.vy = Math.min(enemy.vy + GRAVITY, TERMINAL_VELOCITY);
          const dir = Math.sign(state.player.x - enemy.x);
          enemy.vx += (dir * 2.4 - enemy.vx) * 0.1;
          const nextX = enemy.x + enemy.vx * dt;
          if (!rectCollides(nextX - enemy.width / 2, enemy.y - enemy.height, enemy.width, enemy.height)) {
              enemy.x = nextX;
          } else {
              enemy.vx = 0;
          }
          const nextY = enemy.y + enemy.vy * dt;
          if (!rectCollides(enemy.x - enemy.width / 2, nextY - enemy.height, enemy.width, enemy.height)) {
              enemy.y = nextY;
          } else {
              enemy.vy = 0;
          }
          enemy.cooldown -= dt;
          const dist = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
          if (dist < 1.5 && enemy.cooldown <= 0) {
              state.player.health -= enemy.damage;
              enemy.cooldown = 1.2;
              addMessage("鍙楀埌浜嗘€墿鏀诲嚮锛?, "warn");
              if (state.player.health <= 0) respawnPlayer();
          }
          if (enemy.health <= 0) {
              if (enemy.type === "slime") {
                  spawnDrop(enemy.x, enemy.y, "gel", 1 + Math.floor(Math.random() * 2));
              } else {
                  spawnDrop(enemy.x, enemy.y, "herb", 1);
              }
              state.enemies.splice(i, 1);
          }
          if (enemy.y > WORLD_HEIGHT) state.enemies.splice(i, 1);
      }
  }
  
  function tryConsume(slotIndex) {
      const slot = state.inventory[slotIndex];
      if (!slot) return;
      if (slot.itemId === "apple") {
          if (state.player.health >= state.player.maxHealth) {
              addMessage("鐢熷懡宸叉弧锛屾殏涓嶉渶瑕侀鐗┿€?, "warn");
              return;
          }
          state.player.health = Math.min(state.player.maxHealth, state.player.health + 15);
          consumeItem(slotIndex);
          updateBars();
          addMessage("浣犲悆鎺変簡鑻规灉锛屾仮澶?15 鐢熷懡銆?);
      }
      if (slot.itemId === "healthPotion") {
          state.player.health = Math.min(state.player.maxHealth, state.player.health + 40);
          consumeItem(slotIndex);
          addMessage("鑽墏鐢熸晥锛屾劅瑙夊ソ澶氫簡銆?);
      }
  }
  
  function draw() {
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      const t = state.dayTime;
      const skyTop = t < 0.55 ? "#6fb6ff" : "#131c3d";
      const skyBottom = t < 0.55 ? "#1b2b52" : "#050912";
      gradient.addColorStop(0, skyTop);
      gradient.addColorStop(1, skyBottom);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
  
      if (state.weather.id !== "clear") {
          ctx.fillStyle = state.weather.skyTint;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
  
      const startX = Math.floor(camera.x);
      const endX = Math.ceil(camera.x + camera.width);
      const startY = Math.floor(camera.y);
      const endY = Math.ceil(camera.y + camera.height);
  
      for (let x = startX; x < endX; x++) {
          for (let y = startY; y < endY; y++) {
              const tileId = worldTile(x, y);
              if (tileId === "air") continue;
              const tile = TILE_TYPES[tileId];
              ctx.fillStyle = tile.color;
              ctx.fillRect((x - camera.x) * TILE_SIZE, (y - camera.y) * TILE_SIZE, TILE_SIZE + 1, TILE_SIZE + 1);
              if (tileId === "grass" && Math.random() < 0.003) {
                  ctx.fillStyle = "rgba(255,255,255,0.12)";
                  ctx.fillRect((x - camera.x) * TILE_SIZE, (y - camera.y) * TILE_SIZE, TILE_SIZE, 3);
              }
          }
      }
  
      if (miningTarget) {
          ctx.strokeStyle = "rgba(255,255,255,0.75)";
          ctx.lineWidth = 2;
          ctx.strokeRect((miningTarget.x - camera.x) * TILE_SIZE, (miningTarget.y - camera.y) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          const ratio = miningTarget.progress / miningTarget.threshold;
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.fillRect((miningTarget.x - camera.x) * TILE_SIZE, (miningTarget.y - camera.y + 1) * TILE_SIZE - 4, TILE_SIZE * ratio, 4);
      }
  
      drawPlayer();
      drawEnemies();
      drawDrops();
      drawLighting();
  }
  
  function drawPlayer() {
      const px = (state.player.x - camera.x) * TILE_SIZE;
      const py = (state.player.y - state.player.height - camera.y) * TILE_SIZE;
      ctx.fillStyle = "#ffe29a";
      ctx.fillRect(px, py, state.player.width * TILE_SIZE, state.player.height * TILE_SIZE);
      ctx.fillStyle = "#2b3a55";
      ctx.fillRect(px + 4, py + state.player.height * TILE_SIZE - 12, state.player.width * TILE_SIZE - 8, 12);
  }
  
  function drawEnemies() {
      state.enemies.forEach(enemy => {
          const ex = (enemy.x - camera.x) * TILE_SIZE - (enemy.width * TILE_SIZE) / 2;
          const ey = (enemy.y - enemy.height - camera.y) * TILE_SIZE;
          ctx.fillStyle = enemy.type === "slime" ? "#4ad1ff" : "#6f6c71";
          ctx.fillRect(ex, ey, enemy.width * TILE_SIZE, enemy.height * TILE_SIZE);
      });
  }
  
  function drawDrops() {
      state.drops.forEach(drop => {
          const dx = (drop.x - camera.x) * TILE_SIZE;
          const dy = (drop.y - camera.y) * TILE_SIZE;
          ctx.fillStyle = "rgba(255,255,255,0.7)";
          ctx.beginPath();
          ctx.arc(dx, dy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#222";
          ctx.font = "12px Segoe UI";
          ctx.textAlign = "center";
          ctx.fillText(ITEM_DEFS[drop.itemId]?.icon || "鉂?, dx, dy + 4);
      });
  }
  
  function drawLighting() {
      const baseDarkness = state.dayTime >= 0.5 && state.dayTime < 0.95 ? 0.45 : 0.05;
      ctx.fillStyle = `rgba(0,0,0,${baseDarkness + state.weather.spawnBoost * 0.35})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
  
      [...state.lights, { x: state.player.x, y: state.player.y - 0.8, power: 6 }].forEach(light => {
          const lx = (light.x - camera.x) * TILE_SIZE;
          const ly = (light.y - camera.y) * TILE_SIZE;
          const radius = light.power * TILE_SIZE;
          const gradient = ctx.createRadialGradient(lx, ly, 0, lx, ly, radius);
          gradient.addColorStop(0, "rgba(255,255,200,0.75)");
          gradient.addColorStop(1, "rgba(0,0,0,0)");
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(lx, ly, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
      });
  }
  
  function handleEnemyHit(tx, ty, damage) {
      state.enemies.forEach(enemy => {
          if (Math.abs(enemy.x - tx) < 0.6 && Math.abs(enemy.y - ty) < 0.6) {
              enemy.health -= damage;
          }
      });
  }
  
  function tryAttack() {
      const slot = state.inventory[state.player.selectedSlot];
      if (slot?.itemId === "torch") return; // torch not attack
      const tx = Math.floor(mouse.worldX);
      const ty = Math.floor(mouse.worldY);
      const distance = Math.hypot(tx + 0.5 - state.player.x, ty + 0.5 - (state.player.y - 0.9));
      if (distance < state.player.reach + 0.5) {
          handleEnemyHit(tx + 0.5, ty + 0.5, 15);
      }
  }
  
  function update(dt) {
      if (state.paused) return;
      handleInput(dt);
      stepPhysics(dt);
      tryMining(dt);
      tryPlace();
      updateDrops(dt);
      spawnEnemies(dt);
      updateEnemies(dt);
      updateDayNight(dt);
      updateCamera();
      updateBars();
      updateTimeUI();
  
      saveCooldown -= dt;
      if (saveCooldown <= 0) {
          saveGame();
          saveCooldown = 15;
      }
  }
  
  function gameLoop(now) {
      const dt = Math.min((now - lastTick) / 16.67, 2);
      lastTick = now;
      update(dt * 0.016);
      draw();
      if (inventoryDirty) updateInventoryUI();
      if (!craftingPanel.classList.contains("hidden") && craftingDirty) updateCraftingUI();
      requestAnimationFrame(gameLoop);
  }
  
  function resetGame() {
      localStorage.removeItem("micro-terraria-save");
      state = structuredClone(DEFAULT_STATE);
      initWorld();
      seedStarterInventory();
      inventoryDirty = true;
      craftingDirty = true;
      addMessage("Save cleared. A new adventure begins!");
  }
  
  canvas.addEventListener("mousemove", e => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      updateMouseWorld();
  });
  
  canvas.addEventListener("mousedown", e => {
      if (e.button === 0) {
          mouse.left = true;
      }
      if (e.button === 2) {
          mouse.right = true;
          tryPlace();
      }
  });
  
  canvas.addEventListener("mouseup", e => {
      if (e.button === 0) mouse.left = false;
      if (e.button === 2) mouse.right = false;
  });
  
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  
  window.addEventListener("keydown", e => {
      keys.set(e.code, true);
      if (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3" || e.code === "Digit4" || e.code === "Digit5" || e.code === "Digit6" || e.code === "Digit7" || e.code === "Digit8") {
          state.player.selectedSlot = parseInt(e.code.replace("Digit", ""), 10) - 1;
          inventoryDirty = true;
      }
      if (e.code === "KeyQ") {
          const slot = state.inventory[state.player.selectedSlot];
          if (slot) {
              spawnDrop(state.player.x, state.player.y - 0.5, slot.itemId, slot.count);
              state.inventory[state.player.selectedSlot] = null;
              inventoryDirty = true;
          }
      }
      if (e.code === "KeyC") {
          craftingPanel.classList.toggle("hidden");
          updateCraftingUI();
      }
      if (e.code === "KeyE") {
          inventoryDirty = true;
          addMessage("鑳屽寘宸插睍寮€锛屽彲鐐瑰嚮鍒囨崲鐗╁搧銆?, "info");
      }
      if (e.code === "KeyF") {
          tryAttack();
      }
      if (e.code === "Escape" || e.code === "KeyP") {
          state.paused = !state.paused;
          pauseOverlay.classList.toggle("hidden", !state.paused);
      }
      if (e.code === "Enter") {
          tryConsume(state.player.selectedSlot);
      }
  });
  
  window.addEventListener("keyup", e => {
      keys.set(e.code, false);
  });
  
  resetBtn.addEventListener("click", () => {
      resetGame();
  });
  
  function init() {
      loadSave();
      updateInventoryUI();
      updateCraftingUI();
      updateBars();
      updateTimeUI();
      updateCamera();
      updateMouseWorld();
      requestAnimationFrame(gameLoop);
  }
  
  init();
  })();

