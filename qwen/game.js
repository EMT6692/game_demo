// Terraria-style game implementation
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const TILE_SIZE = 32;
const WORLD_WIDTH = 100;  // 100 tiles wide
const WORLD_HEIGHT = 60;  // 60 tiles high
const GRAVITY = 0.5;
const JUMP_FORCE = -10;
const MOVE_SPEED = 4;

// Game state
let player = {
    x: 100,
    y: 300,
    width: 24,
    height: 40,
    velocityX: 0,
    velocityY: 0,
    onGround: false,
    health: 100,
    maxHealth: 100,
    selectedBlock: 'dirt',
    facing: 1, // 1 for right, -1 for left
    attackCooldown: 0
};

// Block types
const BLOCK_TYPES = {
    air: { id: 0, name: 'Air', color: '#87CEEB', walkable: true },
    dirt: { id: 1, name: 'Dirt', color: '#8B4513', walkable: false },
    stone: { id: 2, name: 'Stone', color: '#808080', walkable: false },
    wood: { id: 3, name: 'Wood', color: '#8B4513', walkable: false },
    grass: { id: 4, name: 'Grass', color: '#228B22', walkable: false },
    sand: { id: 5, name: 'Sand', color: '#F4A460', walkable: false },
    water: { id: 6, name: 'Water', color: '#1E90FF', walkable: true, liquid: true }
};

// Enemy types
const ENEMY_TYPES = {
    slime: { 
        name: 'Slime', 
        width: 20, 
        height: 20, 
        color: '#00FF00', 
        speed: 1, 
        health: 30,
        damage: 10
    },
    zombie: { 
        name: 'Zombie', 
        width: 24, 
        height: 40, 
        color: '#8B4513', 
        speed: 0.8, 
        health: 50,
        damage: 15
    }
};

// Enemies array
let enemies = [];

// World data - initialize with procedural terrain
let world = [];
let inventory = {};

function generateTerrain() {
    // Create a height map using simple noise
    const surfaceHeight = [];
    for (let x = 0; x < WORLD_WIDTH; x++) {
        // Generate surface height with some variation
        const baseHeight = 28 + Math.floor(Math.sin(x * 0.1) * 3); // Base surface at y=28 with waves
        const variation = Math.floor(Math.random() * 3 - 1); // Small random variation
        surfaceHeight[x] = baseHeight + variation;
    }
    
    // Initialize world
    for (let y = 0; y < WORLD_HEIGHT; y++) {
        world[y] = [];
        for (let x = 0; x < WORLD_WIDTH; x++) {
            const height = surfaceHeight[x];
            
            if (y < height - 5) {
                // Deep underground - mostly stone
                if (y < 5) {
                    // Bedrock at the bottom
                    world[y][x] = BLOCK_TYPES.stone.id;
                } else {
                    // Mostly stone with some dirt deeper up
                    if (Math.random() > 0.8) {
                        world[y][x] = BLOCK_TYPES.dirt.id;
                    } else {
                        world[y][x] = BLOCK_TYPES.stone.id;
                    }
                }
            } else if (y < height - 1) {
                // Underground dirt layer
                world[y][x] = BLOCK_TYPES.dirt.id;
            } else if (y === height - 1) {
                // Surface layer - grass
                world[y][x] = BLOCK_TYPES.grass.id;
            } else if (y === height) {
                // Surface - could be sand or grass
                if (Math.random() > 0.85) {
                    world[y][x] = BLOCK_TYPES.sand.id;
                } else {
                    world[y][x] = BLOCK_TYPES.grass.id;
                }
            } else {
                // Air above ground
                world[y][x] = BLOCK_TYPES.air.id;
            }
        }
    }
    
    // Add more features after basic terrain is created
    addFeatures();
}

