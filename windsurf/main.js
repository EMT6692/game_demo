const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const COLLIDE_EPS = 0.001;

function resizeCanvas() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }
}

resizeCanvas();

const TILE_SIZE = 24;
const WORLD_WIDTH = 180;
const WORLD_HEIGHT = 90;
const GRAVITY = 35;
const MOVE_SPEED = 90;
const RUN_MULTIPLIER = 1.6;
const JUMP_VELOCITY = -225;
const MAX_FALL_SPEED = 320;
const DRAG = 0.85;
const UI_REFRESH_INTERVAL = 0.25;
const MAX_LOG_ENTRIES = 30;

const BLOCK = {
    AIR: 0,
    GRASS: 1,
    DIRT: 2,
    STONE: 3,
    LOG: 4,
    LEAF: 5,
    PLANK: 6,
    WORKBENCH: 7,
    COPPER_ORE: 8,
    TORCH: 9,
    SAND: 10,
};

const BLOCK_DATA = {
    [BLOCK.AIR]: { name: "Air", solid: false, color: null, hardness: 0, drop: null, light: 0 },
    [BLOCK.GRASS]: { name: "Grass", solid: true, color: "#3f9c42", hardness: 0.6, drop: "dirt", light: 0 },
    [BLOCK.DIRT]: { name: "Dirt", solid: true, color: "#8a5a3b", hardness: 0.5, drop: "dirt", light: 0 },
    [BLOCK.STONE]: { name: "Stone", solid: true, color: "#7f8792", hardness: 1.2, drop: "stone", light: 0 },
    [BLOCK.LOG]: { name: "Wood Log", solid: true, color: "#a26a42", hardness: 0.8, drop: "wood", light: 0 },
    [BLOCK.LEAF]: { name: "Leaf", solid: false, color: "#3f9f55", hardness: 0.4, drop: "wood", light: 0 },
    [BLOCK.PLANK]: { name: "Plank", solid: true, color: "#c99c6b", hardness: 0.6, drop: "plank", light: 0 },
    [BLOCK.WORKBENCH]: { name: "Workbench", solid: true, color: "#b27b50", hardness: 1, drop: "workbench", light: 0 },
    [BLOCK.COPPER_ORE]: { name: "Copper Ore", solid: true, color: "#b87333", hardness: 1.4, drop: "copperOre", light: 0 },
    [BLOCK.TORCH]: { name: "Torch", solid: false, color: "#ffb347", hardness: 0.2, drop: "torch", light: 1.6 },
    [BLOCK.SAND]: { name: "Sand", solid: true, color: "#c2b280", hardness: 0.45, drop: "sand", light: 0 },
};

const ITEM_DATA = {
    dirt: { id: "dirt", name: "Dirt", icon: "🧱", maxStack: 999, placeBlock: BLOCK.DIRT },
    stone: { id: "stone", name: "Stone", icon: "🪨", maxStack: 999, placeBlock: BLOCK.STONE },
    wood: { id: "wood", name: "Wood", icon: "🪵", maxStack: 999, placeBlock: BLOCK.LOG },
    plank: { id: "plank", name: "Plank", icon: "🪚", maxStack: 999, placeBlock: BLOCK.PLANK },
    copperOre: { id: "copperOre", name: "Copper Ore", icon: "🥉", maxStack: 999, placeBlock: BLOCK.COPPER_ORE },
    torch: { id: "torch", name: "Torch", icon: "🔥", maxStack: 99, placeBlock: BLOCK.TORCH },
    workbench: { id: "workbench", name: "Workbench", icon: "🧰", maxStack: 10, placeBlock: BLOCK.WORKBENCH },
    sand: { id: "sand", name: "Sand", icon: "🏖️", maxStack: 999, placeBlock: BLOCK.SAND },
    copperBar: { id: "copperBar", name: "Copper Bar", icon: "🔩", maxStack: 999, placeBlock: null },
};

