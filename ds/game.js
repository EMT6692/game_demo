class TerraGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.blockSize = 32;
        this.worldWidth = 50;
        this.worldHeight = 30;
        this.world = [];
        this.player = {
            x: this.worldWidth / 2 * this.blockSize,
            y: 10 * this.blockSize,
            width: 24,
            height: 32,
            speed: 3,
            health: 100,
            maxHealth: 100,
            mana: 50,
            maxMana: 50,
            coins: 0,
            inventory: ['hand', 'wood_pickaxe', 'wood_sword', 'torch'],
            selectedSlot: 0,
            direction: 1 // 1 for right, -1 for left
        };
        
        this.entities = [];
        this.particles = [];
        this.timeOfDay = 'day';
        this.timeCounter = 0;
        this.isMining = false;
        this.isBuilding = false;
        this.isAttacking = false;
        
        this.keys = {};
        this.mouse = { x: 0, y: 0 };
        
        this.blockTypes = {
            'air': { color: 'transparent', solid: false },
            'dirt': { color: '#8B4513', solid: true, hardness: 1 },
            'stone': { color: '#696969', solid: true, hardness: 3 },
            'wood': { color: '#8B4513', solid: true, hardness: 2 },
            'leaf': { color: '#228B22', solid: false, hardness: 1 },
            'water': { color: '#1E90FF', solid: false, hardness: 0 },
            'lava': { color: '#FF4500', solid: false, hardness: 0 },
            'coal': { color: '#2F4F4F', solid: true, hardness: 2 },
            'iron': { color: '#A9A9A9', solid: true, hardness: 4 },
            'gold': { color: '#FFD700', solid: true, hardness: 5 }
        };
        
        this.tools = {
            'hand': { power: 1, type: 'mining' },
            'wood_pickaxe': { power: 2, type: 'mining' },
            'wood_sword': { power: 3, type: 'combat' },
            'torch': { power: 0, type: 'light' }
        };
        
        this.init();
    }
    
    init() {
        this.generateWorld();
        this.setupEventListeners();
        this.setupInventory();
        this.gameLoop();
    }
    
    generateWorld() {
        // 生成基础地形
        for (let x = 0; x < this.worldWidth; x++) {
            this.world[x] = [];
            for (let y = 0; y < this.worldHeight; y++) {
                if (y > 15) {
                    // 地下层
                    if (y < 18) {
                        this.world[x][y] = 'dirt';
                    } else if (y < 22) {
                        this.world[x][y] = Math.random() < 0.3 ? 'stone' : 'dirt';
                    } else {
                        const rand = Math.random();
                        if (rand < 0.05) this.world[x][y] = 'coal';
                        else if (rand < 0.08) this.world[x][y] = 'iron';
                        else if (rand < 0.09) this.world[x][y] = 'gold';
                        else this.world[x][y] = 'stone';
                    }
                } else if (y === 15) {
                    // 地表
                    this.world[x][y] = 'dirt';
                } else if (y === 14 && x % 3 === 0) {
                    // 草
                    this.world[x][y] = 'leaf';
                } else if (y < 14) {
                    // 天空
                    this.world[x][y] = 'air';
                }
            }
        }
        
        // 生成一些树木
        for (let i = 0; i < 5; i++) {
            const treeX = Math.floor(Math.random() * (this.worldWidth - 4)) + 2;
            this.generateTree(treeX, 14);
        }
        
        // 生成一些水体
        for (let i = 0; i < 3; i++) {
            const waterX = Math.floor(Math.random() * (this.worldWidth - 6)) + 3;
            this.generateWater(waterX, 15);
        }
    }
    
    generateTree(x, y) {
        // 树干
        for (let i = 0; i < 4; i++) {
            if (y - i >= 0) {
                this.world[x][y - i] = 'wood';
            }
        }
        
        // 树叶
        for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -5; dy <= -2; dy++) {
                if (x + dx >= 0 && x + dx < this.worldWidth && 
                    y + dy >= 0 && y + dy < this.worldHeight) {
                    if (Math.abs(dx) + Math.abs(dy + 3.5) <= 2.5) {
                        this.world[x + dx][y + dy] = 'leaf';
                    }
                }
            }
        }
    }
    
    generateWater(x, y) {
        const width = Math.floor(Math.random() * 3) + 2;
        for (let dx = 0; dx < width; dx++) {
            if (x + dx < this.worldWidth) {
                this.world[x + dx][y] = 'water';
                if (y + 1 < this.worldHeight) {
                    this.world[x + dx][y + 1] = 'water';
                }
            }
        }
    }
    
    setupEventListeners() {
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            if (e.key === ' ') {
                this.attack();
            }
            if (e.key === 'w') {
                this.mine();
            }
            if (e.key === 'e') {
                this.build();
            }
            
            // 数字键选择物品栏
            if (e.key >= '1' && e.key <= '4') {
                this.selectInventorySlot(parseInt(e.key) - 1);
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // 鼠标事件
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('click', (e) => {
            this.handleClick();
        });
        
        // 控制按钮事件
        document.getElementById('mineBtn').addEventListener('click', () => this.mine());
        document.getElementById('buildBtn').addEventListener('click', () => this.build());
        document.getElementById('attackBtn').addEventListener('click', () => this.attack());
    }
    
    setupInventory() {
        const slots = document.querySelectorAll('.inventory-slot');
        slots.forEach((slot, index) => {
            slot.addEventListener('click', () => {
                this.selectInventorySlot(index);
            });
        });
        this.selectInventorySlot(0);
    }
    
    selectInventorySlot(slot) {
        this.player.selectedSlot = slot;
        
        const slots = document.querySelectorAll('.inventory-slot');
        slots.forEach(s => s.classList.remove('selected'));
        slots[slot].classList.add('selected');
        
        const itemNames = ['空手', '木镐', '木剑', '火把'];
        document.getElementById('selectedBlock').textContent = 
            `当前选择: ${itemNames[slot]}`;
    }
    
    handleClick() {
        const blockX = Math.floor(this.mouse.x / this.blockSize);
        const blockY = Math.floor(this.mouse.y / this.blockSize);
        
        if (blockX >= 0 && blockX < this.worldWidth && 
            blockY >= 0 && blockY < this.worldHeight) {
            
            const currentItem = this.player.inventory[this.player.selectedSlot];
            
            if (this.keys.shift) {
                this.buildAt(blockX, blockY, currentItem === 'torch' ? 'torch' : 'dirt');
            } else {
                this.mineAt(blockX, blockY);
            }
        }
    }
    
    mine() {
        const playerBlockX = Math.floor(this.player.x / this.blockSize);
        const playerBlockY = Math.floor(this.player.y / this.blockSize);
        
        // 挖掘玩家周围的方块
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                const x = playerBlockX + dx;
                const y = playerBlockY + dy;
                if (x >= 0 && x < this.worldWidth && y >= 0 && y < this.worldHeight) {
                    this.mineAt(x, y);
                }
            }
        }
    }
    
    mineAt(x, y) {
        if (this.world[x][y] !== 'air') {
            const blockType = this.world[x][y];
            const tool = this.tools[this.player.inventory[this.player.selectedSlot]];
            
            if (tool && tool.type === 'mining') {
                const blockHardness = this.blockTypes[blockType].hardness || 1;
                
                if (tool.power >= blockHardness) {
                    // 成功挖掘
                    this.world[x][y] = 'air';
                    this.createParticles(x * this.blockSize, y * this.blockSize, blockType);
                    
                    // 掉落物品
                    this.dropItem(x, y, blockType);
                    
                    // 挖掘动画
                    this.isMining = true;
                    setTimeout(() => this.isMining = false, 300);
                }
            }
        }
    }
    
    build() {
        const playerBlockX = Math.floor(this.player.x / this.blockSize);
        const playerBlockY = Math.floor(this.player.y / this.blockSize);
        
        // 在玩家前方建造
        const buildX = playerBlockX + this.player.direction;
        const buildY = playerBlockY;
        
        if (buildX >= 0 && buildX < this.worldWidth && buildY >= 0 && buildY < this.worldHeight) {
            this.buildAt(buildX, buildY, 'dirt');
        }
    }
    
    buildAt(x, y, blockType) {
        if (this.world[x][y] === 'air') {
            this.world[x][y] = blockType;
            this.createParticles(x * this.blockSize, y * this.blockSize, blockType);
            this.isBuilding = true;
            setTimeout(() => this.isBuilding = false, 200);
        }
    }
    
    attack() {
        this.isAttacking = true;
        setTimeout(() => this.isAttacking = false, 200);
        
        const tool = this.tools[this.player.inventory[this.player.selectedSlot]];
        if (tool && tool.type === 'combat') {
            // 检测攻击范围内的敌人
            const attackRange = 50;
            this.entities = this.entities.filter(entity => {
                if (entity.type === 'enemy') {
                    const dx = entity.x - this.player.x;
                    const dy = entity.y - this.player.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < attackRange) {
                        // 敌人被击中
                        this.createParticles(entity.x, entity.y, 'entity-enemy');
                        return false; // 移除敌人
                    }
                }
                return true;
            });
        }
    }
    
    dropItem(x, y, blockType) {
        // 根据方块类型掉落相应物品
        const drops = {
            'dirt': { type: 'item', value: 1 },
            'stone': { type: 'item', value: 2 },
            'wood': { type: 'item', value: 3 },
            'coal': { type: 'item', value: 5 },
            'iron': { type: 'item', value: 10 },
            'gold': { type: 'item', value: 25 }
        };
        
        if (drops[blockType]) {
            this.entities.push({
                x: x * this.blockSize + this.blockSize / 2,
                y: y * this.blockSize + this.blockSize / 2,
                type: 'item',
                value: drops[blockType].value,
                blockType: blockType
            });
        }
    }
    
    createParticles(x, y, type) {
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x: x + Math.random() * this.blockSize,
                y: y + Math.random() * this.blockSize,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                life: 30,
                type: type
            });
        }
    }
    
    updatePlayer() {
        // 移动
        if (this.keys['a'] || this.keys['arrowleft']) {
            this.player.x -= this.player.speed;
            this.player.direction = -1;
        }
        if (this.keys['d'] || this.keys['arrowright']) {
            this.player.x += this.player.speed;
            this.player.direction = 1;
        }
        
        // 重力
        const playerBlockX = Math.floor(this.player.x / this.blockSize);
        const playerBlockY = Math.floor(this.player.y / this.blockSize);
        
        // 检测下方方块
        const belowBlockY = playerBlockY + 1;
        let onGround = false;
        
        if (belowBlockY < this.worldHeight) {
            for (let dx = 0; dx <= 1; dx++) {
                const checkX = playerBlockX + dx;
                if (checkX < this.worldWidth) {
                    const blockBelow = this.world[checkX][belowBlockY];
                    if (this.blockTypes[blockBelow]?.solid) {
                        onGround = true;
                        break;
                    }
                }
            }
        }
        
        if (!onGround) {
            this.player.y += 5; // 重力
        }
        
        // 跳跃
        if ((this.keys['w'] || this.keys['arrowup'] || this.keys[' ']) && onGround) {
            this.player.y -= 10;
        }
        
        // 边界检查
        this.player.x = Math.max(0, Math.min(this.player.x, this.canvas.width - this.player.width));
        this.player.y = Math.max(0, Math.min(this.player.y, this.canvas.height - this.player.height));
    }
    
    updateEntities() {
        // 更新粒子
        this.particles = this.particles.filter(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life--;
            return particle.life > 0;
        });
        
        // 更新物品
        this.entities = this.entities.filter(entity => {
            if (entity.type === 'item') {
                // 检测玩家是否拾取物品
                const dx = entity.x - this.player.x;
                const dy = entity.y - this.player.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < 20) {
                    this.player.coins += entity.value;
                    document.getElementById('coins').textContent = this.player.coins;
                    return false; // 移除物品
                }
            }
            return true;
        });
        
        // 随机生成敌人
        if (this.timeOfDay === 'night' && Math.random() < 0.01 && this.entities.length < 5) {
            this.entities.push({
                x: Math.random() * this.canvas.width,
                y: 0,
                type: 'enemy',
                speed: 1,
                health: 10
            });
        }
        
        // 更新敌人
        this.entities.forEach(entity => {
            if (entity.type === 'enemy') {
                // 简单AI：向玩家移动
                const dx = this.player.x - entity.x;
                const dy = this.player.y - entity.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance > 0) {
                    entity.x += (dx / distance) * entity.speed;
                    entity.y += (dy / distance) * entity.speed;
                }
                
                // 检测碰撞
                if (distance < 20) {
                    this.player.health -= 1;
                    document.getElementById('health').textContent = this.player.health;
                }
            }
        });
    }
    
    updateTime() {
        this.timeCounter++;
        
        // 每600帧切换日夜（约10秒）
        if (this.timeCounter >= 600) {
            this.timeCounter = 0;
            this.timeOfDay = this.timeOfDay === 'day' ? 'night' : 'day';
            document.getElementById('time').textContent = `时间: ${this.timeOfDay === 'day' ? '白天' : '夜晚'}`;
        }
    }
    
    render() {
        // 清空画布
        this.ctx.fillStyle = this.timeOfDay === 'day' ? '#87CEEB' : '#191970';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 渲染世界
        for (let x = 0; x < this.worldWidth; x++) {
            for (let y = 0; y < this.worldHeight; y++) {
                const blockType = this.world[x][y];
                if (blockType !== 'air') {
                    this.ctx.fillStyle = this.blockTypes[blockType].color;
                    this.ctx.fillRect(
                        x * this.blockSize, 
                        y * this.blockSize, 
                        this.blockSize, 
                        this.blockSize
                    );
                    
                    // 方块边框
                    this.ctx.strokeStyle = '#000';
                    this.ctx.lineWidth = 1;
                    this.ctx.strokeRect(
                        x * this.blockSize, 
                        y * this.blockSize, 
                        this.blockSize, 
                        this.blockSize
                    );
                }
            }
        }
        
        // 渲染实体
        this.entities.forEach(entity => {
            if (entity.type === 'enemy') {
                this.ctx.fillStyle = '#FF0000';
                this.ctx.fillRect(entity.x - 8, entity.y - 8, 16, 16);
            } else if (entity.type === 'item') {
                this.ctx.fillStyle = '#FFFF00';
                this.ctx.beginPath();
                this.ctx.arc(entity.x, entity.y, 6, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });
        
        // 渲染粒子
        this.particles.forEach(particle => {
            this.ctx.fillStyle = this.blockTypes[particle.type]?.color || '#FFFFFF';
            this.ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
        });
        
        // 渲染玩家
        this.ctx.fillStyle = '#FF6B6B';
        this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        
        // 渲染玩家方向指示器
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(
            this.player.x + (this.player.direction > 0 ? this.player.width : -4), 
            this.player.y + 10, 
            4, 
            12
        );
        
        // 渲染挖掘/建造/攻击动画
        if (this.isMining || this.isBuilding || this.isAttacking) {
            const animationType = this.isMining ? 'mining' : (this.isBuilding ? 'building' : 'attacking');
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.fillRect(
                this.player.x - 10, 
                this.player.y - 10, 
                this.player.width + 20, 
                this.player.height + 20
            );
        }
    }
    
    gameLoop() {
        this.updatePlayer();
        this.updateEntities();
        this.updateTime();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 启动游戏
document.addEventListener('DOMContentLoaded', () => {
    new TerraGame();
});