function addFeatures() {
    // Add trees on grass blocks
    for (let x = 0; x < WORLD_WIDTH; x++) {
        // Find the surface height at this x position
        for (let y = 0; y < WORLD_HEIGHT; y++) {
            if (getTile(x, y) === BLOCK_TYPES.grass.id && getTile(x, y-1) === BLOCK_TYPES.air.id) {
                // Add a tree occasionally
                if (Math.random() > 0.7) {
                    // Tree trunk - 3-5 blocks tall
                    const trunkHeight = 3 + Math.floor(Math.random() * 3);
                    for (let i = 1; i <= trunkHeight; i++) {
                        if (y - i >= 0) {
                            setTile(x, y - i, BLOCK_TYPES.wood.id);
                            
                            // Add leaves on top of trunk
                            if (i === trunkHeight) {
                                addLeaves(x, y - i);
                            }
                        }
                    }
                }
                break; // Found surface, move to next x
            }
        }
    }
    
    // Add ore deposits in stone layers
    for (let i = 0; i < 50; i++) { // Add 50 ore deposits
        const oreX = Math.floor(Math.random() * (WORLD_WIDTH - 20)) + 10; // Avoid edges
        const oreY = 10 + Math.floor(Math.random() * 30); // Mostly underground
        
        // Create a small ore patch
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                const nx = oreX + dx;
                const ny = oreY + dy;
                
                if (nx >= 0 && nx < WORLD_WIDTH && ny >= 0 && ny < WORLD_HEIGHT) {
                    if (getTile(nx, ny) === BLOCK_TYPES.stone.id && Math.random() > 0.3) {
                        // Replace some stone with ore (using dirt as placeholder ore)
                        setTile(nx, ny, BLOCK_TYPES.dirt.id);
                    }
                }
            }
        }
    }
    
    // Add water/lava pools underground
    for (let i = 0; i < 5; i++) {
        const poolX = Math.floor(Math.random() * (WORLD_WIDTH - 20)) + 10;
        const poolY = 20 + Math.floor(Math.random() * 20); // Underground
        
        // Create a small pool
        for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -2; dy <= 1; dy++) {
                const nx = poolX + dx;
                const ny = poolY + dy;
                
                if (nx >= 0 && nx < WORLD_WIDTH && ny >= 0 && ny < WORLD_HEIGHT) {
                    if (Math.abs(dx) + Math.abs(dy) <= 3) { // Roughly circular pool
                        // Check if surrounded by stone or dirt to make it a pool
                        if (getTile(nx, ny) !== BLOCK_TYPES.air.id) {
                            setTile(nx, ny, BLOCK_TYPES.water.id);
                        }
                    }
                }
            }
        }
    }
    
    // Add caves (air pockets)
    for (let i = 0; i < 8; i++) {
        const caveX = Math.floor(Math.random() * (WORLD_WIDTH - 20)) + 10;
        const caveY = 15 + Math.floor(Math.random() * 25); // Underground
        
        // Create a small cave
        for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -2; dy <= 2; dy++) {
                const nx = caveX + dx;
                const ny = caveY + dy;
                
                if (nx >= 0 && nx < WORLD_WIDTH && ny >= 0 && ny < WORLD_HEIGHT) {
                    if (Math.sqrt(dx*dx + dy*dy) <= 2.5) { // Circular cave
                        setTile(nx, ny, BLOCK_TYPES.air.id);
                    }
                }
            }
        }
    }
}

function addLeaves(x, y) {
    // Add leaves around the top of the tree
    for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 0; dy++) {
            const nx = x + dx;
            const ny = y + dy;
            
            if (nx >= 0 && nx < WORLD_WIDTH && ny >= 0 && ny < WORLD_HEIGHT) {
                // Don't place leaves where there's already something
                if (getTile(nx, ny) === BLOCK_TYPES.air.id && Math.abs(dx) + Math.abs(dy) <= 3) {
                    // Leaves have a chance to not be placed at the edges
                    if (Math.abs(dx) < 2 || Math.abs(dy) < 2 || Math.random() > 0.5) {
                        setTile(nx, ny, BLOCK_TYPES.wood.id); // Using wood for leaves in this simple version
                    }
                }
            }
        }
    }
}

function initializeWorld() {
    generateTerrain();
    
    // Spawn initial enemies
    spawnEnemies();
}