const RECIPES = [
    {
        id: "plank",
        name: "Wood Plank",
        output: { itemId: "plank", qty: 4 },
        ingredients: [{ itemId: "wood", qty: 2 }],
        requiresWorkbench: false,
    },
    {
        id: "torch",
        name: "Torch",
        output: { itemId: "torch", qty: 3 },
        ingredients: [
            { itemId: "wood", qty: 1 },
            { itemId: "sand", qty: 1 },
        ],
        requiresWorkbench: false,
    },
    {
        id: "workbench",
        name: "Workbench",
        output: { itemId: "workbench", qty: 1 },
        ingredients: [{ itemId: "plank", qty: 8 }],
        requiresWorkbench: false,
    },
    {
        id: "copperBar",
        name: "Copper Bar",
        output: { itemId: "copperBar", qty: 1 },
        ingredients: [
            { itemId: "copperOre", qty: 3 },
            { itemId: "wood", qty: 1 },
        ],
        requiresWorkbench: true,
    },
];

const world = Array.from({ length: WORLD_WIDTH }, () => new Uint16Array(WORLD_HEIGHT));
const background = Array.from({ length: WORLD_WIDTH }, () => new Uint16Array(WORLD_HEIGHT));

const logEntries = [];

const player = {
    x: WORLD_WIDTH * TILE_SIZE * 0.5,
    y: TILE_SIZE * 10,
    vx: 0,
    vy: 0,
    width: 16,
    height: 32,
    facing: 1,
    onGround: false,
    isRunning: false,
    selectedSlot: 0,
    health: 100,
    maxHealth: 100,
    stamina: 100,
    maxStamina: 100,
};

const inventory = {
    hotbar: Array.from({ length: 10 }, () => null),
    bag: Array.from({ length: 30 }, () => null),
};

const camera = {
    x: 0,
    y: 0,
};

const inputState = {
    left: false,
    right: false,
    up: false,
    jump: false,
    run: false,
};

const mouseState = {
    x: 0,
    y: 0,
    worldX: 0,
    worldY: 0,
    left: false,
    right: false,
    justRightPressed: false,
};

const miningState = {
    active: false,
    tileX: 0,
    tileY: 0,
    progress: 0,
    timeToBreak: 1,
};

let lastTime = 0;
let uiTimer = 0;

// DOM references
const hotbarElement = document.getElementById("hotbar");
const bagElement = document.getElementById("bag");
const playerStatsElement = document.getElementById("player-stats");
const recipeListElement = document.getElementById("recipe-list");
const logElement = document.getElementById("log-entries");

