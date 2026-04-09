// ==================== 游戏配置 ====================
const CONFIG = {
    TILE_SIZE: 24,
    WORLD_WIDTH: 80,
    WORLD_HEIGHT: 50,
    GRAVITY: 0.6,
    JUMP_FORCE: -12,
    MOVE_SPEED: 4,
    MAX_HEALTH: 100,
    MAX_ENERGY: 100,
    DAY_LENGTH: 120000, // 2分钟一个昼夜循环
};

// ==================== 方块类型定义 ====================
const BLOCKS = {
    AIR: { id: 0, name: '空气', color: null, solid: false, health: 0 },
    DIRT: { id: 1, name: '泥土', color: '#8B4513', solid: true, health: 3, icon: '🟫' },
    STONE: { id: 2, name: '石头', color: '#808080', solid: true, health: 5, icon: '⬜' },
    GRASS: { id: 3, name: '草地', color: '#228B22', solid: true, health: 3, icon: '🟩' },
    WOOD: { id: 4, name: '木材', color: '#8B4513', solid: true, health: 4, icon: '🟫' },
    COAL: { id: 5, name: '煤炭', color: '#2F4F4F', solid: true, health: 6, icon: '⬛' },
    IRON: { id: 6, name: '铁矿', color: '#B87333', solid: true, health: 8, icon: '🟧' },
    GOLD: { id: 7, name: '金矿', color: '#FFD700', solid: true, health: 10, icon: '🟨' },
    WATER: { id: 8, name: '水', color: '#1E90FF', solid: false, health: 0, icon: '💧' },
};

// ==================== 物品定义 ====================
const ITEMS = {
    DIRT: { id: 'dirt', name: '泥土', icon: '🟫', stackable: true, placeable: BLOCKS.DIRT },
    STONE: { id: 'stone', name: '石头', icon: '⬜', stackable: true, placeable: BLOCKS.STONE },
    WOOD: { id: 'wood', name: '木材', icon: '🟫', stackable: true, placeable: BLOCKS.WOOD },
    COAL: { id: 'coal', name: '煤炭', icon: '⬛', stackable: true },
    IRON: { id: 'iron', name: '铁锭', icon: '🟧', stackable: true },
    GOLD: { id: 'gold', name: '金锭', icon: '🟨', stackable: true },
    PICKAXE: { id: 'pickaxe', name: '镐子', icon: '⛏️', stackable: false, tool: true, power: 2 },
    SWORD: { id: 'sword', name: '剑', icon: '⚔️', stackable: false, weapon: true, damage: 15 },
    TORCH: { id: 'torch', name: '火把', icon: '🔥', stackable: true },
};

// ==================== 合成配方 ====================
const RECIPES = [
    {
        result: { item: ITEMS.PICKAXE, count: 1 },
        materials: [
            { item: ITEMS.WOOD, count: 3 },
            { item: ITEMS.STONE, count: 5 }
        ]
    },
    {
        result: { item: ITEMS.SWORD, count: 1 },
        materials: [
            { item: ITEMS.WOOD, count: 2 },
            { item: ITEMS.IRON, count: 4 }
        ]
    },
    {
        result: { item: ITEMS.TORCH, count: 4 },
        materials: [
            { item: ITEMS.WOOD, count: 1 },
            { item: ITEMS.COAL, count: 1 }
        ]
    },
];

