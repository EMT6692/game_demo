// 游戏核心类
class AetherGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();
        
        // 游戏状态
        this.gameState = {
            paused: false,
            time: 0,
            dayTime: 0, // 0-24000 (0=6am, 12000=6pm, 24000=next 6am)
            isDay: true
        };
        
        // 世界配置
        this.world = {
            width: 800,
            height: 400,
            blockSize: 20,
            blocks: [],
            spawnPoint: { x: 400, y: 100 }
        };
        
        // 玩家状态
        this.player = {
            x: this.world.spawnPoint.x,
            y: this.world.spawnPoint.y,
            width: 15,
            height: 30,
            vx: 0,
            vy: 0,
            speed: 5,
            jumpPower: 12,
            onGround: false,
            health: 100,
            maxHealth: 100,
            mana: 20,
            maxMana: 20,
            facing: 1, // 1=右, -1=左
            mining: false,
            miningTarget: null,
            miningProgress: 0
        };
        
        // 相机
        this.camera = {
            x: 0,
            y: 0,
            width: this.canvas.width,
            height: this.canvas.height
        };
        
        // 输入状态
        this.keys = {};
        this.mouse = { x: 0, y: 0, left: false, right: false };
        
        // 物品栏
        this.inventory = new Inventory();
        this.hotbar = new Hotbar();
        
        // 方块类型定义
        this.blockTypes = {
            0: { name: '空气', color: 'transparent', solid: false },
            1: { name: '泥土', color: '#8B4513', solid: true, hardness: 1 },
            2: { name: '石头', color: '#808080', solid: true, hardness: 2 },
            3: { name: '草方块', color: '#228B22', solid: true, hardness: 1 },
            4: { name: '木板', color: '#8B4513', solid: true, hardness: 1 },
            5: { name: '沙子', color: '#F4A460', solid: true, hardness: 0.5, gravity: true },
            6: { name: '铁矿', color: '#B87333', solid: true, hardness: 3 },
            7: { name: '金矿', color: '#FFD700', solid: true, hardness: 3 },
            8: { name: '钻石矿', color: '#00CED1', solid: true, hardness: 4 },
            9: { name: '煤炭', color: '#2F4F4F', solid: true, hardness: 2 },
            10: { name: '工作台', color: '#654321', solid: true, hardness: 2 }
        };
        
        // 初始化
        this.init();
    }
    
    setupCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.camera.width = this.canvas.width;
            this.camera.height = this.canvas.height;
        });
    }
    
    init() {
        this.generateWorld();
        this.setupEventListeners();
        this.setupUI();
        this.gameLoop();
    }
    
    // 世界生成
    generateWorld() {
        const { width, height } = this.world;
        this.world.blocks = [];
        
        // 初始化方块数组
        for (let x = 0; x < width; x++) {
            this.world.blocks[x] = [];
            for (let y = 0; y < height; y++) {
                this.world.blocks[x][y] = 0; // 空气
            }
        }
        
        // 生成地形
        const surfaceHeight = height * 0.4;
        const heightVariation = 20;
        
        for (let x = 0; x < width; x++) {
            // 使用简单的正弦波生成地形高度
            const noise = Math.sin(x * 0.02) * heightVariation + 
                         Math.sin(x * 0.05) * (heightVariation * 0.5) +
                         Math.sin(x * 0.1) * (heightVariation * 0.25);
            const terrainHeight = Math.floor(surfaceHeight + noise);
            
            // 生成地表层
            for (let y = 0; y < height; y++) {
                if (y > terrainHeight) {
                    if (y === Math.floor(terrainHeight) + 1) {
                        this.world.blocks[x][y] = 3; // 草方块
                    } else if (y < terrainHeight + 5) {
                        this.world.blocks[x][y] = 1; // 泥土
                    } else {
                        this.world.blocks[x][y] = 2; // 石头
                    }
                }
            }
            
            // 生成洞穴
            if (Math.random() < 0.02) {
                this.generateCave(x, terrainHeight + 10);
            }
        }
        
        // 生成矿物
        this.generateOres();
        
        // 设置玩家出生点
        this.player.x = this.world.spawnPoint.x * this.world.blockSize;
        this.player.y = (surfaceHeight - 5) * this.world.blockSize;
    }
    
    generateCave(startX, startY) {
        const caveLength = 20 + Math.floor(Math.random() * 30);
        let x = startX;
        let y = startY;
        
        for (let i = 0; i < caveLength; i++) {
            // 清除洞穴周围的方块
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    const cx = x + dx;
                    const cy = y + dy;
                    if (cx >= 0 && cx < this.world.width && 
                        cy >= 0 && cy < this.world.height) {
                        this.world.blocks[cx][cy] = 0;
                    }
                }
            }
            
            // 随机移动洞穴方向
            x += Math.floor(Math.random() * 3) - 1;
            y += Math.floor(Math.random() * 3) - 1;
            
            // 限制边界
            x = Math.max(1, Math.min(this.world.width - 2, x));
            y = Math.max(1, Math.min(this.world.height - 2, y));
        }
    }
    
    generateOres() {
        // 生成铁矿
        for (let i = 0; i < 50; i++) {
            const x = Math.floor(Math.random() * this.world.width);
            const y = Math.floor(this.world.height * 0.5 + Math.random() * this.world.height * 0.4);
            this.generateOreVein(x, y, 6, 3 + Math.floor(Math.random() * 4));
        }
        
        // 生成金矿
        for (let i = 0; i < 30; i++) {
            const x = Math.floor(Math.random() * this.world.width);
            const y = Math.floor(this.world.height * 0.6 + Math.random() * this.world.height * 0.3);
            this.generateOreVein(x, y, 7, 2 + Math.floor(Math.random() * 3));
        }
        
        // 生成钻石矿
        for (let i = 0; i < 10; i++) {
            const x = Math.floor(Math.random() * this.world.width);
            const y = Math.floor(this.world.height * 0.7 + Math.random() * this.world.height * 0.25);
            this.generateOreVein(x, y, 8, 1 + Math.floor(Math.random() * 2));
        }
        
        // 生成煤炭
        for (let i = 0; i < 40; i++) {
            const x = Math.floor(Math.random() * this.world.width);
            const y = Math.floor(this.world.height * 0.4 + Math.random() * this.world.height * 0.5);
            this.generateOreVein(x, y, 9, 2 + Math.floor(Math.random() * 3));
        }
    }
    
    generateOreVein(centerX, centerY, oreType, size) {
        for (let dx = -size; dx <= size; dx++) {
            for (let dy = -size; dy <= size; dy++) {
                if (dx * dx + dy * dy <= size * size) {
                    const x = centerX + dx;
                    const y = centerY + dy;
                    if (x >= 0 && x < this.world.width && 
                        y >= 0 && y < this.world.height &&
                        this.world.blocks[x][y] === 2) { // 只在石头中生成
                        this.world.blocks[x][y] = oreType;
                    }
                }
            }
        }
    }
    
    // 事件监听
    setupEventListeners() {
        // 键盘事件
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            // 数字键选择热键栏
            if (e.key >= '1' && e.key <= '9') {
                this.hotbar.selectSlot(parseInt(e.key) - 1);
            }
            
            // E键打开物品栏
            if (e.key.toLowerCase() === 'e') {
                this.toggleInventory();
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
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.left = false;
            if (e.button === 2) this.mouse.right = false;
            this.player.mining = false;
            this.player.miningTarget = null;
            this.player.miningProgress = 0;
        });
        
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }
    
    // UI设置
    setupUI() {
        // 初始化物品栏
        this.inventory.init();
        this.hotbar.init();
        
        // 给玩家初始物品
        this.hotbar.addItem({ type: 4, count: 64 }); // 木板
        this.hotbar.addItem({ type: 2, count: 32 }); // 石头
        this.hotbar.addItem({ type: 10, count: 1 }); // 工作台
        
        // 设置关闭按钮
        document.getElementById('close-inventory').addEventListener('click', () => {
            this.toggleInventory();
        });
        
        // 合成系统
        this.crafting = new CraftingSystem();
        
        // 敌人系统
        this.enemies = [];
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 600; // 10秒生成一个敌人
        
        // 初始化
        this.updateCraftingUI();
    }
    
    updateCraftingUI() {
        const recipesPanel = document.querySelector('.crafting-recipes');
        recipesPanel.innerHTML = '';
        
        this.crafting.recipes.forEach((recipe, index) => {
            const recipeDiv = document.createElement('div');
            recipeDiv.className = 'crafting-recipe';
            recipeDiv.innerHTML = `
                <h5>${recipe.name}</h5>
                <p>需要: ${recipe.ingredients.map(ing => `${ing.count}x ${this.getBlockName(ing.type)}`).join(', ')}</p>
            `;
            recipeDiv.addEventListener('click', () => {
                this.craftItem(recipe);
            });
            recipesPanel.appendChild(recipeDiv);
        });
    }
    
    getBlockName(type) {
        return this.blockTypes[type]?.name || '未知';
    }
    
    craftItem(recipe) {
        // 检查是否有足够的材料
        const canCraft = recipe.ingredients.every(ing => {
            return this.hotbar.hasItem(ing.type, ing.count) || 
                   this.inventory.hasItem(ing.type, ing.count);
        });
        
        if (canCraft) {
            // 消耗材料
            recipe.ingredients.forEach(ing => {
                this.hotbar.consumeItem(ing.type, ing.count);
                this.inventory.consumeItem(ing.type, ing.count);
            });
            
            // 添加成品
            this.hotbar.addItem({ type: recipe.result.type, count: recipe.result.count });
            
            // 显示合成成功消息
            this.showMessage(`合成成功: ${recipe.name}`);
        } else {
            this.showMessage('材料不足');
        }
    }
    
    showMessage(text) {
        // 创建临时消息显示
        const message = document.createElement('div');
        message.textContent = text;
        message.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 20px;
            border-radius: 8px;
            font-size: 16px;
            z-index: 1000;
            pointer-events: none;
        `;
        document.body.appendChild(message);
        
        setTimeout(() => {
            document.body.removeChild(message);
        }, 2000);
    }
    
    toggleInventory() {
        const inventory = document.getElementById('inventory');
        inventory.classList.toggle('hidden');
        this.gameState.paused = !inventory.classList.contains('hidden');
    }
    
    // 游戏循环
    gameLoop() {
        if (!this.gameState.paused) {
            this.update();
            this.render();
        }
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        this.updatePlayer();
        this.updateCamera();
        this.updateMining();
        this.updatePlacing();
        this.updateEnemies();
        this.updateDayNightCycle();
        this.updateUI();
    }
    
    updatePlayer() {
        const { player, world, keys } = this;
        
        // 左右移动
        if (keys['a']) {
            player.vx = -player.speed;
            player.facing = -1;
        } else if (keys['d']) {
            player.vx = player.speed;
            player.facing = 1;
        } else {
            player.vx *= 0.8; // 摩擦力
        }
        
        // 跳跃
        if ((keys['w'] || keys[' ']) && player.onGround) {
            player.vy = -player.jumpPower;
            player.onGround = false;
        }
        
        // 重力
        if (!player.onGround) {
            player.vy += 0.5; // 重力加速度
            if (player.vy > 15) player.vy = 15; // 终端速度
        }
        
        // 移动玩家
        const newX = player.x + player.vx;
        const newY = player.y + player.vy;
        
        // 碰撞检测
        if (!this.checkCollision(newX, player.y, player.width, player.height)) {
            player.x = newX;
        } else {
            player.vx = 0;
        }
        
        if (!this.checkCollision(player.x, newY, player.width, player.height)) {
            player.y = newY;
            player.onGround = false;
        } else {
            if (player.vy > 0) {
                player.onGround = true;
            }
            player.vy = 0;
        }
        
        // 限制玩家在世界边界内
        player.x = Math.max(0, Math.min(world.width * world.blockSize - player.width, player.x));
        player.y = Math.max(0, Math.min(world.height * world.blockSize - player.height, player.y));
    }
    
    checkCollision(x, y, width, height) {
        const { world } = this;
        const leftBlock = Math.floor(x / world.blockSize);
        const rightBlock = Math.floor((x + width) / world.blockSize);
        const topBlock = Math.floor(y / world.blockSize);
        const bottomBlock = Math.floor((y + height) / world.blockSize);
        
        for (let bx = leftBlock; bx <= rightBlock; bx++) {
            for (let by = topBlock; by <= bottomBlock; by++) {
                if (bx >= 0 && bx < world.width && by >= 0 && by < world.height) {
                    const blockType = world.blocks[bx][by];
                    if (this.blockTypes[blockType].solid) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    updateCamera() {
        // 相机跟随玩家
        this.camera.x = this.player.x - this.camera.width / 2;
        this.camera.y = this.player.y - this.camera.height / 2;
        
        // 限制相机在世界边界内
        this.camera.x = Math.max(0, Math.min(this.world.width * this.world.blockSize - this.camera.width, this.camera.x));
        this.camera.y = Math.max(0, Math.min(this.world.height * this.world.blockSize - this.camera.height, this.camera.y));
    }
    
    updateMining() {
        if (this.mouse.left) {
            const worldPos = this.screenToWorld(this.mouse.x, this.mouse.y);
            const blockX = Math.floor(worldPos.x / this.world.blockSize);
            const blockY = Math.floor(worldPos.y / this.world.blockSize);
            
            // 检查是否在挖掘范围内
            const playerBlockX = Math.floor(this.player.x / this.world.blockSize);
            const playerBlockY = Math.floor(this.player.y / this.world.blockSize);
            const distance = Math.sqrt(Math.pow(blockX - playerBlockX, 2) + Math.pow(blockY - playerBlockY, 2));
            
            if (distance <= 5) { // 挖掘范围5格
                if (blockX >= 0 && blockX < this.world.width && 
                    blockY >= 0 && blockY < this.world.height) {
                    const blockType = this.world.blocks[blockX][blockY];
                    if (this.blockTypes[blockType].solid && blockType !== 0) {
                        this.player.mining = true;
                        this.player.miningTarget = { x: blockX, y: blockY };
                        
                        // 增加挖掘进度
                        this.player.miningProgress += 0.02 / this.blockTypes[blockType].hardness;
                        
                        if (this.player.miningProgress >= 1) {
                            // 挖掘完成
                            this.world.blocks[blockX][blockY] = 0;
                            this.hotbar.addItem({ type: blockType, count: 1 });
                            this.player.miningProgress = 0;
                        }
                    } else {
                        // 检查是否点击了敌人
                        this.checkEnemyAttack(worldPos.x, worldPos.y);
                    }
                }
            }
        }
    }
    
    checkEnemyAttack(x, y) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (x >= enemy.x && x <= enemy.x + enemy.width &&
                y >= enemy.y && y <= enemy.y + enemy.height) {
                // 攻击敌人
                enemy.health -= 10;
                if (enemy.health <= 0) {
                    this.enemies.splice(i, 1);
                    this.dropLoot(enemy.x, enemy.y);
                }
                break;
            }
        }
    }
    
    updatePlacing() {
        if (this.mouse.right) {
            const selectedItem = this.hotbar.getSelectedItem();
            if (selectedItem && selectedItem.count > 0) {
                const worldPos = this.screenToWorld(this.mouse.x, this.mouse.y);
                const blockX = Math.floor(worldPos.x / this.world.blockSize);
                const blockY = Math.floor(worldPos.y / this.world.blockSize);
                
                // 检查是否在放置范围内
                const playerBlockX = Math.floor(this.player.x / this.world.blockSize);
                const playerBlockY = Math.floor(this.player.y / this.world.blockSize);
                const distance = Math.sqrt(Math.pow(blockX - playerBlockX, 2) + Math.pow(blockY - playerBlockY, 2));
                
                if (distance <= 5) { // 放置范围5格
                    if (blockX >= 0 && blockX < this.world.width && 
                        blockY >= 0 && blockY < this.world.height) {
                        // 检查目标位置是否为空
                        if (this.world.blocks[blockX][blockY] === 0) {
                            // 检查是否与玩家重叠
                            const playerRect = {
                                x: this.player.x,
                                y: this.player.y,
                                width: this.player.width,
                                height: this.player.height
                            };
                            const blockRect = {
                                x: blockX * this.world.blockSize,
                                y: blockY * this.world.blockSize,
                                width: this.world.blockSize,
                                height: this.world.blockSize
                            };
                            
                            if (!this.rectIntersect(playerRect, blockRect)) {
                                // 放置方块
                                this.world.blocks[blockX][blockY] = selectedItem.type;
                                selectedItem.count--;
                                
                                if (selectedItem.count <= 0) {
                                    this.hotbar.items[this.hotbar.selectedSlot] = null;
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    
    rectIntersect(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    updateDayNightCycle() {
        this.gameState.dayTime = (this.gameState.dayTime + 1) % 24000;
        this.gameState.isDay = this.gameState.dayTime < 12000;
    }
    
    updateEnemies() {
        // 生成敌人
        this.enemySpawnTimer++;
        if (this.enemySpawnTimer >= this.enemySpawnInterval && !this.gameState.isDay) {
            this.spawnEnemy();
            this.enemySpawnTimer = 0;
        }
        
        // 更新敌人
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            this.updateEnemy(enemy);
            
            // 检查敌人是否死亡
            if (enemy.health <= 0) {
                this.enemies.splice(i, 1);
                // 掉落物品
                this.dropLoot(enemy.x, enemy.y);
            }
        }
    }
    
    spawnEnemy() {
        const spawnX = this.player.x + (Math.random() - 0.5) * 800;
        const spawnY = this.player.y - 200;
        
        const enemy = {
            x: spawnX,
            y: spawnY,
            width: 20,
            height: 20,
            vx: 0,
            vy: 0,
            speed: 2,
            health: 20,
            maxHealth: 20,
            type: Math.random() < 0.7 ? 'zombie' : 'skeleton',
            attackCooldown: 0,
            facing: 1
        };
        
        this.enemies.push(enemy);
    }
    
    updateEnemy(enemy) {
        const dx = this.player.x - enemy.x;
        const dy = this.player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // AI行为
        if (distance < 300) { // 追击范围
            // 移动向玩家
            if (dx > 0) {
                enemy.vx = enemy.speed;
                enemy.facing = 1;
            } else {
                enemy.vx = -enemy.speed;
                enemy.facing = -1;
            }
            
            // 跳跃
            if (enemy.onGround && dy < -20) {
                enemy.vy = -8;
                enemy.onGround = false;
            }
            
            // 攻击
            if (distance < 40 && enemy.attackCooldown <= 0) {
                this.attackPlayer(enemy);
                enemy.attackCooldown = 60; // 1秒冷却
            }
        } else {
            // 随机移动
            if (Math.random() < 0.02) {
                enemy.vx = (Math.random() - 0.5) * enemy.speed * 2;
            }
        }
        
        // 重力
        if (!enemy.onGround) {
            enemy.vy += 0.5;
            if (enemy.vy > 15) enemy.vy = 15;
        }
        
        // 移动敌人
        const newX = enemy.x + enemy.vx;
        const newY = enemy.y + enemy.vy;
        
        // 碰撞检测
        if (!this.checkCollision(newX, enemy.y, enemy.width, enemy.height)) {
            enemy.x = newX;
        } else {
            enemy.vx = 0;
        }
        
        if (!this.checkCollision(enemy.x, newY, enemy.width, enemy.height)) {
            enemy.y = newY;
            enemy.onGround = false;
        } else {
            if (enemy.vy > 0) {
                enemy.onGround = true;
            }
            enemy.vy = 0;
        }
        
        // 更新攻击冷却
        if (enemy.attackCooldown > 0) {
            enemy.attackCooldown--;
        }
        
        // 限制敌人在世界边界内
        enemy.x = Math.max(0, Math.min(this.world.width * this.world.blockSize - enemy.width, enemy.x));
        enemy.y = Math.max(0, Math.min(this.world.height * this.world.blockSize - enemy.height, enemy.y));
    }
    
    attackPlayer(enemy) {
        this.player.health -= 5;
        if (this.player.health < 0) this.player.health = 0;
        
        // 击退效果
        const dx = this.player.x - enemy.x;
        const dy = this.player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 0) {
            this.player.vx += (dx / distance) * 10;
            this.player.vy += (dy / distance) * 5;
        }
    }
    
    dropLoot(x, y) {
        // 随机掉落物品
        if (Math.random() < 0.5) {
            const lootType = Math.floor(Math.random() * 3) + 1; // 1-3 (泥土, 石头, 草方块)
            this.hotbar.addItem({ type: lootType, count: 1 + Math.floor(Math.random() * 3) });
        }
    }
    
    updateUI() {
        // 更新生命值显示
        const healthFill = document.querySelector('.health-fill');
        const healthText = document.querySelector('.health-text');
        healthFill.style.width = `${(this.player.health / this.player.maxHealth) * 100}%`;
        healthText.textContent = `${this.player.health}/${this.player.maxHealth}`;
        
        // 更新魔力值显示
        const manaFill = document.querySelector('.mana-fill');
        const manaText = document.querySelector('.mana-text');
        manaFill.style.width = `${(this.player.mana / this.player.maxMana) * 100}%`;
        manaText.textContent = `${this.player.mana}/${this.player.maxMana}`;
        
        // 更新时间显示
        const timeIcon = document.querySelector('.time-icon');
        const timeText = document.querySelector('.time-text');
        const hours = Math.floor(this.gameState.dayTime / 1000);
        const minutes = Math.floor((this.gameState.dayTime % 1000) * 60 / 1000);
        timeText.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        timeIcon.textContent = this.gameState.isDay ? '☀️' : '🌙';
        
        // 更新热键栏
        this.hotbar.updateUI();
    }
    
    render() {
        const { ctx, canvas, world, camera } = this;
        
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 绘制天空背景
        if (this.gameState.isDay) {
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#87CEEB');
            gradient.addColorStop(1, '#98D8E8');
            ctx.fillStyle = gradient;
        } else {
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, '#0C1445');
            gradient.addColorStop(1, '#183059');
            ctx.fillStyle = gradient;
        }
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制世界
        this.renderWorld();
        
        // 绘制敌人
        this.renderEnemies();
        
        // 绘制玩家
        this.renderPlayer();
        
        // 绘制挖掘指示器
        this.renderMiningIndicator();
    }
    
    renderWorld() {
        const { ctx, world, camera, blockTypes } = this;
        
        // 计算可见区域
        const startBlockX = Math.floor(camera.x / world.blockSize);
        const endBlockX = Math.ceil((camera.x + camera.width) / world.blockSize);
        const startBlockY = Math.floor(camera.y / world.blockSize);
        const endBlockY = Math.ceil((camera.y + camera.height) / world.blockSize);
        
        for (let x = startBlockX; x <= endBlockX; x++) {
            for (let y = startBlockY; y <= endBlockY; y++) {
                if (x >= 0 && x < world.width && y >= 0 && y < world.height) {
                    const blockType = world.blocks[x][y];
                    if (blockType !== 0) {
                        const block = blockTypes[blockType];
                        if (block.solid) {
                            const screenX = x * world.blockSize - camera.x;
                            const screenY = y * world.blockSize - camera.y;
                            
                            // 绘制方块
                            ctx.fillStyle = block.color;
                            ctx.fillRect(screenX, screenY, world.blockSize, world.blockSize);
                            
                            // 绘制方块边框
                            ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
                            ctx.strokeRect(screenX, screenY, world.blockSize, world.blockSize);
                        }
                    }
                }
            }
        }
    }
    
    renderPlayer() {
        const { ctx, player, camera } = this;
        
        const screenX = player.x - camera.x;
        const screenY = player.y - camera.y;
        
        // 绘制玩家身体
        ctx.fillStyle = '#4169E1';
        ctx.fillRect(screenX, screenY + 10, player.width, player.height - 10);
        
        // 绘制玩家头部
        ctx.fillStyle = '#FDBCB4';
        ctx.fillRect(screenX + 2, screenY, player.width - 4, 10);
        
        // 绘制眼睛
        ctx.fillStyle = '#000';
        if (player.facing === 1) {
            ctx.fillRect(screenX + 8, screenY + 3, 2, 2);
        } else {
            ctx.fillRect(screenX + 5, screenY + 3, 2, 2);
        }
    }
    
    renderMiningIndicator() {
        if (this.player.mining && this.player.miningTarget) {
            const { ctx, world, camera, player } = this;
            const target = player.miningTarget;
            
            const screenX = target.x * world.blockSize - camera.x;
            const screenY = target.y * world.blockSize - camera.y;
            
            // 绘制挖掘进度
            ctx.fillStyle = `rgba(255, 255, 0, ${0.3 + this.player.miningProgress * 0.7})`;
            ctx.fillRect(screenX, screenY, world.blockSize, world.blockSize);
            
            // 绘制边框
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 2;
            ctx.strokeRect(screenX, screenY, world.blockSize, world.blockSize);
            ctx.lineWidth = 1;
        }
    }
    
    renderEnemies() {
        const { ctx, camera } = this;
        
        this.enemies.forEach(enemy => {
            const screenX = enemy.x - camera.x;
            const screenY = enemy.y - camera.y;
            
            // 绘制敌人身体
            if (enemy.type === 'zombie') {
                ctx.fillStyle = '#2F4F2F';
            } else {
                ctx.fillStyle = '#F5F5F5';
            }
            ctx.fillRect(screenX, screenY, enemy.width, enemy.height);
            
            // 绘制敌人头部
            ctx.fillStyle = enemy.type === 'zombie' ? '#228B22' : '#D3D3D3';
            ctx.fillRect(screenX + 2, screenY, enemy.width - 4, 8);
            
            // 绘制眼睛
            ctx.fillStyle = '#FF0000';
            if (enemy.facing === 1) {
                ctx.fillRect(screenX + 12, screenY + 2, 2, 2);
            } else {
                ctx.fillRect(screenX + 6, screenY + 2, 2, 2);
            }
            
            // 绘制血条
            if (enemy.health < enemy.maxHealth) {
                ctx.fillStyle = 'rgba(255, 0, 0, 0.8)';
                ctx.fillRect(screenX, screenY - 8, enemy.width, 4);
                ctx.fillStyle = 'rgba(0, 255, 0, 0.8)';
                ctx.fillRect(screenX, screenY - 8, enemy.width * (enemy.health / enemy.maxHealth), 4);
            }
        });
    }
    
    // 坐标转换
    screenToWorld(screenX, screenY) {
        return {
            x: screenX + this.camera.x,
            y: screenY + this.camera.y
        };
    }
    
    worldToScreen(worldX, worldY) {
        return {
            x: worldX - this.camera.x,
            y: worldY - this.camera.y
        };
    }
}

// 物品栏类
class Inventory {
    constructor() {
        this.items = [];
        this.maxSlots = 40;
        this.open = false;
    }
    
    init() {
        // 创建物品栏格子
        const grid = document.querySelector('.inventory-grid');
        grid.innerHTML = '';
        
        for (let i = 0; i < this.maxSlots; i++) {
            const slot = document.createElement('div');
            slot.className = 'inventory-slot';
            slot.dataset.slot = i;
            grid.appendChild(slot);
        }
    }
    
    addItem(item) {
        // 查找现有堆叠
        for (let i = 0; i < this.items.length; i++) {
            if (this.items[i] && this.items[i].type === item.type) {
                this.items[i].count += item.count;
                return true;
            }
        }
        
        // 添加到空格子
        for (let i = 0; i < this.maxSlots; i++) {
            if (!this.items[i]) {
                this.items[i] = { ...item };
                return true;
            }
        }
        
        return false; // 物品栏已满
    }
    
    removeItem(slot, count = 1) {
        if (this.items[slot] && this.items[slot].count >= count) {
            this.items[slot].count -= count;
            if (this.items[slot].count <= 0) {
                this.items[slot] = null;
            }
            return true;
        }
        return false;
    }
    
    hasItem(type, count) {
        for (let i = 0; i < this.maxSlots; i++) {
            if (this.items[i] && this.items[i].type === type && this.items[i].count >= count) {
                return true;
            }
        }
        return false;
    }
    
    consumeItem(type, count) {
        for (let i = 0; i < this.maxSlots; i++) {
            if (this.items[i] && this.items[i].type === type) {
                if (this.items[i].count >= count) {
                    this.items[i].count -= count;
                    if (this.items[i].count <= 0) {
                        this.items[i] = null;
                    }
                    return true;
                }
            }
        }
        return false;
    }
}

// 热键栏类
class Hotbar {
    constructor() {
        this.items = [];
        this.maxSlots = 10;
        this.selectedSlot = 0;
    }
    
    init() {
        // 初始化热键栏物品数组
        for (let i = 0; i < this.maxSlots; i++) {
            this.items[i] = null;
        }
        
        // 设置点击事件
        document.querySelectorAll('.hotbar-slot').forEach(slot => {
            slot.addEventListener('click', () => {
                this.selectSlot(parseInt(slot.dataset.slot));
            });
        });
    }
    
    selectSlot(slot) {
        if (slot >= 0 && slot < this.maxSlots) {
            this.selectedSlot = slot;
            this.updateUI();
        }
    }
    
    addItem(item) {
        // 查找现有堆叠
        for (let i = 0; i < this.maxSlots; i++) {
            if (this.items[i] && this.items[i].type === item.type) {
                this.items[i].count += item.count;
                this.updateUI();
                return true;
            }
        }
        
        // 添加到空格子
        for (let i = 0; i < this.maxSlots; i++) {
            if (!this.items[i]) {
                this.items[i] = { ...item };
                this.updateUI();
                return true;
            }
        }
        
        return false; // 热键栏已满
    }
    
    getSelectedItem() {
        return this.items[this.selectedSlot];
    }
    
    hasItem(type, count) {
        for (let i = 0; i < this.maxSlots; i++) {
            if (this.items[i] && this.items[i].type === type && this.items[i].count >= count) {
                return true;
            }
        }
        return false;
    }
    
    consumeItem(type, count) {
        for (let i = 0; i < this.maxSlots; i++) {
            if (this.items[i] && this.items[i].type === type) {
                if (this.items[i].count >= count) {
                    this.items[i].count -= count;
                    if (this.items[i].count <= 0) {
                        this.items[i] = null;
                    }
                    this.updateUI();
                    return true;
                }
            }
        }
        return false;
    }
    
    updateUI() {
        const blockTypes = {
            1: { name: '泥土', icon: '🟫' },
            2: { name: '石头', icon: '⬜' },
            3: { name: '草方块', icon: '🟩' },
            4: { name: '木板', icon: '🟧' },
            5: { name: '沙子', icon: '🟨' },
            6: { name: '铁矿', icon: '🪙' },
            7: { name: '金矿', icon: '🪙' },
            8: { name: '钻石矿', icon: '💎' },
            9: { name: '煤炭', icon: '⚫' },
            10: { name: '工作台', icon: '🔨' }
        };
        
        document.querySelectorAll('.hotbar-slot').forEach((slot, index) => {
            const item = this.items[index];
            const icon = slot.querySelector('.item-icon');
            const count = slot.querySelector('.item-count');
            
            if (item) {
                const blockType = blockTypes[item.type];
                icon.textContent = blockType ? blockType.icon : '❓';
                count.textContent = item.count;
                slot.style.display = 'flex';
            } else {
                slot.style.display = 'none';
            }
            
            // 更新选中状态
            if (index === this.selectedSlot) {
                slot.classList.add('active');
            } else {
                slot.classList.remove('active');
            }
        });
    }
}

// 合成系统类
class CraftingSystem {
    constructor() {
        this.recipes = [
            {
                name: '木板',
                ingredients: [],
                result: { type: 4, count: 4 }
            },
            {
                name: '石镐',
                ingredients: [
                    { type: 2, count: 3 },
                    { type: 4, count: 2 }
                ],
                result: { type: 11, count: 1 }
            },
            {
                name: '铁镐',
                ingredients: [
                    { type: 6, count: 3 },
                    { type: 4, count: 2 }
                ],
                result: { type: 12, count: 1 }
            },
            {
                name: '工作台',
                ingredients: [
                    { type: 4, count: 4 }
                ],
                result: { type: 10, count: 1 }
            },
            {
                name: '火把',
                ingredients: [
                    { type: 4, count: 1 },
                    { type: 9, count: 1 }
                ],
                result: { type: 13, count: 4 }
            }
        ];
    }
}

// 启动游戏
window.addEventListener('DOMContentLoaded', () => {
    const game = new AetherGame();
    window.game = game; // 用于调试
});