function seededRandom(seed) {
    let s = seed >>> 0;
    return function () {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function logEvent(message) {
    const timestamp = new Date().toLocaleTimeString();
    logEntries.unshift(`${timestamp} — ${message}`);
    while (logEntries.length > MAX_LOG_ENTRIES) {
        logEntries.pop();
    }
    updateLogUI();
}

function setBlock(x, y, blockId) {
    if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return;
    world[x][y] = blockId;
}

function getBlock(x, y) {
    if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return BLOCK.AIR;
    return world[x][y];
}

function addBackgroundBlock(x, y, blockId) {
    if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return;
    background[x][y] = blockId;
}

function getBackgroundBlock(x, y) {
    if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return BLOCK.AIR;
    return background[x][y];
}

function spawnPlayerOnSurface() {
    for (let x = 0; x < WORLD_WIDTH; x += 1) {
        for (let y = 0; y < WORLD_HEIGHT; y += 1) {
            if (BLOCK_DATA[getBlock(x, y)].solid && !BLOCK_DATA[getBlock(x, y - 1)].solid) {
                player.x = (x + 0.5) * TILE_SIZE;
                player.y = (y - 2) * TILE_SIZE;
                return;
            }
        }
    }
}

function generateWorld(seed = Date.now()) {
    const rand = seededRandom(seed);
    const seaLevel = Math.floor(WORLD_HEIGHT * 0.65);
    const baseHeight = Math.floor(WORLD_HEIGHT * 0.45);

    for (let x = 0; x < WORLD_WIDTH; x += 1) {
        const ridge = Math.sin((x + seed * 0.001) * 0.12) * 4;
        const jitter = (rand() - 0.5) * 6;
        const surfaceY = Math.max(10, Math.min(WORLD_HEIGHT - 12, Math.floor(baseHeight + ridge + jitter)));

        for (let y = 0; y < WORLD_HEIGHT; y += 1) {
            if (y < surfaceY) {
                setBlock(x, y, BLOCK.AIR);
                addBackgroundBlock(x, y, BLOCK.AIR);
                continue;
            }

            if (y === surfaceY) {
                setBlock(x, y, BLOCK.GRASS);
                addBackgroundBlock(x, y, BLOCK.DIRT);
                continue;
            }

            const depth = y - surfaceY;
            if (depth <= 4) {
                setBlock(x, y, BLOCK.DIRT);
                addBackgroundBlock(x, y, BLOCK.DIRT);
                continue;
            }

            if (y < seaLevel && depth <= 10 && rand() < 0.35) {
                setBlock(x, y, BLOCK.SAND);
                addBackgroundBlock(x, y, BLOCK.SAND);
                continue;
            }

            if (depth <= 24) {
                setBlock(x, y, BLOCK.DIRT);
                addBackgroundBlock(x, y, BLOCK.DIRT);
            } else {
                setBlock(x, y, BLOCK.STONE);
                addBackgroundBlock(x, y, BLOCK.STONE);
            }
        }

        if (rand() < 0.08 && surfaceY > 8) {
            const treeHeight = Math.floor(4 + rand() * 5);
            const trunkBaseY = surfaceY - 1;
            for (let ty = 0; ty < treeHeight; ty += 1) {
                const blockY = trunkBaseY - ty;
                if (blockY >= 0) {
                    setBlock(x, blockY, BLOCK.LOG);
                }
            }
            const canopyRadius = 3;
            const canopyCenterY = trunkBaseY - treeHeight + 1;
            for (let cx = -canopyRadius; cx <= canopyRadius; cx += 1) {
                for (let cy = -canopyRadius; cy <= canopyRadius; cy += 1) {
                    const dx = x + cx;
                    const dy = canopyCenterY + cy;
                    if (dx >= 0 && dy >= 0 && dx < WORLD_WIDTH && dy < WORLD_HEIGHT) {
                        const distance = Math.sqrt(cx * cx + cy * cy);
                        if (distance <= canopyRadius + rand() * 0.6) {
                            if (getBlock(dx, dy) === BLOCK.AIR) {
                                setBlock(dx, dy, BLOCK.LEAF);
                            }
                        }
                    }
                }
            }
        }

        if (rand() < 0.06) {
            const clusterSize = 4 + Math.floor(rand() * 6);
            const depth = Math.floor(seaLevel + 6 + rand() * (WORLD_HEIGHT - seaLevel - 10));
            for (let i = 0; i < clusterSize; i += 1) {
                const cx = x + Math.floor((rand() - 0.5) * 6);
                const cy = depth + Math.floor((rand() - 0.5) * 6);
                if (cx >= 0 && cy >= 0 && cx < WORLD_WIDTH && cy < WORLD_HEIGHT) {
                    if (getBlock(cx, cy) === BLOCK.STONE) {
                        setBlock(cx, cy, BLOCK.COPPER_ORE);
                    }
                }
            }
        }
    }

    const caveCount = 24;
    for (let i = 0; i < caveCount; i += 1) {
        const cx = Math.floor(rand() * WORLD_WIDTH);
        const cy = Math.floor(seaLevel + 5 + rand() * (WORLD_HEIGHT - seaLevel - 10));
        const radius = 3 + rand() * 6;
        const startOffsetX = Math.floor(-radius);
        const endOffsetX = Math.ceil(radius);
        const startOffsetY = Math.floor(-radius);
        const endOffsetY = Math.ceil(radius);

        for (let x = startOffsetX; x <= endOffsetX; x += 1) {
            for (let y = startOffsetY; y <= endOffsetY; y += 1) {
                const dx = cx + x;
                const dy = cy + y;
                if (dx >= 0 && dy >= 0 && dx < WORLD_WIDTH && dy < WORLD_HEIGHT) {
                    const dist = Math.sqrt(x * x + y * y + rand() * 2);
                    if (dist <= radius) {
                        setBlock(dx, dy, BLOCK.AIR);
                        addBackgroundBlock(dx, dy, BLOCK.DIRT);
                    }
                }
            }
        }
    }

    spawnPlayerOnSurface();
    logEvent("世界生成完毕，准备冒险！");
}

function createOrMergeSlot(slot, itemId, quantity) {
    if (!slot) return null;
    if (slot.itemId !== itemId && slot.itemId !== null) return slot;
    const itemInfo = ITEM_DATA[itemId];
    if (!itemInfo) return slot;
    const available = itemInfo.maxStack - (slot.qty || 0);
    const toAdd = Math.min(available, quantity);
    if (toAdd <= 0) return slot;
    slot.itemId = itemId;
    slot.qty = (slot.qty || 0) + toAdd;
    quantity -= toAdd;
    return { slot, remainder: quantity };
}

function addItemToInventory(itemId, quantity = 1) {
    const itemInfo = ITEM_DATA[itemId];
    if (!itemInfo) return quantity;

    quantity = tryMergeIntoContainer(inventory.hotbar, itemId, quantity);
    quantity = tryMergeIntoContainer(inventory.bag, itemId, quantity);

    if (quantity > 0) {
        quantity = tryPlaceIntoEmpty(inventory.hotbar, itemId, quantity);
        quantity = tryPlaceIntoEmpty(inventory.bag, itemId, quantity);
    }

    if (quantity === 0) {
        updateInventoryUI();
    }
    return quantity;
}

function tryMergeIntoContainer(container, itemId, quantity) {
    if (quantity <= 0) return 0;
    const itemInfo = ITEM_DATA[itemId];
    for (let i = 0; i < container.length && quantity > 0; i += 1) {
        const slot = container[i];
        if (slot && slot.itemId === itemId && slot.qty < itemInfo.maxStack) {
            const addable = Math.min(itemInfo.maxStack - slot.qty, quantity);
            slot.qty += addable;
            quantity -= addable;
        }
    }
    return quantity;
}

function tryPlaceIntoEmpty(container, itemId, quantity) {
    if (quantity <= 0) return 0;
    const itemInfo = ITEM_DATA[itemId];
    for (let i = 0; i < container.length && quantity > 0; i += 1) {
        const slot = container[i];
        if (!slot) {
            const toPlace = Math.min(itemInfo.maxStack, quantity);
            container[i] = { itemId, qty: toPlace };
            quantity -= toPlace;
        }
    }
    return quantity;
}

function consumeFromHotbar(index, quantity) {
    const slot = inventory.hotbar[index];
    if (!slot || slot.qty < quantity) return false;
    slot.qty -= quantity;
    if (slot.qty <= 0) {
        inventory.hotbar[index] = null;
    }
    updateInventoryUI();
    return true;
}

function countItem(itemId) {
    let total = 0;
    for (const slot of [...inventory.hotbar, ...inventory.bag]) {
        if (slot && slot.itemId === itemId) {
            total += slot.qty;
        }
    }
    return total;
}

function removeItems(itemId, quantity) {
    const containers = [inventory.hotbar, inventory.bag];
    for (const container of containers) {
        for (let i = 0; i < container.length && quantity > 0; i += 1) {
            const slot = container[i];
            if (slot && slot.itemId === itemId) {
                const take = Math.min(slot.qty, quantity);
                slot.qty -= take;
                quantity -= take;
                if (slot.qty <= 0) {
                    container[i] = null;
                }
            }
        }
    }
    updateInventoryUI();
}

function isNearWorkbench() {
    const radius = 5;
    const tileX = Math.floor(player.x / TILE_SIZE);
    const tileY = Math.floor((player.y + player.height * 0.5) / TILE_SIZE);
    for (let x = tileX - radius; x <= tileX + radius; x += 1) {
        for (let y = tileY - radius; y <= tileY + radius; y += 1) {
            if (getBlock(x, y) === BLOCK.WORKBENCH) {
                return true;
            }
        }
    }
    return false;
}

function canCraft(recipe) {
    if (recipe.requiresWorkbench && !isNearWorkbench()) {
        return false;
    }
    return recipe.ingredients.every((ingredient) => countItem(ingredient.itemId) >= ingredient.qty);
}

function craftRecipe(recipe) {
    if (!canCraft(recipe)) {
        if (recipe.requiresWorkbench && !isNearWorkbench()) {
            logEvent(`${recipe.name} 需要在工作台附近制作。`);
        } else {
            logEvent(`材料不足，无法制作 ${recipe.name}。`);
        }
        return;
    }
    for (const ingredient of recipe.ingredients) {
        removeItems(ingredient.itemId, ingredient.qty);
    }
    const leftover = addItemToInventory(recipe.output.itemId, recipe.output.qty);
    if (leftover > 0) {
        logEvent(`背包已满，丢弃了 ${leftover} 个 ${ITEM_DATA[recipe.output.itemId].name}。`);
    } else {
        logEvent(`制作完成：${recipe.name} ×${recipe.output.qty}`);
    }
    updateRecipesUI();
}

function updateInventoryUI() {
    renderSlots(hotbarElement, inventory.hotbar, true);
    renderSlots(bagElement, inventory.bag, false);
}

function renderSlots(element, container, highlightActive) {
    element.innerHTML = "";
    container.forEach((slot, index) => {
        const div = document.createElement("div");
        div.className = "slot";
        if (highlightActive && index === player.selectedSlot) {
            div.classList.add("active");
        }
        if (slot) {
            div.title = `${ITEM_DATA[slot.itemId].name} ×${slot.qty}`;
            div.textContent = ITEM_DATA[slot.itemId].icon || "■";
            const countSpan = document.createElement("span");
            countSpan.className = "count";
            countSpan.textContent = slot.qty;
            div.appendChild(countSpan);
        }
        element.appendChild(div);
    });
}

function updatePlayerStatsUI() {
    const depth = Math.max(0, Math.floor(player.y / TILE_SIZE));
    playerStatsElement.innerHTML = `
        <div class="stat-row">
            <span>生命</span>
            <span>${Math.floor(player.health)}/${player.maxHealth}</span>
        </div>
        <div class="progress-bar"><span style="width:${(player.health / player.maxHealth) * 100}%;background:#f97316"></span></div>
        <div class="stat-row">
            <span>体力</span>
            <span>${Math.floor(player.stamina)}/${player.maxStamina}</span>
        </div>
        <div class="progress-bar"><span style="width:${(player.stamina / player.maxStamina) * 100}%;background:#38bdf8"></span></div>
        <div class="stat-row">
            <span>深度</span>
            <span>${depth} 格</span>
        </div>
    `;
}

function updateRecipesUI() {
    recipeListElement.innerHTML = "";
    RECIPES.forEach((recipe) => {
        const card = document.createElement("div");
        card.className = "recipe";
        const info = document.createElement("div");
        const ingredientsText = recipe.ingredients
            .map((ingredient) => {
                const owned = countItem(ingredient.itemId);
                return `${ITEM_DATA[ingredient.itemId].name} ${owned}/${ingredient.qty}`;
            })
            .join("，");
        info.innerHTML = `
            <strong>${recipe.name}</strong>
            <div>${ingredientsText}</div>
            ${recipe.requiresWorkbench ? "<div>需要工作台</div>" : ""}
        `;
        const button = document.createElement("button");
        button.textContent = `制作 ×${recipe.output.qty}`;
        button.disabled = !canCraft(recipe);
        button.addEventListener("click", () => craftRecipe(recipe));
        card.appendChild(info);
        card.appendChild(button);
        recipeListElement.appendChild(card);
    });
}

function updateLogUI() {
    logElement.innerHTML = "";
    logEntries.forEach((entry) => {
        const li = document.createElement("li");
        li.textContent = entry;
        logElement.appendChild(li);
    });
}

function handleInput(dt) {
    const desiredSpeed = inputState.run ? MOVE_SPEED * RUN_MULTIPLIER : MOVE_SPEED;
    if (inputState.left) {
        player.vx = Math.max(player.vx - desiredSpeed * dt * 4, -desiredSpeed);
        player.facing = -1;
    }
    if (inputState.right) {
        player.vx = Math.min(player.vx + desiredSpeed * dt * 4, desiredSpeed);
        player.facing = 1;
    }
    if (!inputState.left && !inputState.right) {
        player.vx *= DRAG;
        if (Math.abs(player.vx) < 1) player.vx = 0;
    }
    if ((inputState.up || inputState.jump) && player.onGround) {
        player.vy = JUMP_VELOCITY;
        player.onGround = false;
        logEvent("你跃入空中！");
    }
}

function applyPhysics(dt) {
    player.vy += GRAVITY;
    if (player.vy > MAX_FALL_SPEED) player.vy = MAX_FALL_SPEED;

    moveAndCollide(player, player.vx * dt, 0);
    moveAndCollide(player, 0, player.vy * dt);
}

function moveAndCollide(entity, dx, dy) {
    const newX = entity.x + dx;
    const newY = entity.y + dy;

    const halfWidth = entity.width * 0.5;
    const halfHeight = entity.height * 0.5;

    const left = Math.floor((newX - halfWidth + COLLIDE_EPS) / TILE_SIZE);
    const right = Math.floor((newX + halfWidth - COLLIDE_EPS) / TILE_SIZE);
    const top = Math.floor((newY - halfHeight + COLLIDE_EPS) / TILE_SIZE);
    const bottom = Math.floor((newY + halfHeight - COLLIDE_EPS) / TILE_SIZE);

    if (dx !== 0) {
        const checkX = dx > 0 ? right : left;
        for (let y = top; y <= bottom; y += 1) {
            if (BLOCK_DATA[getBlock(checkX, y)].solid) {
                entity.vx = 0;
                return;
            }
        }
        entity.x = newX;
    }

    if (dy !== 0) {
        const checkY = dy > 0 ? bottom : top;
        for (let x = left; x <= right; x += 1) {
            if (BLOCK_DATA[getBlock(x, checkY)].solid) {
                if (dy > 0) {
                    entity.onGround = true;
                    entity.vy = 0;
                    entity.y = checkY * TILE_SIZE - halfHeight + COLLIDE_EPS;
                } else {
                    entity.vy = 0;
                    entity.y = checkY * TILE_SIZE + TILE_SIZE + halfHeight - COLLIDE_EPS;
                }
                return;
            }
        }
        entity.y = newY;
        if (dy > 0) entity.onGround = false;
    }
}

function updateCamera() {
    const marginX = canvas.width * 0.3;
    const marginY = canvas.height * 0.3;
    const targetX = player.x - canvas.width * 0.5;
    const targetY = player.y - canvas.height * 0.5;
    camera.x += (targetX - camera.x) * 0.15;
    camera.y += (targetY - camera.y) * 0.15;
    camera.x = Math.max(0, Math.min(camera.x, WORLD_WIDTH * TILE_SIZE - canvas.width));
    camera.y = Math.max(0, Math.min(camera.y, WORLD_HEIGHT * TILE_SIZE - canvas.height));
}

function updateMining(dt) {
    if (!mouseState.left) {
        miningState.active = false;
        miningState.progress = 0;
        return;
    }
    const tileX = Math.floor(mouseState.worldX / TILE_SIZE);
    const tileY = Math.floor(mouseState.worldY / TILE_SIZE);
    if (tileX < 0 || tileY < 0 || tileX >= WORLD_WIDTH || tileY >= WORLD_HEIGHT) {
        miningState.active = false;
        miningState.progress = 0;
        return;
    }
    const distance = Math.hypot(tileX * TILE_SIZE + TILE_SIZE / 2 - player.x, tileY * TILE_SIZE + TILE_SIZE / 2 - player.y);
    if (distance > TILE_SIZE * 6) {
        miningState.active = false;
        miningState.progress = 0;
        return;
    }
    const blockId = getBlock(tileX, tileY);
    if (blockId === BLOCK.AIR) {
        miningState.active = false;
        miningState.progress = 0;
        return;
    }
    if (!miningState.active || miningState.tileX !== tileX || miningState.tileY !== tileY) {
        miningState.active = true;
        miningState.tileX = tileX;
        miningState.tileY = tileY;
        miningState.progress = 0;
        miningState.timeToBreak = Math.max(0.1, BLOCK_DATA[blockId].hardness);
    }
    player.stamina = Math.max(0, player.stamina - dt * 8);
    const miningSpeed = 1 + (1 - player.stamina / player.maxStamina) * 0.5;
    miningState.progress += dt * miningSpeed;
    if (miningState.progress >= miningState.timeToBreak) {
        destroyBlock(tileX, tileY, blockId);
        miningState.active = false;
        miningState.progress = 0;
    }
}

function destroyBlock(x, y, blockId) {
    setBlock(x, y, BLOCK.AIR);
    if (BLOCK_DATA[blockId].solid) {
        addBackgroundBlock(x, y, BLOCK.DIRT);
    }
    const drop = BLOCK_DATA[blockId].drop;
    if (drop) {
        const leftover = addItemToInventory(drop, 1);
        if (leftover > 0) {
            logEvent(`背包已满，无法拾取 ${ITEM_DATA[drop].name}。`);
        } else {
            logEvent(`获得 ${ITEM_DATA[drop].name}`);
        }
    }
    updateRecipesUI();
}

function handlePlacement() {
    if (!mouseState.justRightPressed) return;
    mouseState.justRightPressed = false;
    const slot = inventory.hotbar[player.selectedSlot];
    if (!slot) return;
    const itemInfo = ITEM_DATA[slot.itemId];
    if (!itemInfo || itemInfo.placeBlock === null || itemInfo.placeBlock === undefined) return;

    const tileX = Math.floor(mouseState.worldX / TILE_SIZE);
    const tileY = Math.floor(mouseState.worldY / TILE_SIZE);
    if (tileX < 0 || tileY < 0 || tileX >= WORLD_WIDTH || tileY >= WORLD_HEIGHT) return;
    if (getBlock(tileX, tileY) !== BLOCK.AIR) return;
    if (BLOCK_DATA[itemInfo.placeBlock].solid && isCollidingWithPlayer(tileX, tileY)) return;

    setBlock(tileX, tileY, itemInfo.placeBlock);
    consumeFromHotbar(player.selectedSlot, 1);
    logEvent(`放置了 ${itemInfo.name}`);
}

function isCollidingWithPlayer(tileX, tileY) {
    const tileRect = {
        x: tileX * TILE_SIZE,
        y: tileY * TILE_SIZE,
        size: TILE_SIZE,
    };
    const playerRect = {
        x: player.x - player.width * 0.5,
        y: player.y - player.height * 0.5,
        width: player.width,
        height: player.height,
    };
    return !(
        tileRect.x + tileRect.size <= playerRect.x ||
        tileRect.x >= playerRect.x + playerRect.width ||
        tileRect.y + tileRect.size <= playerRect.y ||
        tileRect.y >= playerRect.y + playerRect.height
    );
}

function update(dt) {
    handleInput(dt);
    applyPhysics(dt);
    updateCamera();
    updateMining(dt);
    handlePlacement();

    player.health = Math.min(player.maxHealth, player.health + dt * 1.2);
    player.stamina = Math.min(player.maxStamina, player.stamina + dt * 15 * (player.onGround ? 1 : 0.3));

    uiTimer += dt;
    if (uiTimer >= UI_REFRESH_INTERVAL) {
        updatePlayerStatsUI();
        updateRecipesUI();
        uiTimer = 0;
    }
}

function render() {
    ctx.fillStyle = "#050d1a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawSky();
    drawBackground();
    drawWorld();
    drawPlayer();
    drawMiningProgress();
    drawCursorHighlight();
}

function drawSky() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#0f172a");
    gradient.addColorStop(0.4, "#1d2942");
    gradient.addColorStop(1, "#0b1120");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawBackground() {
    const startX = Math.floor(camera.x / TILE_SIZE) - 1;
    const endX = Math.ceil((camera.x + canvas.width) / TILE_SIZE) + 1;
    const startY = Math.floor(camera.y / TILE_SIZE) - 1;
    const endY = Math.ceil((camera.y + canvas.height) / TILE_SIZE) + 1;

    ctx.globalAlpha = 0.35;
    for (let x = startX; x <= endX; x += 1) {
        for (let y = startY; y <= endY; y += 1) {
            const blockId = getBackgroundBlock(x, y);
            if (blockId === BLOCK.AIR) continue;
            const blockInfo = BLOCK_DATA[blockId];
            ctx.fillStyle = blockInfo.color;
            ctx.fillRect(
                Math.floor(x * TILE_SIZE - camera.x),
                Math.floor(y * TILE_SIZE - camera.y),
                TILE_SIZE,
                TILE_SIZE
            );
        }
    }
    ctx.globalAlpha = 1;
}

function drawWorld() {
    const startX = Math.floor(camera.x / TILE_SIZE) - 1;
    const endX = Math.ceil((camera.x + canvas.width) / TILE_SIZE) + 1;
    const startY = Math.floor(camera.y / TILE_SIZE) - 1;
    const endY = Math.ceil((camera.y + canvas.height) / TILE_SIZE) + 1;

    const lightSources = [];
    for (let x = startX; x <= endX; x += 1) {
        for (let y = startY; y <= endY; y += 1) {
            const blockId = getBlock(x, y);
            if (blockId === BLOCK.AIR) continue;
            const blockInfo = BLOCK_DATA[blockId];
            ctx.fillStyle = blockInfo.color;
            const screenX = Math.floor(x * TILE_SIZE - camera.x);
            const screenY = Math.floor(y * TILE_SIZE - camera.y);
            ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);

            if (blockInfo.light > 0) {
                lightSources.push({ x: screenX + TILE_SIZE / 2, y: screenY + TILE_SIZE / 2, strength: blockInfo.light });
            }
        }
    }

    if (lightSources.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        lightSources.forEach((light) => {
            const gradient = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.strength * 80);
            gradient.addColorStop(0, "rgba(255, 183, 77, 0.8)");
            gradient.addColorStop(1, "rgba(255, 183, 77, 0)");
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(light.x, light.y, light.strength * 80, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }
}

function drawPlayer() {
    const screenX = Math.floor(player.x - camera.x);
    const screenY = Math.floor(player.y - camera.y);

    ctx.save();
    ctx.translate(screenX, screenY);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-player.width * 0.5, -player.height * 0.5, player.width, player.height);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-player.width * 0.4, -player.height * 0.5, player.width * 0.8, player.height * 0.3);
    ctx.restore();
}

function drawMiningProgress() {
    if (!miningState.active) return;
    const screenX = miningState.tileX * TILE_SIZE - camera.x;
    const screenY = miningState.tileY * TILE_SIZE - camera.y;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
    ctx.lineWidth = 2;
    ctx.strokeRect(screenX - 1, screenY - 1, TILE_SIZE + 2, TILE_SIZE + 2);

    const progressRatio = miningState.progress / miningState.timeToBreak;
    ctx.fillStyle = "rgba(56, 189, 248, 0.6)";
    ctx.fillRect(screenX, screenY + TILE_SIZE - 4, TILE_SIZE * progressRatio, 4);
}

function drawCursorHighlight() {
    const tileX = Math.floor(mouseState.worldX / TILE_SIZE);
    const tileY = Math.floor(mouseState.worldY / TILE_SIZE);
    const screenX = tileX * TILE_SIZE - camera.x;
    const screenY = tileY * TILE_SIZE - camera.y;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.6)";
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
    ctx.setLineDash([]);
}

