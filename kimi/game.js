// 迷你泰拉瑞亚游戏主文件
class TerrariaGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.world = null;
        this.player = null;
        this.camera = { x: 0, y: 0 };
        this.keys = {};
        this.mouse = { x: 0, y: 0, down: false };
        this.selectedBlock = 0;
        this.selectedItem = 0;
        this.gameTime = 0;
        this.isDay = true;
        this.enemies = [];
        this.particles = [];
        this.projectiles = [];
        this.chests = [];
        this.npcs = [];
        
        // 设置画布尺寸
        this.resizeCanvas();
        
        this.blockTypes = {
            0: { name: '空气', color: 'transparent', solid: false },
            1: { name: '泥土', color: '#8B4513', solid: true, tool: 'shovel' },
            2: { name: '石头', color: '#696969', solid: true, tool: 'pickaxe' },
            3: { name: '草块', color: '#228B22', solid: true },
            4: { name: '木头', color: '#8B4513', solid: true },
            5: { name: '铁矿石', color: '#C0C0C0', solid: true, tool: 'pickaxe' },
            6: { name: '金矿石', color: '#FFD700', solid: true, tool: 'pickaxe' },
            7: { name: '钻石矿石', color: '#B9F2FF', solid: true, tool: 'pickaxe' },
            8: { name: '沙子', color: '#F4A460', solid: true },
            9: { name: '水', color: '#4169E1', solid: false, liquid: true },
            10: { name: '熔岩', color: '#FF4500', solid: false, liquid: true, damage: 10 }
        };
        
        this.itemTypes = {
            0: { name: '空手', icon: '👊', type: 'tool' },
            1: { name: '木剑', icon: '🗡️', type: 'weapon', damage: 5 },
            2: { name: '石剑', icon: '⚔️', type: 'weapon', damage: 8 },
            3: { name: '铁镐', icon: '⛏️', type: 'tool', power: 2 },
            4: { name: '木斧', icon: '🪓', type: 'tool', power: 1 },
            5: { name: '火把', icon: '🔦', type: 'placeable', block: 11 },
            6: { name: '泥土块', icon: '🟫', type: 'block', block: 1 },
            7: { name: '石头块', icon: '⬜', type: 'block', block: 2 },
            8: { name: '木头块', icon: '🟫', type: 'block', block: 4 },
            9: { name: '治疗药水', icon: '🧪', type: 'consumable', heal: 50 },
            10: { name: '魔力药水', icon: '💙', type: 'consumable', mana: 20 }
        };
        
        this.recipes = [
            { result: { id: 1, count: 1 }, ingredients: [{ id: 6, count: 2 }] }, // 木剑
            { result: { id: 2, count: 1 }, ingredients: [{ id: 7, count: 3 }] }, // 石剑
            { result: { id: 3, count: 1 }, ingredients: [{ id: 5, count: 3 }, { id: 7, count: 2 }] }, // 铁镐
            { result: { id: 4, count: 1 }, ingredients: [{ id: 8, count: 2 }] }, // 木斧
            { result: { id: 5, count: 4 }, ingredients: [{ id: 8, count: 1 }] } // 火把
        ];
        
        this.worldWidth = 200;
        this.worldHeight = 100;
        this.tileSize = 16;
        this.viewDistance = 50;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.generateWorld();
        this.createPlayer();
        this.setupUI();
        this.hideLoadingScreen();
        this.gameLoop();
    }
    
    setupEventListeners() {
        // 监听窗口大小变化
        window.addEventListener('resize', () => {
            this.resizeCanvas();
        });
        
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            this.handleKeyPress(e.key.toLowerCase());
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // 鼠标事件
        this.canvas.addEventListener('mousemove', (e) => {
            this.updateMousePosition(e);
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            this.mouse.down = true;
            this.handleMouseClick(e);
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.mouse.down = false;
        });
        
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.handleRightClick(e);
        });
        
        // 滚轮事件
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.handleWheel(e.deltaY);
        });
    }
    
    generateWorld() {
        this.world = {
            tiles: Array(this.worldHeight).fill().map(() => Array(this.worldWidth).fill(0)),
            background: Array(this.worldHeight).fill().map(() => Array(this.worldWidth).fill(0))
        };
        
        // 生成地形
        const heightMap = this.generateHeightMap();
        
        for (let x = 0; x < this.worldWidth; x++) {
            const surfaceHeight = heightMap[x];
            
            for (let y = 0; y < this.worldHeight; y++) {
                if (y < surfaceHeight - 1) {
                    this.world.tiles[y][x] = 0; // 空气
                } else if (y === surfaceHeight - 1) {
                    this.world.tiles[y][x] = 3; // 草块
                } else if (y < surfaceHeight + 10) {
                    this.world.tiles[y][x] = 1; // 泥土
                } else if (y < surfaceHeight + 25) {
                    this.world.tiles[y][x] = 2; // 石头
                } else if (y < surfaceHeight + 35) {
                    this.world.tiles[y][x] = Math.random() < 0.1 ? 5 : 2; // 铁矿石或石头
                } else {
                    this.world.tiles[y][x] = Math.random() < 0.05 ? 6 : (Math.random() < 0.02 ? 7 : 2); // 金矿石、钻石或石头
                }
            }
        }
        
        // 生成洞穴
        this.generateCaves();
        
        // 生成矿石脉
        this.generateOreVeins();
        
        // 生成树木
        this.generateTrees(heightMap);
        
        // 生成水源
        this.generateWater(heightMap);
    }
    
    generateHeightMap() {
        const heightMap = [];
        let height = 30;
        
        for (let x = 0; x < this.worldWidth; x++) {
            height += (Math.random() - 0.5) * 2;
            height = Math.max(20, Math.min(40, height));
            heightMap.push(Math.floor(height));
        }
        
        return heightMap;
    }
    
    generateCaves() {
        const numCaves = 5;
        for (let i = 0; i < numCaves; i++) {
            const startX = Math.floor(Math.random() * this.worldWidth);
            const startY = Math.floor(Math.random() * (this.worldHeight - 20)) + 10;
            this.carveCave(startX, startY);
        }
    }
    
    carveCave(x, y) {
        const length = Math.floor(Math.random() * 30) + 20;
        let currentX = x;
        let currentY = y;
        
        for (let i = 0; i < length; i++) {
            const radius = Math.floor(Math.random() * 3) + 2;
            
            for (let dx = -radius; dx <= radius; dx++) {
                for (let dy = -radius; dy <= radius; dy++) {
                    const tileX = currentX + dx;
                    const tileY = currentY + dy;
                    
                    if (tileX >= 0 && tileX < this.worldWidth && tileY >= 0 && tileY < this.worldHeight) {
                        if (dx * dx + dy * dy <= radius * radius) {
                            this.world.tiles[tileY][tileX] = 0;
                        }
                    }
                }
            }
            
            currentX += Math.floor(Math.random() * 3) - 1;
            currentY += Math.floor(Math.random() * 3) - 1;
            
            currentX = Math.max(0, Math.min(this.worldWidth - 1, currentX));
            currentY = Math.max(0, Math.min(this.worldHeight - 1, currentY));
        }
    }
    
    generateOreVeins() {
        const numVeins = 10;
        for (let i = 0; i < numVeins; i++) {
            const x = Math.floor(Math.random() * this.worldWidth);
            const y = Math.floor(Math.random() * (this.worldHeight - 40)) + 40;
            const oreType = Math.random() < 0.6 ? 5 : (Math.random() < 0.8 ? 6 : 7);
            this.createOreVein(x, y, oreType);
        }
    }
    
    createOreVein(x, y, oreType) {
        const size = Math.floor(Math.random() * 10) + 5;
        
        for (let i = 0; i < size; i++) {
            const tileX = x + Math.floor(Math.random() * 5) - 2;
            const tileY = y + Math.floor(Math.random() * 5) - 2;
            
            if (tileX >= 0 && tileX < this.worldWidth && tileY >= 0 && tileY < this.worldHeight) {
                if (this.world.tiles[tileY][tileX] === 2) { // 只在石头中生成矿石
                    this.world.tiles[tileY][tileX] = oreType;
                }
            }
        }
    }
    
    generateTrees(heightMap) {
        const numTrees = Math.floor(this.worldWidth / 10);
        
        for (let i = 0; i < numTrees; i++) {
            const x = Math.floor(Math.random() * this.worldWidth);
            const surfaceHeight = heightMap[x];
            
            if (surfaceHeight > 0 && surfaceHeight < this.worldHeight - 10) {
                this.createTree(x, surfaceHeight - 1);
            }
        }
    }
    
    createTree(x, y) {
        const height = Math.floor(Math.random() * 5) + 4;
        
        // 树干
        for (let i = 0; i < height; i++) {
            if (y - i >= 0) {
                this.world.tiles[y - i][x] = 4; // 木头
            }
        }
        
        // 树叶
        const leafY = y - height;
        for (let dx = -2; dx <= 2; dx++) {
            for (let dy = 0; dy <= 2; dy++) {
                const leafX = x + dx;
                const leafYPos = leafY + dy;
                
                if (leafX >= 0 && leafX < this.worldWidth && leafYPos >= 0 && leafYPos < this.worldHeight) {
                    if (Math.random() < 0.7) {
                        this.world.tiles[leafYPos][leafX] = 3; // 草块作为树叶
                    }
                }
            }
        }
    }
    
    generateWater(heightMap) {
        const numWaterSources = 3;
        for (let i = 0; i < numWaterSources; i++) {
            const x = Math.floor(Math.random() * this.worldWidth);
            const y = heightMap[x] + Math.floor(Math.random() * 5);
            
            if (y > 0 && y < this.worldHeight - 5) {
                this.createWaterPool(x, y);
            }
        }
    }
    
    createWaterPool(x, y) {
        const width = Math.floor(Math.random() * 10) + 5;
        const depth = Math.floor(Math.random() * 3) + 2;
        
        for (let dx = 0; dx < width; dx++) {
            for (let dy = 0; dy < depth; dy++) {
                const tileX = x + dx - Math.floor(width / 2);
                const tileY = y + dy;
                
                if (tileX >= 0 && tileX < this.worldWidth && tileY >= 0 && tileY < this.worldHeight) {
                    if (this.world.tiles[tileY][tileX] === 0) {
                        this.world.tiles[tileY][tileX] = 9; // 水
                    }
                }
            }
        }
    }
    
    createPlayer() {
        this.player = {
            x: this.worldWidth / 2 * this.tileSize,
            y: 20 * this.tileSize,
            width: 24,
            height: 32,
            vx: 0,
            vy: 0,
            onGround: false,
            health: 100,
            maxHealth: 100,
            mana: 20,
            maxMana: 20,
            inventory: Array(50).fill(null),
            hotbar: Array(10).fill(null),
            selectedHotbarSlot: 0,
            armor: { head: null, chest: null, legs: null },
            accessories: Array(5).fill(null)
        };
        
        // 给予初始物品
        this.player.inventory[0] = { id: 3, count: 1 }; // 铁镐
        this.player.inventory[1] = { id: 4, count: 1 }; // 木斧
        this.player.inventory[2] = { id: 6, count: 99 }; // 泥土块
        this.player.inventory[3] = { id: 7, count: 99 }; // 石头块
        this.player.inventory[4] = { id: 8, count: 99 }; // 木头块
        this.player.hotbar[0] = { id: 3, count: 1 };
        this.player.hotbar[1] = { id: 4, count: 1 };
        this.player.hotbar[2] = { id: 6, count: 99 };
    }
    
    setupUI() {
        this.updateInventoryDisplay();
        this.updateHotbarDisplay();
        this.updatePlayerStats();
        this.setupCrafting();
        
        // 绑定UI按钮事件
        document.getElementById('toggleInventory').addEventListener('click', () => {
            this.toggleInventory();
        });
        
        document.getElementById('toggleCrafting').addEventListener('click', () => {
            this.toggleCrafting();
        });
        
        document.getElementById('saveGame').addEventListener('click', () => {
            this.saveGame();
        });
        
        document.getElementById('loadGame').addEventListener('click', () => {
            this.loadGame();
        });
    }
    
    updateInventoryDisplay() {
        const inventoryGrid = document.getElementById('inventoryGrid');
        inventoryGrid.innerHTML = '';
        
        for (let i = 0; i < this.player.inventory.length; i++) {
            const slot = document.createElement('div');
            slot.className = 'inventory-slot';
            slot.dataset.slot = i;
            
            const item = this.player.inventory[i];
            if (item) {
                const itemType = this.itemTypes[item.id];
                const icon = document.createElement('div');
                icon.className = `item-icon item-${this.getItemClass(item.id)}`;
                icon.textContent = itemType.icon;
                slot.appendChild(icon);
                
                if (item.count > 1) {
                    const count = document.createElement('span');
                    count.className = 'item-count';
                    count.textContent = item.count;
                    slot.appendChild(count);
                }
            }
            
            slot.addEventListener('click', () => {
                this.selectInventorySlot(i);
            });
            
            inventoryGrid.appendChild(slot);
        }
    }
    
    updateHotbarDisplay() {
        const hotbarSlots = document.getElementById('hotbarSlots');
        hotbarSlots.innerHTML = '';
        
        for (let i = 0; i < this.player.hotbar.length; i++) {
            const slot = document.createElement('div');
            slot.className = 'hotbar-slot';
            if (i === this.player.selectedHotbarSlot) {
                slot.classList.add('active');
            }
            slot.dataset.slot = i;
            
            const item = this.player.hotbar[i];
            if (item) {
                const itemType = this.itemTypes[item.id];
                const icon = document.createElement('div');
                icon.className = `item-icon item-${this.getItemClass(item.id)}`;
                icon.textContent = itemType.icon;
                slot.appendChild(icon);
                
                if (item.count > 1) {
                    const count = document.createElement('span');
                    count.className = 'item-count';
                    count.textContent = item.count;
                    slot.appendChild(count);
                }
            }
            
            slot.addEventListener('click', () => {
                this.selectHotbarSlot(i);
            });
            
            hotbarSlots.appendChild(slot);
        }
    }
    
    updatePlayerStats() {
        const healthFill = document.getElementById('healthFill');
        const healthText = document.getElementById('healthText');
        const manaFill = document.getElementById('manaFill');
        const manaText = document.getElementById('manaText');
        
        const healthPercent = (this.player.health / this.player.maxHealth) * 100;
        const manaPercent = (this.player.mana / this.player.maxMana) * 100;
        
        healthFill.style.width = healthPercent + '%';
        manaFill.style.width = manaPercent + '%';
        
        healthText.textContent = `${this.player.health}/${this.player.maxHealth}`;
        manaText.textContent = `${this.player.mana}/${this.player.maxMana}`;
    }
    
    setupCrafting() {
        const craftingGrid = document.querySelector('.crafting-grid');
        craftingGrid.innerHTML = '';
        
        this.recipes.forEach((recipe, index) => {
            const recipeElement = document.createElement('div');
            recipeElement.className = 'crafting-recipe';
            recipeElement.dataset.recipe = index;
            
            const resultItem = this.itemTypes[recipe.result.id];
            recipeElement.innerHTML = `
                <div class="recipe-ingredients">
                    ${recipe.ingredients.map(ing => {
                        const item = this.itemTypes[ing.id];
                        return `<span>${item.icon} x${ing.count}</span>`;
                    }).join(' + ')}
                </div>
                <div class="recipe-result">${resultItem.icon}</div>
            `;
            
            recipeElement.addEventListener('click', () => {
                this.craftItem(index);
            });
            
            craftingGrid.appendChild(recipeElement);
        });
    }
    
    getItemClass(itemId) {
        const item = this.itemTypes[itemId];
        if (item.name.includes('泥土')) return 'dirt';
        if (item.name.includes('石头')) return 'stone';
        if (item.name.includes('木头')) return 'wood';
        if (item.name.includes('铁')) return 'iron';
        if (item.name.includes('金')) return 'gold';
        if (item.name.includes('钻石')) return 'diamond';
        if (item.name.includes('剑')) return 'sword';
        if (item.name.includes('镐')) return 'pickaxe';
        if (item.name.includes('斧')) return 'axe';
        if (item.name.includes('火把')) return 'torch';
        return 'default';
    }
    
    handleKeyPress(key) {
        switch (key) {
            case 'e':
                this.toggleInventory();
                break;
            case 'c':
                this.toggleCrafting();
                break;
            case '1':
            case '2':
            case '3':
            case '4':
            case '5':
            case '6':
            case '7':
            case '8':
            case '9':
                this.selectHotbarSlot(parseInt(key) - 1);
                break;
        }
    }
    
    handleMouseClick(e) {
        const worldX = Math.floor((this.mouse.x + this.camera.x) / this.tileSize);
        const worldY = Math.floor((this.mouse.y + this.camera.y) / this.tileSize);
        
        if (e.button === 0) { // 左键
            this.breakBlock(worldX, worldY);
        }
    }
    
    handleRightClick(e) {
        const worldX = Math.floor((this.mouse.x + this.camera.x) / this.tileSize);
        const worldY = Math.floor((this.mouse.y + this.camera.y) / this.tileSize);
        
        this.placeBlock(worldX, worldY);
    }
    
    handleWheel(deltaY) {
        if (deltaY > 0) {
            this.selectHotbarSlot((this.player.selectedHotbarSlot + 1) % 10);
        } else {
            this.selectHotbarSlot((this.player.selectedHotbarSlot - 1 + 10) % 10);
        }
    }
    
    resizeCanvas() {
        // 设置画布尺寸为窗口大小
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        // 重新渲染
        if (this.world) {
            this.render();
        }
    }
    
    updateMousePosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        this.mouse.x = (e.clientX - rect.left) * scaleX;
        this.mouse.y = (e.clientY - rect.top) * scaleY;
    }
    
    breakBlock(x, y) {
        if (x < 0 || x >= this.worldWidth || y < 0 || y >= this.worldHeight) return;
        
        const blockId = this.world.tiles[y][x];
        if (blockId === 0) return; // 不能破坏空气
        
        const blockType = this.blockTypes[blockId];
        const currentItem = this.player.hotbar[this.player.selectedHotbarSlot];
        
        // 检查工具是否合适
        if (blockType.tool && currentItem) {
            const itemType = this.itemTypes[currentItem.id];
            if (itemType.type !== 'tool' || !itemType.power) {
                return; // 需要工具但没有合适的工具
            }
        }
        
        // 破坏方块
        this.world.tiles[y][x] = 0;
        
        // 掉落物品
        this.dropBlockItems(x, y, blockId);
        
        // 创建粒子效果
        this.createBreakParticles(x * this.tileSize, y * this.tileSize, blockType.color);
    }
    
    placeBlock(x, y) {
        if (x < 0 || x >= this.worldWidth || y < 0 || y >= this.worldHeight) return;
        
        const currentItem = this.player.hotbar[this.player.selectedHotbarSlot];
        if (!currentItem) return;
        
        const itemType = this.itemTypes[currentItem.id];
        if (itemType.type !== 'block' || !itemType.block) return;
        
        if (this.world.tiles[y][x] !== 0) return; // 不能放置在已有方块上
        
        // 检查玩家位置
        const playerTileX = Math.floor(this.player.x / this.tileSize);
        const playerTileY = Math.floor(this.player.y / this.tileSize);
        
        if (Math.abs(x - playerTileX) < 2 && Math.abs(y - playerTileY) < 3) return;
        
        // 放置方块
        this.world.tiles[y][x] = itemType.block;
        
        // 消耗物品
        currentItem.count--;
        if (currentItem.count <= 0) {
            this.player.hotbar[this.player.selectedHotbarSlot] = null;
        }
        
        this.updateHotbarDisplay();
    }
    
    dropBlockItems(x, y, blockId) {
        // 根据方块类型掉落相应物品
        let dropItem = null;
        
        switch (blockId) {
            case 1: dropItem = { id: 6, count: 1 }; break; // 泥土 -> 泥土块
            case 2: dropItem = { id: 7, count: 1 }; break; // 石头 -> 石头块
            case 3: dropItem = { id: 6, count: 1 }; break; // 草块 -> 泥土块
            case 4: dropItem = { id: 8, count: 1 }; break; // 木头 -> 木头块
            case 5: dropItem = { id: 5, count: Math.floor(Math.random() * 3) + 1 }; break; // 铁矿石
            case 6: dropItem = { id: 6, count: Math.floor(Math.random() * 2) + 1 }; break; // 金矿石
            case 7: dropItem = { id: 7, count: 1 }; break; // 钻石矿石
        }
        
        if (dropItem) {
            this.addItemToInventory(dropItem);
        }
    }
    
    addItemToInventory(item) {
        // 首先尝试堆叠到现有物品
        for (let i = 0; i < this.player.inventory.length; i++) {
            const invItem = this.player.inventory[i];
            if (invItem && invItem.id === item.id && this.canStack(item.id)) {
                invItem.count += item.count;
                this.updateInventoryDisplay();
                return;
            }
        }
        
        // 然后尝试放入空槽位
        for (let i = 0; i < this.player.inventory.length; i++) {
            if (!this.player.inventory[i]) {
                this.player.inventory[i] = { ...item };
                this.updateInventoryDisplay();
                return;
            }
        }
    }
    
    canStack(itemId) {
        return itemId !== 0; // 空手不能堆叠
    }
    
    createBreakParticles(x, y, color) {
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x: x + Math.random() * this.tileSize,
                y: y + Math.random() * this.tileSize,
                vx: (Math.random() - 0.5) * 4,
                vy: Math.random() * -3 - 1,
                color: color,
                life: 30,
                maxLife: 30
            });
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.2; // 重力
            particle.life--;
            
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    updatePlayer() {
        // 处理输入
        if (this.keys['a'] || this.keys['arrowleft']) {
            this.player.vx = Math.max(this.player.vx - 0.5, -5);
        }
        if (this.keys['d'] || this.keys['arrowright']) {
            this.player.vx = Math.min(this.player.vx + 0.5, 5);
        }
        if ((this.keys['w'] || this.keys['arrowup'] || this.keys[' ']) && this.player.onGround) {
            this.player.vy = -12;
            this.player.onGround = false;
        }
        
        // 摩擦力
        this.player.vx *= 0.8;
        
        // 重力
        this.player.vy += 0.5;
        this.player.vy = Math.min(this.player.vy, 10);
        
        // 更新位置
        const newX = this.player.x + this.player.vx;
        const newY = this.player.y + this.player.vy;
        
        // 碰撞检测
        this.checkCollisions(newX, newY);
        
        // 边界检查
        this.player.x = Math.max(0, Math.min(this.player.x, this.worldWidth * this.tileSize - this.player.width));
        this.player.y = Math.max(0, Math.min(this.player.y, this.worldHeight * this.tileSize - this.player.height));
        
        // 更新相机
        this.camera.x = this.player.x - this.canvas.width / 2;
        this.camera.y = this.player.y - this.canvas.height / 2;
        
        // 相机边界检查
        this.camera.x = Math.max(0, Math.min(this.camera.x, this.worldWidth * this.tileSize - this.canvas.width));
        this.camera.y = Math.max(0, Math.min(this.camera.y, this.worldHeight * this.tileSize - this.canvas.height));
    }
    
    checkCollisions(newX, newY) {
        const tileSize = this.tileSize;
        
        // 检查水平碰撞
        const leftTile = Math.floor(newX / tileSize);
        const rightTile = Math.floor((newX + this.player.width) / tileSize);
        const topTile = Math.floor(this.player.y / tileSize);
        const bottomTile = Math.floor((this.player.y + this.player.height) / tileSize);
        
        let canMoveX = true;
        for (let x = leftTile; x <= rightTile; x++) {
            for (let y = topTile; y <= bottomTile; y++) {
                if (x >= 0 && x < this.worldWidth && y >= 0 && y < this.worldHeight) {
                    const block = this.blockTypes[this.world.tiles[y][x]];
                    if (block && block.solid) {
                        canMoveX = false;
                        break;
                    }
                }
            }
        }
        
        if (canMoveX) {
            this.player.x = newX;
        } else {
            this.player.vx = 0;
        }
        
        // 检查垂直碰撞
        const leftTileY = Math.floor(this.player.x / tileSize);
        const rightTileY = Math.floor((this.player.x + this.player.width) / tileSize);
        const topTileY = Math.floor(newY / tileSize);
        const bottomTileY = Math.floor((newY + this.player.height) / tileSize);
        
        let canMoveY = true;
        this.player.onGround = false;
        
        for (let x = leftTileY; x <= rightTileY; x++) {
            for (let y = topTileY; y <= bottomTileY; y++) {
                if (x >= 0 && x < this.worldWidth && y >= 0 && y < this.worldHeight) {
                    const block = this.blockTypes[this.world.tiles[y][x]];
                    if (block && block.solid) {
                        canMoveY = false;
                        if (this.player.vy > 0) {
                            this.player.onGround = true;
                        }
                        break;
                    }
                }
            }
        }
        
        if (canMoveY) {
            this.player.y = newY;
        } else {
            this.player.vy = 0;
        }
    }
    
    updateGameTime() {
        this.gameTime += 0.01;
        
        // 日夜循环
        const dayLength = 600; // 10分钟
        this.isDay = (this.gameTime % dayLength) < (dayLength / 2);
        
        // 更新UI
        const timeDisplay = document.getElementById('timeDisplay');
        timeDisplay.textContent = this.isDay ? '白天' : '夜晚';
        
        // 更新位置显示
        const positionDisplay = document.getElementById('position');
        positionDisplay.textContent = `位置: (${Math.floor(this.player.x / this.tileSize)}, ${Math.floor(this.player.y / this.tileSize)})`;
        
        // 更新选中方块显示
        const selectedBlockDisplay = document.getElementById('selectedBlock');
        const worldX = Math.floor((this.mouse.x + this.camera.x) / this.tileSize);
        const worldY = Math.floor((this.mouse.y + this.camera.y) / this.tileSize);
        
        if (worldX >= 0 && worldX < this.worldWidth && worldY >= 0 && worldY < this.worldHeight) {
            const blockId = this.world.tiles[worldY][worldX];
            const blockType = this.blockTypes[blockId];
            selectedBlockDisplay.textContent = `选中: ${blockType.name}`;
        }
    }
    
    render() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 渲染背景
        this.renderBackground();
        
        // 渲染世界
        this.renderWorld();
        
        // 渲染玩家
        this.renderPlayer();
        
        // 渲染粒子
        this.renderParticles();
        
        // 渲染UI
        this.updatePlayerStats();
    }
    
    renderBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        
        if (this.isDay) {
            gradient.addColorStop(0, '#87CEEB'); // 天蓝色
            gradient.addColorStop(0.5, '#98D8E8');
            gradient.addColorStop(0.5, '#8B7355');
            gradient.addColorStop(1, '#654321');
        } else {
            gradient.addColorStop(0, '#191970'); // 深蓝色
            gradient.addColorStop(0.5, '#483D8B');
            gradient.addColorStop(0.5, '#2F4F4F');
            gradient.addColorStop(1, '#1C1C1C');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 渲染太阳或月亮
        const celestialX = (this.gameTime % 600) / 600 * this.canvas.width;
        const celestialY = Math.sin((this.gameTime % 600) / 600 * Math.PI) * 100 + 50;
        
        this.ctx.fillStyle = this.isDay ? '#FFD700' : '#F0F0F0';
        this.ctx.beginPath();
        this.ctx.arc(celestialX, celestialY, 20, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    renderWorld() {
        const startX = Math.max(0, Math.floor(this.camera.x / this.tileSize));
        const endX = Math.min(startX + Math.ceil(this.canvas.width / this.tileSize) + 2, this.worldWidth);
        const startY = Math.max(0, Math.floor(this.camera.y / this.tileSize));
        const endY = Math.min(startY + Math.ceil(this.canvas.height / this.tileSize) + 2, this.worldHeight);
        
        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const blockId = this.world.tiles[y][x];
                if (blockId !== 0) {
                    const blockType = this.blockTypes[blockId];
                    const screenX = x * this.tileSize - this.camera.x;
                    const screenY = y * this.tileSize - this.camera.y;
                    
                    this.ctx.fillStyle = blockType.color;
                    this.ctx.fillRect(screenX, screenY, this.tileSize, this.tileSize);
                    
                    // 绘制边框
                    this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
                    this.ctx.strokeRect(screenX, screenY, this.tileSize, this.tileSize);
                }
            }
        }
        
        // 绘制鼠标悬停高亮
        const mouseWorldX = Math.floor((this.mouse.x + this.camera.x) / this.tileSize);
        const mouseWorldY = Math.floor((this.mouse.y + this.camera.y) / this.tileSize);
        
        if (mouseWorldX >= 0 && mouseWorldX < this.worldWidth && mouseWorldY >= 0 && mouseWorldY < this.worldHeight) {
            const highlightX = mouseWorldX * this.tileSize - this.camera.x;
            const highlightY = mouseWorldY * this.tileSize - this.camera.y;
            
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(highlightX, highlightY, this.tileSize, this.tileSize);
            this.ctx.lineWidth = 1;
        }
    }
    
    renderPlayer() {
        const screenX = this.player.x - this.camera.x;
        const screenY = this.player.y - this.camera.y;
        
        // 身体
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(screenX, screenY + 8, this.player.width, this.player.height - 8);
        
        // 头部
        this.ctx.fillStyle = '#FDBCB4';
        this.ctx.fillRect(screenX + 4, screenY, 16, 12);
        
        // 眼睛
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(screenX + 8, screenY + 4, 2, 2);
        this.ctx.fillRect(screenX + 14, screenY + 4, 2, 2);
        
        // 手臂
        this.ctx.fillStyle = '#FDBCB4';
        this.ctx.fillRect(screenX - 4, screenY + 10, 8, 12);
        this.ctx.fillRect(screenX + 20, screenY + 10, 8, 12);
        
        // 腿部
        this.ctx.fillStyle = '#4169E1';
        this.ctx.fillRect(screenX + 4, screenY + 24, 6, 12);
        this.ctx.fillRect(screenX + 14, screenY + 24, 6, 12);
    }
    
    renderParticles() {
        this.particles.forEach(particle => {
            const screenX = particle.x - this.camera.x;
            const screenY = particle.y - this.camera.y;
            
            const alpha = particle.life / particle.maxLife;
            this.ctx.fillStyle = particle.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
            this.ctx.fillRect(screenX, screenY, 4, 4);
        });
    }
    
    selectInventorySlot(slot) {
        // 实现物品栏槽位选择逻辑
        console.log('选择物品栏槽位:', slot);
    }
    
    selectHotbarSlot(slot) {
        this.player.selectedHotbarSlot = slot;
        this.updateHotbarDisplay();
    }
    
    toggleInventory() {
        const inventory = document.getElementById('inventory');
        inventory.style.display = inventory.style.display === 'none' ? 'block' : 'none';
    }
    
    toggleCrafting() {
        const crafting = document.getElementById('crafting');
        crafting.style.display = crafting.style.display === 'none' ? 'block' : 'none';
    }
    
    craftItem(recipeIndex) {
        const recipe = this.recipes[recipeIndex];
        
        // 检查是否有足够的材料
        const canCraft = recipe.ingredients.every(ingredient => {
            const totalCount = this.player.inventory.reduce((sum, item) => {
                return item && item.id === ingredient.id ? sum + item.count : sum;
            }, 0);
            return totalCount >= ingredient.count;
        });
        
        if (!canCraft) {
            alert('材料不足！');
            return;
        }
        
        // 消耗材料
        recipe.ingredients.forEach(ingredient => {
            let remaining = ingredient.count;
            for (let i = 0; i < this.player.inventory.length && remaining > 0; i++) {
                const item = this.player.inventory[i];
                if (item && item.id === ingredient.id) {
                    const consume = Math.min(item.count, remaining);
                    item.count -= consume;
                    remaining -= consume;
                    
                    if (item.count <= 0) {
                        this.player.inventory[i] = null;
                    }
                }
            }
        });
        
        // 添加合成结果
        this.addItemToInventory({ id: recipe.result.id, count: recipe.result.count });
        
        this.updateInventoryDisplay();
        alert('合成成功！');
    }
    
    saveGame() {
        const gameData = {
            world: this.world,
            player: this.player,
            gameTime: this.gameTime,
            version: '1.0'
        };
        
        localStorage.setItem('terrariaSave', JSON.stringify(gameData));
        alert('游戏已保存！');
    }
    
    loadGame() {
        const savedData = localStorage.getItem('terrariaSave');
        if (!savedData) {
            alert('没有找到存档！');
            return;
        }
        
        try {
            const gameData = JSON.parse(savedData);
            this.world = gameData.world;
            this.player = gameData.player;
            this.gameTime = gameData.gameTime || 0;
            
            this.updateInventoryDisplay();
            this.updateHotbarDisplay();
            alert('游戏已加载！');
        } catch (error) {
            alert('存档损坏！');
        }
    }
    
    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.style.display = 'none';
    }
    
    gameLoop() {
        this.updatePlayer();
        this.updateParticles();
        this.updateGameTime();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 启动游戏
window.addEventListener('load', () => {
    new TerrariaGame();
});