function spawnEnemies() {
    // Spawn some enemies in the world
    for (let i = 0; i < 10; i++) {
        // Random position on grass surface
        const x = Math.floor(Math.random() * (WORLD_WIDTH - 20)) + 10;
        let y = -1;
        
        // Find surface height at this x position
        for (let testY = 0; testY < WORLD_HEIGHT; testY++) {
            if (getTile(x, testY) === BLOCK_TYPES.grass.id) {
                y = testY;
                break;
            }
        }
        
        if (y !== -1) {
            // Spawn enemy above the surface
            const enemyType = Math.random() > 0.5 ? 'slime' : 'zombie';
            createEnemy(x * TILE_SIZE, (y - 1) * TILE_SIZE, enemyType);
        }
    }
}

function createEnemy(x, y, type) {
    const enemyData = ENEMY_TYPES[type];
    enemies.push({
        x: x,
        y: y,
        width: enemyData.width,
        height: enemyData.height,
        velocityX: (Math.random() > 0.5 ? 1 : -1) * enemyData.speed,
        velocityY: 0,
        type: type,
        health: enemyData.health,
        maxHealth: enemyData.health,
        color: enemyData.color,
        damage: enemyData.damage,
        direction: Math.random() > 0.5 ? 1 : -1
    });
}

function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        const enemyData = ENEMY_TYPES[enemy.type];
        
        // Apply gravity to enemy
        enemy.velocityY += GRAVITY;
        
        // Update position
        enemy.x += enemy.velocityX;
        enemy.y += enemy.velocityY;
        
        // Simple AI: change direction occasionally or when hitting a wall
        const nextX = Math.floor((enemy.x + enemy.velocityX * 2) / TILE_SIZE);
        const nextY = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
        const belowX = Math.floor(enemy.x / TILE_SIZE);
        const belowY = Math.floor((enemy.y + enemy.height + 1) / TILE_SIZE);
        
        // Check if enemy is about to hit a block or if there's no ground below
        const willHitBlock = getTile(nextX, Math.floor(enemy.y / TILE_SIZE)) !== BLOCK_TYPES.air.id;
        const hasGround = getTile(belowX, belowY) !== BLOCK_TYPES.air.id;
        
        if (willHitBlock || !hasGround || Math.random() < 0.01) {
            enemy.velocityX *= -1; // Reverse direction
        }
        
        // Check collision with blocks
        // Check for ground collision
        if (getTile(Math.floor(enemy.x / TILE_SIZE), belowY) !== BLOCK_TYPES.air.id || 
            getTile(Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE), belowY) !== BLOCK_TYPES.air.id) {
            enemy.y = belowY * TILE_SIZE - enemy.height;
            enemy.velocityY = 0;
        }
        
        // Side collision
        const topY = Math.floor(enemy.y / TILE_SIZE);
        const bottomY = Math.floor((enemy.y + enemy.height - 1) / TILE_SIZE);
        
        if (enemy.velocityX > 0) { // Moving right
            const rightX = Math.floor((enemy.x + enemy.width) / TILE_SIZE);
            if (getTile(rightX, topY) !== BLOCK_TYPES.air.id || getTile(rightX, bottomY) !== BLOCK_TYPES.air.id) {
                enemy.velocityX *= -1;
            }
        } else if (enemy.velocityX < 0) { // Moving left
            const leftX = Math.floor(enemy.x / TILE_SIZE);
            if (getTile(leftX, topY) !== BLOCK_TYPES.air.id || getTile(leftX, bottomY) !== BLOCK_TYPES.air.id) {
                enemy.velocityX *= -1;
            }
        }
        
        // Check collision with player
        if (isColliding(player, enemy)) {
            // Hurt player
            if (player.invincibleTimer <= 0) {
                player.health -= enemy.damage;
                player.invincibleTimer = 60; // 1 second of invincibility
                
                // Knockback
                const knockback = 5;
                player.velocityX = enemy.x < player.x ? -knockback : knockback;
                
                updateUI();
                
                if (player.health <= 0) {
                    // Player died - reset position
                    player.x = 100;
                    player.y = 300;
                    player.health = player.maxHealth;
                    updateUI();
                }
            }
        }
        
        // Remove enemy if health <= 0
        if (enemy.health <= 0) {
            // Add to inventory when killed
            const dropType = enemy.type === 'slime' ? 'dirt' : 'dirt'; // Simple drop
            inventory[dropType] = (inventory[dropType] || 0) + 1;
            updateUI();
            
            enemies.splice(i, 1);
        }
    }
}