function gameLoop(timestamp) {
    const delta = (timestamp - lastTime) / 1000 || 0;
    lastTime = timestamp;
    const dt = Math.min(0.05, delta);
    update(dt);
    render();
    requestAnimationFrame(gameLoop);
}

function onKeyDown(e) {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    switch (e.code) {
        case "KeyA":
        case "ArrowLeft":
            inputState.left = true;
            break;
        case "KeyD":
        case "ArrowRight":
            inputState.right = true;
            break;
        case "KeyW":
        case "ArrowUp":
            inputState.up = true;
            break;
        case "Space":
            inputState.jump = true;
            break;
        case "ShiftLeft":
        case "ShiftRight":
            inputState.run = true;
            break;
        default: {
            if (e.code.startsWith("Digit")) {
                const index = parseInt(e.code.replace("Digit", ""), 10);
                if (!Number.isNaN(index)) {
                    player.selectedSlot = (index + 9) % 10;
                    updateInventoryUI();
                }
            }
            break;
        }
    }
}

function onKeyUp(e) {
    switch (e.code) {
        case "KeyA":
        case "ArrowLeft":
            inputState.left = false;
            break;
        case "KeyD":
        case "ArrowRight":
            inputState.right = false;
            break;
        case "KeyW":
        case "ArrowUp":
            inputState.up = false;
            break;
        case "Space":
            inputState.jump = false;
            break;
        case "ShiftLeft":
        case "ShiftRight":
            inputState.run = false;
            break;
        default:
            break;
    }
}

function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseState.x = e.clientX - rect.left;
    mouseState.y = e.clientY - rect.top;
    mouseState.worldX = mouseState.x + camera.x;
    mouseState.worldY = mouseState.y + camera.y;
}

function onMouseDown(e) {
    if (e.button === 0) {
        mouseState.left = true;
    }
    if (e.button === 2) {
        mouseState.right = true;
        mouseState.justRightPressed = true;
    }
}

function onMouseUp(e) {
    if (e.button === 0) {
        mouseState.left = false;
    }
    if (e.button === 2) {
        mouseState.right = false;
    }
}

function initEventListeners() {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", resizeCanvas);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("mouseup", onMouseUp);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}

function giveStarterKit() {
    addItemToInventory("wood", 24);
    addItemToInventory("torch", 6);
    addItemToInventory("dirt", 24);
    addItemToInventory("plank", 18);
    updateInventoryUI();
    updatePlayerStatsUI();
    updateRecipesUI();
}

function init() {
    resizeCanvas();
    generateWorld();
    giveStarterKit();
    initEventListeners();
    onMouseMove({ clientX: canvas.width / 2, clientY: canvas.height / 2, preventDefault() {} });
    requestAnimationFrame(gameLoop);
}

init();