// ==================== 游戏类 ====================
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();
        
        this.world = new World();
        this.player = new Player(CONFIG.WORLD_WIDTH / 2, 10);
        this.inventory = new Inventory();
        this.camera = { x: 0, y: 0 };
        this.time = 0; // 0-1, 0是黎明，0.5是黄昏
        this.enemies = [];
        this.particles = [];
        
        this.keys = {};
        this.mouse = { x: 0, y: 0, left: false, right: false };
        
        this.setupEventListeners();
        this.initializeGame();
        this.gameLoop();
    }
    
    setupCanvas() {
        this.canvas.width = window.innerWidth - 300;
        this.canvas.height = window.innerHeight - 60;
    }
    
    initializeGame() {
        // 给玩家初始物品
        this.inventory.addItem(ITEMS.WOOD, 10);
        this.inventory.addItem(ITEMS.STONE, 10);
        this.showMessage('欢迎来到迷你泰拉瑞亚！开始你的冒险吧！');
    }
    
    setupEventListeners() {
        // 键盘事件
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            // 数字键切换物品
            if (e.key >= '1' && e.key <= '6') {
                this.inventory.selectSlot(parseInt(e.key) - 1);
            }
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // 鼠标事件
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouse.left = true;
            if (e.button === 2) this.mouse.right = true;
            e.preventDefault();
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.left = false;
            if (e.button === 2) this.mouse.right = false;
        });
        
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // 窗口调整
        window.addEventListener('resize', () => this.setupCanvas());
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // 更新时间
        this.time = (Date.now() % CONFIG.DAY_LENGTH) / CONFIG.DAY_LENGTH;
        
        // 更新玩家
        this.player.update(this);
        
        // 更新敌人
        if (this.time > 0.5 && Math.random() < 0.002) {
            this.spawnEnemy();
        }
        this.enemies.forEach((enemy, i) => {
            enemy.update(this);
            if (enemy.health <= 0) {
                this.enemies.splice(i, 1);
                this.inventory.addItem(ITEMS.COAL, Math.floor(Math.random() * 3) + 1);
            }
        });
        
        // 更新粒子
        this.particles.forEach((p, i) => {
            p.update();
            if (p.life <= 0) this.particles.splice(i, 1);
        });
        
        // 更新相机
        this.camera.x = this.player.x - this.canvas.width / 2;
        this.camera.y = this.player.y - this.canvas.height / 2;
        
        // 处理鼠标操作
        if (this.mouse.left) {
            this.handleLeftClick();
        }
        if (this.mouse.right) {
            this.handleRightClick();
        }
        
        // 更新UI
        this.updateUI();
    }
    
    handleLeftClick() {
        const worldX = Math.floor((this.mouse.x + this.camera.x) / CONFIG.TILE_SIZE);
        const worldY = Math.floor((this.mouse.y + this.camera.y) / CONFIG.TILE_SIZE);
        
        // 检查距离
        const dist = Math.sqrt(
            Math.pow(worldX * CONFIG.TILE_SIZE - this.player.x, 2) +
            Math.pow(worldY * CONFIG.TILE_SIZE - this.player.y, 2)
        );
        
        if (dist < 120) {
            const block = this.world.getBlock(worldX, worldY);
            if (block && block.id !== BLOCKS.AIR.id) {
                this.world.damageBlock(worldX, worldY, this.player.getMiningPower());
                
                if (this.world.getBlock(worldX, worldY).id === BLOCKS.AIR.id) {
                    // 方块被破坏，掉落物品
                    this.dropBlockItem(block, worldX, worldY);
                    this.createParticles(worldX * CONFIG.TILE_SIZE, worldY * CONFIG.TILE_SIZE, block.color);
                }
            } else {
                // 攻击敌人
                this.enemies.forEach(enemy => {
                    const enemyDist = Math.sqrt(
                        Math.pow(worldX * CONFIG.TILE_SIZE - enemy.x, 2) +
                        Math.pow(worldY * CONFIG.TILE_SIZE - enemy.y, 2)
                    );
                    if (enemyDist < 30) {
                        enemy.takeDamage(this.player.getAttackDamage());
                        this.createParticles(enemy.x, enemy.y, '#ff0000');
                    }
                });
            }
        }
    }
    
    handleRightClick() {
        const worldX = Math.floor((this.mouse.x + this.camera.x) / CONFIG.TILE_SIZE);
        const worldY = Math.floor((this.mouse.y + this.camera.y) / CONFIG.TILE_SIZE);
        
        const dist = Math.sqrt(
            Math.pow(worldX * CONFIG.TILE_SIZE - this.player.x, 2) +
            Math.pow(worldY * CONFIG.TILE_SIZE - this.player.y, 2)
        );
        
        if (dist < 120) {
            const selectedItem = this.inventory.getSelectedItem();
            if (selectedItem && selectedItem.item.placeable) {
                if (this.world.getBlock(worldX, worldY).id === BLOCKS.AIR.id) {
                    this.world.setBlock(worldX, worldY, selectedItem.item.placeable);
                    this.inventory.removeItem(selectedItem.item, 1);
                    this.mouse.right = false; // 防止连续放置
                }
            }
        }
    }
    
    dropBlockItem(block, x, y) {
        const itemMap = {
            [BLOCKS.DIRT.id]: ITEMS.DIRT,
            [BLOCKS.STONE.id]: ITEMS.STONE,
            [BLOCKS.GRASS.id]: ITEMS.DIRT,
            [BLOCKS.WOOD.id]: ITEMS.WOOD,
            [BLOCKS.COAL.id]: ITEMS.COAL,
            [BLOCKS.IRON.id]: ITEMS.IRON,
            [BLOCKS.GOLD.id]: ITEMS.GOLD,
        };
        
        const item = itemMap[block.id];
        if (item) {
            this.inventory.addItem(item, 1);
        }
    }
    
    createParticles(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }
    
    spawnEnemy() {
        const x = this.player.x + (Math.random() > 0.5 ? 400 : -400);
        const y = this.findGroundLevel(x);
        if (y > 0) {
            this.enemies.push(new Enemy(x, y));
        }
    }
    
    findGroundLevel(x) {
        const tileX = Math.floor(x / CONFIG.TILE_SIZE);
        for (let y = 0; y < CONFIG.WORLD_HEIGHT; y++) {
            if (this.world.getBlock(tileX, y).solid) {
                return y * CONFIG.TILE_SIZE - CONFIG.TILE_SIZE;
            }
        }
        return -1;
    }
    
    render() {
        // 清空画布
        this.ctx.fillStyle = this.getSkyColor();
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 渲染世界
        this.world.render(this.ctx, this.camera);
        
        // 渲染粒子
        this.particles.forEach(p => p.render(this.ctx, this.camera));
        
        // 渲染敌人
        this.enemies.forEach(e => e.render(this.ctx, this.camera));
        
        // 渲染玩家
        this.player.render(this.ctx, this.camera);
        
        // 渲染准星
        this.renderCrosshair();
    }
    
    getSkyColor() {
        if (this.time < 0.25) {
            // 黎明到白天
            const t = this.time / 0.25;
            return this.lerpColor('#1a1a2e', '#87CEEB', t);
        } else if (this.time < 0.5) {
            // 白天
            return '#87CEEB';
        } else if (this.time < 0.75) {
            // 黄昏
            const t = (this.time - 0.5) / 0.25;
            return this.lerpColor('#87CEEB', '#1a1a2e', t);
        } else {
            // 夜晚
            return '#0f0f1e';
        }
    }
    
    lerpColor(color1, color2, t) {
        const c1 = parseInt(color1.slice(1), 16);
        const c2 = parseInt(color2.slice(1), 16);
        const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
        const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
        const r = Math.round(r1 + (r2 - r1) * t);
        const g = Math.round(g1 + (g2 - g1) * t);
        const b = Math.round(b1 + (b2 - b1) * t);
        return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
    }
    
    renderCrosshair() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(this.mouse.x - 10, this.mouse.y);
        this.ctx.lineTo(this.mouse.x + 10, this.mouse.y);
        this.ctx.moveTo(this.mouse.x, this.mouse.y - 10);
        this.ctx.lineTo(this.mouse.x, this.mouse.y + 10);
        this.ctx.stroke();
    }
    
    updateUI() {
        // 更新生命值
        const healthPercent = (this.player.health / CONFIG.MAX_HEALTH) * 100;
        document.getElementById('health-bar').style.width = healthPercent + '%';
        document.getElementById('health-text').textContent = 
            `${Math.round(this.player.health)}/${CONFIG.MAX_HEALTH}`;
        
        // 更新能量值
        const energyPercent = (this.player.energy / CONFIG.MAX_ENERGY) * 100;
        document.getElementById('energy-bar').style.width = energyPercent + '%';
        document.getElementById('energy-text').textContent = 
            `${Math.round(this.player.energy)}/${CONFIG.MAX_ENERGY}`;
        
        // 更新时间
        const isDay = this.time < 0.5;
        const hours = Math.floor(this.time * 24);
        const minutes = Math.floor((this.time * 24 * 60) % 60);
        document.getElementById('day-night').textContent = isDay ? '🌞 白天' : '🌙 夜晚';
        document.getElementById('time-display').textContent = 
            `时间: ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
    
    showMessage(text) {
        const container = document.getElementById('message-container');
        const msg = document.createElement('div');
        msg.className = 'game-message';
        msg.textContent = text;
        container.appendChild(msg);
        setTimeout(() => msg.remove(), 3000);
    }
}

// ==================== 世界类 ====================
class World {
    constructor() {
        this.blocks = [];
        this.blockHealth = [];
        this.generate();
    }
    
    generate() {
        for (let x = 0; x < CONFIG.WORLD_WIDTH; x++) {
            this.blocks[x] = [];
            this.blockHealth[x] = [];
            
            const surfaceHeight = Math.floor(CONFIG.WORLD_HEIGHT * 0.3 + 
                Math.sin(x * 0.1) * 5 + Math.cos(x * 0.05) * 3);
            
            for (let y = 0; y < CONFIG.WORLD_HEIGHT; y++) {
                if (y < surfaceHeight) {
                    this.blocks[x][y] = BLOCKS.AIR;
                } else if (y === surfaceHeight) {
                    this.blocks[x][y] = BLOCKS.GRASS;
                } else if (y < surfaceHeight + 5) {
                    this.blocks[x][y] = BLOCKS.DIRT;
                } else {
                    this.blocks[x][y] = BLOCKS.STONE;
                    
                    // 生成矿物
                    if (Math.random() < 0.05) this.blocks[x][y] = BLOCKS.COAL;
                    if (Math.random() < 0.02 && y > surfaceHeight + 10) this.blocks[x][y] = BLOCKS.IRON;
                    if (Math.random() < 0.01 && y > surfaceHeight + 20) this.blocks[x][y] = BLOCKS.GOLD;
                }
                
                this.blockHealth[x][y] = this.blocks[x][y].health;
            }
        }
    }
    
    getBlock(x, y) {
        if (x < 0 || x >= CONFIG.WORLD_WIDTH || y < 0 || y >= CONFIG.WORLD_HEIGHT) {
            return BLOCKS.STONE;
        }
        return this.blocks[x][y];
    }
    
    setBlock(x, y, block) {
        if (x >= 0 && x < CONFIG.WORLD_WIDTH && y >= 0 && y < CONFIG.WORLD_HEIGHT) {
            this.blocks[x][y] = block;
            this.blockHealth[x][y] = block.health;
        }
    }
    
    damageBlock(x, y, damage) {
        if (x >= 0 && x < CONFIG.WORLD_WIDTH && y >= 0 && y < CONFIG.WORLD_HEIGHT) {
            this.blockHealth[x][y] -= damage;
            if (this.blockHealth[x][y] <= 0) {
                this.setBlock(x, y, BLOCKS.AIR);
            }
        }
    }
    
    render(ctx, camera) {
        const startX = Math.max(0, Math.floor(camera.x / CONFIG.TILE_SIZE));
        const endX = Math.min(CONFIG.WORLD_WIDTH, Math.ceil((camera.x + ctx.canvas.width) / CONFIG.TILE_SIZE));
        const startY = Math.max(0, Math.floor(camera.y / CONFIG.TILE_SIZE));
        const endY = Math.min(CONFIG.WORLD_HEIGHT, Math.ceil((camera.y + ctx.canvas.height) / CONFIG.TILE_SIZE));
        
        for (let x = startX; x < endX; x++) {
            for (let y = startY; y < endY; y++) {
                const block = this.blocks[x][y];
                if (block.color) {
                    ctx.fillStyle = block.color;
                    ctx.fillRect(
                        x * CONFIG.TILE_SIZE - camera.x,
                        y * CONFIG.TILE_SIZE - camera.y,
                        CONFIG.TILE_SIZE,
                        CONFIG.TILE_SIZE
                    );
                    
                    // 绘制边框
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
                    ctx.strokeRect(
                        x * CONFIG.TILE_SIZE - camera.x,
                        y * CONFIG.TILE_SIZE - camera.y,
                        CONFIG.TILE_SIZE,
                        CONFIG.TILE_SIZE
                    );
                    
                    // 显示损坏程度
                    if (this.blockHealth[x][y] < block.health) {
                        const damagePercent = 1 - (this.blockHealth[x][y] / block.health);
                        ctx.fillStyle = `rgba(255, 0, 0, ${damagePercent * 0.5})`;
                        ctx.fillRect(
                            x * CONFIG.TILE_SIZE - camera.x,
                            y * CONFIG.TILE_SIZE - camera.y,
                            CONFIG.TILE_SIZE,
                            CONFIG.TILE_SIZE
                        );
                    }
                }
            }
        }
    }
}

// ==================== 玩家类 ====================
class Player {
    constructor(x, y) {
        this.x = x * CONFIG.TILE_SIZE;
        this.y = y * CONFIG.TILE_SIZE;
        this.vx = 0;
        this.vy = 0;
        this.width = 20;
        this.height = 40;
        this.health = CONFIG.MAX_HEALTH;
        this.energy = CONFIG.MAX_ENERGY;
        this.onGround = false;
    }
    
    update(game) {
        // 移动
        if (game.keys['a'] || game.keys['arrowleft']) {
            this.vx = -CONFIG.MOVE_SPEED;
        } else if (game.keys['d'] || game.keys['arrowright']) {
            this.vx = CONFIG.MOVE_SPEED;
        } else {
            this.vx = 0;
        }
        
        // 跳跃
        if ((game.keys['w'] || game.keys['arrowup'] || game.keys[' ']) && this.onGround) {
            this.vy = CONFIG.JUMP_FORCE;
            this.onGround = false;
        }
        
        // 重力
        this.vy += CONFIG.GRAVITY;
        
        // 应用速度
        this.x += this.vx;
        this.y += this.vy;
        
        // 碰撞检测
        this.handleCollisions(game.world);
        
        // 恢复能量
        if (this.energy < CONFIG.MAX_ENERGY) {
            this.energy += 0.2;
        }
        
        // 边界限制
        this.x = Math.max(0, Math.min(this.x, CONFIG.WORLD_WIDTH * CONFIG.TILE_SIZE - this.width));
    }
    
    handleCollisions(world) {
        this.onGround = false;
        
        const left = Math.floor(this.x / CONFIG.TILE_SIZE);
        const right = Math.floor((this.x + this.width) / CONFIG.TILE_SIZE);
        const top = Math.floor(this.y / CONFIG.TILE_SIZE);
        const bottom = Math.floor((this.y + this.height) / CONFIG.TILE_SIZE);
        
        // 垂直碰撞
        for (let x = left; x <= right; x++) {
            if (this.vy > 0) {
                const block = world.getBlock(x, bottom);
                if (block.solid) {
                    this.y = bottom * CONFIG.TILE_SIZE - this.height;
                    this.vy = 0;
                    this.onGround = true;
                }
            } else if (this.vy < 0) {
                const block = world.getBlock(x, top);
                if (block.solid) {
                    this.y = (top + 1) * CONFIG.TILE_SIZE;
                    this.vy = 0;
                }
            }
        }
        
        // 水平碰撞
        for (let y = top; y <= bottom; y++) {
            if (this.vx > 0) {
                const block = world.getBlock(right, y);
                if (block.solid) {
                    this.x = right * CONFIG.TILE_SIZE - this.width;
                    this.vx = 0;
                }
            } else if (this.vx < 0) {
                const block = world.getBlock(left, y);
                if (block.solid) {
                    this.x = (left + 1) * CONFIG.TILE_SIZE;
                    this.vx = 0;
                }
            }
        }
    }
    
    getMiningPower() {
        const selectedItem = game.inventory.getSelectedItem();
        if (selectedItem && selectedItem.item.tool) {
            return selectedItem.item.power;
        }
        return 1;
    }
    
    getAttackDamage() {
        const selectedItem = game.inventory.getSelectedItem();
        if (selectedItem && selectedItem.item.weapon) {
            return selectedItem.item.damage;
        }
        return 5;
    }
    
    takeDamage(damage) {
        this.health -= damage;
        if (this.health < 0) this.health = 0;
    }
    
    render(ctx, camera) {
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(
            this.x - camera.x,
            this.y - camera.y,
            this.width,
            this.height
        );
        
        // 绘制头部
        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.arc(
            this.x - camera.x + this.width / 2,
            this.y - camera.y + 8,
            8,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }
}

// ==================== 敌人类 ====================
class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.width = 20;
        this.height = 30;
        this.health = 30;
        this.maxHealth = 30;
        this.onGround = false;
        this.direction = Math.random() > 0.5 ? 1 : -1;
    }
    
    update(game) {
        // AI: 追逐玩家
        const dx = game.player.x - this.x;
        if (Math.abs(dx) < 200) {
            this.direction = dx > 0 ? 1 : -1;
        }
        
        this.vx = this.direction * 2;
        this.vy += CONFIG.GRAVITY;
        
        this.x += this.vx;
        this.y += this.vy;
        
        this.handleCollisions(game.world);
        
        // 攻击玩家
        const dist = Math.sqrt(Math.pow(this.x - game.player.x, 2) + Math.pow(this.y - game.player.y, 2));
        if (dist < 30) {
            game.player.takeDamage(0.5);
        }
    }
    
    handleCollisions(world) {
        this.onGround = false;
        
        const left = Math.floor(this.x / CONFIG.TILE_SIZE);
        const right = Math.floor((this.x + this.width) / CONFIG.TILE_SIZE);
        const top = Math.floor(this.y / CONFIG.TILE_SIZE);
        const bottom = Math.floor((this.y + this.height) / CONFIG.TILE_SIZE);
        
        for (let x = left; x <= right; x++) {
            if (this.vy > 0) {
                const block = world.getBlock(x, bottom);
                if (block.solid) {
                    this.y = bottom * CONFIG.TILE_SIZE - this.height;
                    this.vy = 0;
                    this.onGround = true;
                }
            }
        }
        
        for (let y = top; y <= bottom; y++) {
            if (this.vx > 0) {
                const block = world.getBlock(right, y);
                if (block.solid) {
                    this.direction = -1;
                }
            } else if (this.vx < 0) {
                const block = world.getBlock(left, y);
                if (block.solid) {
                    this.direction = 1;
                }
            }
        }
    }
    
    takeDamage(damage) {
        this.health -= damage;
    }
    
    render(ctx, camera) {
        ctx.fillStyle = '#8B0000';
        ctx.fillRect(
            this.x - camera.x,
            this.y - camera.y,
            this.width,
            this.height
        );
        
        // 血条
        const barWidth = 30;
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(this.x - camera.x - 5, this.y - camera.y - 10, barWidth, 4);
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(this.x - camera.x - 5, this.y - camera.y - 10, barWidth * healthPercent, 4);
    }
}

// ==================== 粒子类 ====================
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4 - 2;
        this.color = color;
        this.life = 30;
        this.maxLife = 30;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.2;
        this.life--;
    }
    
    render(ctx, camera) {
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.life / this.maxLife;
        ctx.fillRect(this.x - camera.x, this.y - camera.y, 4, 4);
        ctx.globalAlpha = 1;
    }
}

// ==================== 物品栏类 ====================
class Inventory {
    constructor() {
        this.slots = Array(18).fill(null);
        this.selectedSlot = 0;
        this.render();
    }
    
    addItem(item, count) {
        // 查找已有的同类物品
        for (let i = 0; i < this.slots.length; i++) {
            if (this.slots[i] && this.slots[i].item.id === item.id && item.stackable) {
                this.slots[i].count += count;
                this.render();
                return true;
            }
        }
        
        // 查找空槽位
        for (let i = 0; i < this.slots.length; i++) {
            if (!this.slots[i]) {
                this.slots[i] = { item, count };
                this.render();
                return true;
            }
        }
        
        return false;
    }
    
    removeItem(item, count) {
        for (let i = 0; i < this.slots.length; i++) {
            if (this.slots[i] && this.slots[i].item.id === item.id) {
                this.slots[i].count -= count;
                if (this.slots[i].count <= 0) {
                    this.slots[i] = null;
                }
                this.render();
                return true;
            }
        }
        return false;
    }
    
    hasItem(item, count) {
        let total = 0;
        for (let slot of this.slots) {
            if (slot && slot.item.id === item.id) {
                total += slot.count;
            }
        }
        return total >= count;
    }
    
    getSelectedItem() {
        return this.slots[this.selectedSlot];
    }
    
    selectSlot(index) {
        this.selectedSlot = index;
        this.render();
    }
    
    render() {
        const grid = document.getElementById('inventory-grid');
        grid.innerHTML = '';
        
        for (let i = 0; i < 6; i++) {
            const slot = document.createElement('div');
            slot.className = 'inventory-slot';
            if (i === this.selectedSlot) slot.classList.add('selected');
            
            if (this.slots[i]) {
                const icon = document.createElement('div');
                icon.className = 'item-icon';
                icon.textContent = this.slots[i].item.icon;
                
                const name = document.createElement('div');
                name.className = 'item-name';
                name.textContent = this.slots[i].item.name;
                
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = `x${this.slots[i].count}`;
                
                slot.appendChild(icon);
                slot.appendChild(name);
                slot.appendChild(count);
            }
            
            slot.addEventListener('click', () => this.selectSlot(i));
            grid.appendChild(slot);
        }
        
        this.renderCrafting();
    }
    
    renderCrafting() {
        const container = document.getElementById('crafting-recipes');
        container.innerHTML = '';
        
        RECIPES.forEach(recipe => {
            const div = document.createElement('div');
            div.className = 'recipe-item';
            
            const canCraft = recipe.materials.every(mat => 
                this.hasItem(mat.item, mat.count)
            );
            
            if (canCraft) div.classList.add('can-craft');
            
            const name = document.createElement('div');
            name.className = 'recipe-name';
            name.textContent = `${recipe.result.item.icon} ${recipe.result.item.name} x${recipe.result.count}`;
            
            const materials = document.createElement('div');
            materials.className = 'recipe-materials';
            materials.textContent = '需要: ' + recipe.materials
                .map(m => `${m.item.name} x${m.count}`)
                .join(', ');
            
            div.appendChild(name);
            div.appendChild(materials);
            
            div.addEventListener('click', () => {
                if (canCraft) {
                    recipe.materials.forEach(mat => {
                        this.removeItem(mat.item, mat.count);
                    });
                    this.addItem(recipe.result.item, recipe.result.count);
                    game.showMessage(`制作了 ${recipe.result.item.name}!`);
                }
            });
            
            container.appendChild(div);
        });
    }
}

// ==================== 启动游戏 ====================
let game;
window.addEventListener('load', () => {
    game = new Game();
});