function isColliding(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function drawEnemies() {
    enemies.forEach(enemy => {
        // Draw enemy body
        ctx.fillStyle = enemy.color;
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        
        // Draw enemy eyes
        ctx.fillStyle = '#000';
        const eyeOffset = enemy.direction > 0 ? 5 : 2;  // Offset based on direction
        ctx.fillRect(enemy.x + eyeOffset, enemy.y + 5, 3, 3);
        ctx.fillRect(enemy.x + enemy.width - 6, enemy.y + 5, 3, 3);
        
        // Draw health bar
        const healthPercent = enemy.health / enemy.maxHealth;
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(enemy.x, enemy.y - 8, enemy.width, 4);
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(enemy.x, enemy.y - 8, enemy.width * healthPercent, 4);
    });
}

function getTile(x, y) {
    if (x < 0 || x >= WORLD_WIDTH || y < 0 || y >= WORLD_HEIGHT) {
        return BLOCK_TYPES.stone.id; // Boundary is stone
    }
    return world[y][x];
}

function setTile(x, y, blockType) {
    if (x < 0 || x >= WORLD_WIDTH || y < 0 || y >= WORLD_HEIGHT) {
        return false;
    }
    world[y][x] = blockType;
    return true;
}

function drawWorld() {
    for (let y = 0; y < WORLD_HEIGHT; y++) {
        for (let x = 0; x < WORLD_WIDTH; x++) {
            const tileId = getTile(x, y);
            const blockType = Object.values(BLOCK_TYPES).find(b => b.id === tileId);
            
            if (blockType) {
                ctx.fillStyle = blockType.color;
                ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
                
                // Draw border for some blocks
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
                ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            }
        }
    }
}

function drawPlayer() {
    // Draw player body with color based on invincibility
    if (player.invincibleTimer > 0 && Math.floor(player.invincibleTimer / 5) % 2 === 0) {
        ctx.fillStyle = '#FF6666'; // Flash when invincible
    } else {
        ctx.fillStyle = '#FF0000';
    }
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    // Draw simple face showing direction
    ctx.fillStyle = '#000';
    // Eyes look in the direction the player is facing
    const eyeOffsetX = player.facing > 0 ? 3 : 18;
    ctx.fillRect(player.x + eyeOffsetX, player.y + 5, 3, 3); // Eye
    ctx.fillRect(player.x + player.width - eyeOffsetX - 3, player.y + 5, 3, 3); // Eye
    
    // Draw weapon/swing indicator when attacking
    if (player.attackCooldown > 15) {
        ctx.strokeStyle = '#FFFF00';
        ctx.lineWidth = 3;
        const weaponX = player.x + (player.facing > 0 ? player.width : -20);
        ctx.beginPath();
        ctx.moveTo(player.x + player.width/2, player.y + player.height/2);
        ctx.lineTo(weaponX + (player.facing > 0 ? 20 : 0), player.y + player.height/2);
        ctx.stroke();
    }
}

function updatePlayer() {
    // Apply gravity
    player.velocityY += GRAVITY;
    
    // Update position
    player.x += player.velocityX;
    player.y += player.velocityY;
    
    // Collision detection with blocks
    let onGround = false;
    
    // Check for collisions with blocks below
    const feetX1 = Math.floor(player.x / TILE_SIZE);
    const feetX2 = Math.floor((player.x + player.width - 1) / TILE_SIZE);
    const feetY = Math.floor((player.y + player.height) / TILE_SIZE);
    
    if (getTile(feetX1, feetY) !== BLOCK_TYPES.air.id || getTile(feetX2, feetY) !== BLOCK_TYPES.air.id) {
        player.y = feetY * TILE_SIZE - player.height;
        player.velocityY = 0;
        onGround = true;
    }
    
    // Check for collisions with blocks above
    const headX1 = Math.floor(player.x / TILE_SIZE);
    const headX2 = Math.floor((player.x + player.width - 1) / TILE_SIZE);
    const headY = Math.floor(player.y / TILE_SIZE);
    
    if (getTile(headX1, headY) !== BLOCK_TYPES.air.id || getTile(headX2, headY) !== BLOCK_TYPES.air.id) {
        player.y = (headY + 1) * TILE_SIZE;
        player.velocityY = 0;
    }
    
    // Side collisions
    const topY = Math.floor(player.y / TILE_SIZE);
    const bottomY = Math.floor((player.y + player.height - 1) / TILE_SIZE);
    
    if (player.velocityX > 0) { // Moving right
        const rightX = Math.floor((player.x + player.width) / TILE_SIZE);
        if (getTile(rightX, topY) !== BLOCK_TYPES.air.id || getTile(rightX, bottomY) !== BLOCK_TYPES.air.id) {
            player.x = rightX * TILE_SIZE - player.width;
            player.velocityX = 0;
        }
    } else if (player.velocityX < 0) { // Moving left
        const leftX = Math.floor(player.x / TILE_SIZE);
        if (getTile(leftX, topY) !== BLOCK_TYPES.air.id || getTile(leftX, bottomY) !== BLOCK_TYPES.air.id) {
            player.x = (leftX + 1) * TILE_SIZE;
            player.velocityX = 0;
        }
    }
    
    player.onGround = onGround;
    
    // Boundary checks
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > WORLD_WIDTH * TILE_SIZE) {
        player.x = WORLD_WIDTH * TILE_SIZE - player.width;
    }
    if (player.y < 0) player.y = 0;
    if (player.y > WORLD_HEIGHT * TILE_SIZE) {
        // Player fell off the world - respawn at top
        player.x = 100;
        player.y = 300;
        player.health = Math.max(0, player.health - 20);
        updateUI();
    }
}

function handleInput() {
    player.velocityX = 0;
    
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
        player.velocityX = -MOVE_SPEED;
    }
    if (keys['ArrowRight'] || keys['d'] || keys['D']) {
        player.velocityX = MOVE_SPEED;
    }
    if ((keys[' '] || keys['ArrowUp'] || keys['w'] || keys['W']) && player.onGround) {
        player.velocityY = JUMP_FORCE;
        player.onGround = false;
    }
}

// Keyboard input handling
const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    
    // Attack with key
    if (e.key === 'x' || e.key === 'X') {
        attemptAttack();
    }
});
window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Mouse input handling for mining and placing
canvas.addEventListener('click', (e) => {
    // Calculate which tile was clicked
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const tileX = Math.floor(mouseX / TILE_SIZE);
    const tileY = Math.floor(mouseY / TILE_SIZE);
    
    // Check if clicking on an enemy first
    const mouseWorldX = mouseX;
    const mouseWorldY = mouseY;
    
    let attackedEnemy = false;
    for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];
        if (mouseWorldX > enemy.x && mouseWorldX < enemy.x + enemy.width &&
            mouseWorldY > enemy.y && mouseWorldY < enemy.y + enemy.height) {
            // Attack the enemy
            enemy.health -= 25; // Damage amount
            attackedEnemy = true;
            break;
        }
    }
    
    if (!attackedEnemy) {
        // Mine the block
        const blockType = getTile(tileX, tileY);
        if (blockType !== BLOCK_TYPES.air.id && blockType !== BLOCK_TYPES.water.id) {
            // Add to inventory
            const blockName = Object.keys(BLOCK_TYPES).find(key => BLOCK_TYPES[key].id === blockType);
            if (blockName) {
                inventory[blockName] = (inventory[blockName] || 0) + 1;
                setTile(tileX, tileY, BLOCK_TYPES.air.id);
                updateUI();
            }
        }
    }
});

canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault(); // Prevent context menu
    
    // Calculate which tile was clicked
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const tileX = Math.floor(mouseX / TILE_SIZE);
    const tileY = Math.floor(mouseY / TILE_SIZE);
    
    // Place a block if player has it in inventory
    if (inventory[player.selectedBlock] && inventory[player.selectedBlock] > 0) {
        if (getTile(tileX, tileY) === BLOCK_TYPES.air.id) {
            const blockId = BLOCK_TYPES[player.selectedBlock].id;
            setTile(tileX, tileY, blockId);
            inventory[player.selectedBlock]--;
            updateUI();
        }
    }
});

// Attack function
function attemptAttack() {
    if (player.attackCooldown <= 0) {
        // Attack in front of the player
        const attackX = player.x + (player.facing > 0 ? player.width : -20);
        const attackY = player.y;
        const attackWidth = 20;
        const attackHeight = player.height;
        
        // Check for enemies in attack range
        for (let i = 0; i < enemies.length; i++) {
            const enemy = enemies[i];
            if (isColliding({x: attackX, y: attackY, width: attackWidth, height: attackHeight}, enemy)) {
                enemy.health -= 25; // Damage amount
            }
        }
        
        player.attackCooldown = 20; // Cooldown period
    }
}

// Add invincibility timer to player
if (!player.invincibleTimer) player.invincibleTimer = 0;

function updateUI() {
    // Update health display
    document.getElementById('healthValue').textContent = player.health;
    
    // Update inventory display
    const inventorySlots = document.getElementById('inventorySlots');
    inventorySlots.innerHTML = '';
    
    const blockTypes = Object.keys(BLOCK_TYPES).filter(key => key !== 'air');
    blockTypes.forEach(blockType => {
        const slot = document.createElement('div');
        slot.className = 'inventory-slot';
        slot.textContent = `${inventory[blockType] || 0}`;
        slot.style.backgroundColor = BLOCK_TYPES[blockType].color;
        
        // Add click to select block
        slot.addEventListener('click', () => {
            player.selectedBlock = blockType;
            // Highlight selected slot
            document.querySelectorAll('.inventory-slot').forEach(s => s.style.border = '1px solid #555');
            slot.style.border = '2px solid #fff';
        });
        
        inventorySlots.appendChild(slot);
    });
    
    // Highlight selected block
    document.querySelectorAll('.inventory-slot').forEach((slot, i) => {
        const blockType = blockTypes[i];
        if (blockType === player.selectedBlock) {
            slot.style.border = '2px solid #fff';
        }
    });
}

// Add a function to periodically spawn new enemies
function spawnEnemyPeriodically() {
    // Spawn a new enemy every 10 seconds
    setInterval(() => {
        if (enemies.length < 15) { // Don't exceed 15 enemies
            // Spawn near player but not too close
            const playerChunkX = Math.floor(player.x / (TILE_SIZE * 10));
            let spawnX, spawnY;
            
            // Try to find a valid spawn location near the player
            for (let attempts = 0; attempts < 20; attempts++) {
                const offsetX = Math.floor(Math.random() * 20) - 10; // -10 to 10 chunks
                spawnX = (playerChunkX + offsetX) * 10 * TILE_SIZE;
                
                if (spawnX < 0) spawnX = 0;
                if (spawnX >= WORLD_WIDTH * TILE_SIZE) spawnX = (WORLD_WIDTH - 2) * TILE_SIZE;
                
                // Find ground level at this x position
                for (let testY = 0; testY < WORLD_HEIGHT; testY++) {
                    if (getTile(Math.floor(spawnX / TILE_SIZE), testY) === BLOCK_TYPES.grass.id) {
                        spawnY = (testY - 1) * TILE_SIZE;
                        break;
                    }
                }
                
                // Check if this is far enough from the player
                const distance = Math.sqrt(Math.pow(spawnX - player.x, 2) + Math.pow(spawnY - player.y, 2));
                if (distance > 100 && spawnY) { // At least 100 pixels away
                    const enemyType = Math.random() > 0.7 ? 'slime' : 'zombie';
                    createEnemy(spawnX, spawnY, enemyType);
                    break;
                }
            }
        }
    }, 10000); // 10 seconds
}

// Call this function when initializing the game
function initGame() {
    initializeWorld();
    updateUI();
    spawnEnemyPeriodically(); // Start spawning enemies periodically
    gameLoop();
}

function gameLoop() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Handle input
    handleInput();
    
    // Update game state
    updatePlayer();
    updateEnemies();
    
    // Update cooldowns and timers
    if (player.attackCooldown > 0) player.attackCooldown--;
    if (player.invincibleTimer > 0) player.invincibleTimer--;
    
    // Draw everything
    drawWorld();
    drawEnemies(); // Draw enemies before player so player appears on top
    drawPlayer();
    
    // Continue the game loop
    requestAnimationFrame(gameLoop);
}

// Initialize the game
function initGame() {
    initializeWorld();
    updateUI();
    gameLoop();
}

// Start the game when the page loads
window.onload = function() {
    initGame();
};