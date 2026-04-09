// 游戏状态管理
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'game_over'
};

// 游戏核心类
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = GameState.MENU;
        this.lastTime = 0;
        this.deltaTime = 0;

        // 游戏配置
        this.TILE_SIZE = 32;
        this.WORLD_WIDTH = 200;
        this.WORLD_HEIGHT = 100;
        this.GRAVITY = 0.8;
        this.JUMP_FORCE = -15;
        this.MOVE_SPEED = 5;

        // 相机
        this.camera = {
            x: 0,
            y: 0,
            width: 0,
            height: 0
        };

        // 输入状态
        this.keys = {};
        this.mouse = {
            x: 0,
            y: 0,
            worldX: 0,
            worldY: 0,
            leftButton: false,
            rightButton: false
        };

        // 游戏对象
        this.player = null;
        this.world = null;
        this.inventory = null;
        this.enemies = [];
        this.particles = [];

        // UI元素
        this.gameMenu = document.getElementById('gameMenu');
        this.gameOver = document.getElementById('gameOver');
        this.backpackUI = document.getElementById('backpackUI');

        this.init();
    }

    init() {
        // 设置画布大小
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // 绑定事件
        this.bindEvents();

        // 初始化游戏系统
        this.initializeGame();

        // 开始游戏循环
        this.gameLoop(0);
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.camera.width = this.canvas.width;
        this.camera.height = this.canvas.height;
    }

    bindEvents() {
        // 键盘事件
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            this.handleKeyPress(e.key.toLowerCase());
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        // 鼠标事件
        this.canvas.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            this.updateMouseWorldPosition();
        });

        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouse.leftButton = true;
            if (e.button === 2) this.mouse.rightButton = true;
            this.handleMouseClick(e.button);
        });

        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.leftButton = false;
            if (e.button === 2) this.mouse.rightButton = false;
        });

        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        // UI按钮事件
        document.getElementById('startGame').addEventListener('click', () => this.startNewGame());
        document.getElementById('continueGame').addEventListener('click', () => this.continueGame());
        document.getElementById('respawn').addEventListener('click', () => this.respawnPlayer());
        document.getElementById('backToMenu').addEventListener('click', () => this.backToMenu());
        document.getElementById('closeBackpack').addEventListener('click', () => this.toggleBackpack());
    }

    updateMouseWorldPosition() {
        this.mouse.worldX = this.mouse.x + this.camera.x;
        this.mouse.worldY = this.mouse.y + this.camera.y;
    }

    handleKeyPress(key) {
        if (this.state !== GameState.PLAYING) return;

        // 数字键选择物品栏
        if (key >= '1' && key <= '9') {
            const slot = parseInt(key) - 1;
            this.inventory.selectSlot(slot);
        }

        // B键打开/关闭背包
        if (key === 'b') {
            this.toggleBackpack();
        }

        // ESC暂停游戏
        if (key === 'escape') {
            this.togglePause();
        }
    }

    handleMouseClick(button) {
        if (this.state !== GameState.PLAYING) return;

        if (button === 0) { // 左键挖掘
            this.handleDigging();
        } else if (button === 2) { // 右键建造
            this.handleBuilding();
        }
    }

    initializeGame() {
        console.log("开始初始化游戏...");

        try {
            // 初始化世界
            console.log("创建世界...");
            this.world = new World(this.WORLD_WIDTH, this.WORLD_HEIGHT, this);
            this.world.generateTerrain();
            console.log("世界生成完成");

            // 初始化玩家
            console.log("创建玩家...");
            const spawnX = this.WORLD_WIDTH / 2 * this.TILE_SIZE;
            const spawnY = this.findSpawnPoint(spawnX);
            this.player = new Player(spawnX, spawnY, this);
            console.log("玩家创建完成");

            // 初始化背包
            console.log("创建背包...");
            this.inventory = new Inventory(this);
            this.inventory.addInitialItems();
            console.log("背包创建完成");

            // 生成初始敌人
            console.log("生成敌人...");
            this.spawnInitialEnemies();
            console.log("游戏初始化完成");
        } catch (error) {
            console.error("游戏初始化失败:", error);
        }
    }

    findSpawnPoint(x) {
        const tileX = Math.floor(x / this.TILE_SIZE);

        // 找到地表高度（第一个非空气块）
        let surfaceY = 0;
        for (let y = 0; y < this.WORLD_HEIGHT; y++) {
            if (this.world.getTile(tileX, y) !== TileType.AIR) {
                surfaceY = y;
                break;
            }
        }

        // 在地表上方找到合适的生成点
        for (let y = Math.max(0, surfaceY - 10); y < Math.max(0, surfaceY + 10); y++) {
            if (this.world.getTile(tileX, y) === TileType.AIR) {
                // 检查下方是否有坚实的地面
                if (this.world.getTile(tileX, y + 1) !== TileType.AIR &&
                    TileProperties[this.world.getTile(tileX, y + 1)].solid) {
                    return y * this.TILE_SIZE;
                }
            }
        }

        return 50 * this.TILE_SIZE; // 默认生成点
    }

    spawnInitialEnemies() {
        // 在世界中生成一些初始敌人
        for (let i = 0; i < 5; i++) {
            const x = Math.random() * this.WORLD_WIDTH * this.TILE_SIZE;
            const y = this.findSpawnPoint(x) - 50;
            if (Math.random() < 0.7) {
                this.enemies.push(new Slime(x, y, this));
            } else {
                this.enemies.push(new Zombie(x, y, this));
            }
        }
    }

    startNewGame() {
        this.gameMenu.classList.add('hidden');
        this.gameOver.classList.add('hidden');
        this.state = GameState.PLAYING;
        this.initializeGame();
        document.getElementById('continueGame').disabled = false;
    }

    continueGame() {
        if (this.player) {
            this.gameMenu.classList.add('hidden');
            this.state = GameState.PLAYING;
        }
    }

    respawnPlayer() {
        this.gameOver.classList.add('hidden');
        this.player.respawn();
        this.state = GameState.PLAYING;
    }

    backToMenu() {
        this.gameOver.classList.add('hidden');
        this.gameMenu.classList.remove('hidden');
        this.state = GameState.MENU;
    }

    togglePause() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
        } else if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
        }
    }

    toggleBackpack() {
        if (this.state !== GameState.PLAYING) return;

        this.backpackUI.classList.toggle('hidden');
    }

    handleDigging() {
        const tileX = Math.floor(this.mouse.worldX / this.TILE_SIZE);
        const tileY = Math.floor(this.mouse.worldY / this.TILE_SIZE);

        // 检查距离
        const playerTileX = Math.floor(this.player.x / this.TILE_SIZE);
        const playerTileY = Math.floor(this.player.y / this.TILE_SIZE);
        const distance = Math.sqrt(Math.pow(tileX - playerTileX, 2) + Math.pow(tileY - playerTileY, 2));

        if (distance <= 5) { // 挖掘范围限制
            const tile = this.world.getTile(tileX, tileY);
            if (tile !== TileType.AIR && tile !== TileType.BEDROCK) {
                // 添加挖掘粒子效果
                this.createDigParticles(tileX * this.TILE_SIZE, tileY * this.TILE_SIZE, tile);

                // 掉落物品
                this.inventory.addItem(tile, 1);

                // 移除方块
                this.world.setTile(tileX, tileY, TileType.AIR);
            }
        }
    }

    handleBuilding() {
        const tileX = Math.floor(this.mouse.worldX / this.TILE_SIZE);
        const tileY = Math.floor(this.mouse.worldY / this.TILE_SIZE);

        // 检查距离
        const playerTileX = Math.floor(this.player.x / this.TILE_SIZE);
        const playerTileY = Math.floor(this.player.y / this.TILE_SIZE);
        const distance = Math.sqrt(Math.pow(tileX - playerTileX, 2) + Math.pow(tileY - playerTileY, 2));

        if (distance <= 5 && this.world.getTile(tileX, tileY) === TileType.AIR) {
            const selectedItem = this.inventory.getSelectedItem();
            if (selectedItem && selectedItem.type >= 1) { // 不是空气
                // 检查是否有足够的物品
                if (selectedItem.count > 0) {
                    this.world.setTile(tileX, tileY, selectedItem.type);
                    this.inventory.removeItem(selectedItem.type, 1);
                }
            }
        }
    }

    createDigParticles(x, y, tileType) {
        const particleColor = this.getTileColor(tileType);
        for (let i = 0; i < 10; i++) {
            this.particles.push(new Particle(
                x + this.TILE_SIZE / 2,
                y + this.TILE_SIZE / 2,
                particleColor
            ));
        }
    }

    getTileColor(tileType) {
        switch (tileType) {
            case TileType.DIRT: return '#8B4513';
            case TileType.GRASS: return '#228B22';
            case TileType.STONE: return '#808080';
            case TileType.WOOD: return '#8B4513';
            case TileType.LEAVES: return '#228B22';
            case TileType.SAND: return '#F4A460';
            case TileType.WATER: return '#4169E1';
            default: return '#FFFFFF';
        }
    }

    update(deltaTime) {
        if (this.state !== GameState.PLAYING) return;

        // 更新玩家
        this.player.update(deltaTime);

        // 更新敌人
        this.enemies = this.enemies.filter(enemy => {
            enemy.update(deltaTime);
            return enemy.health > 0;
        });

        // 更新粒子
        this.particles = this.particles.filter(particle => {
            particle.update(deltaTime);
            return particle.life > 0;
        });

        // 更新相机
        this.updateCamera();

        // 生成新敌人
        if (Math.random() < 0.002 && this.enemies.length < 20) {
            this.spawnEnemy();
        }

        // 更新UI
        this.updateUI();
    }

    updateCamera() {
        // 相机跟随玩家
        this.camera.x = this.player.x - this.camera.width / 2;
        this.camera.y = this.player.y - this.camera.height / 2;

        // 限制相机范围
        this.camera.x = Math.max(0, Math.min(this.camera.x, this.WORLD_WIDTH * this.TILE_SIZE - this.camera.width));
        this.camera.y = Math.max(0, Math.min(this.camera.y, this.WORLD_HEIGHT * this.TILE_SIZE - this.camera.height));
    }

    spawnEnemy() {
        // 在屏幕边缘生成敌人
        const side = Math.floor(Math.random() * 4);
        let x, y;

        switch (side) {
            case 0: // 上
                x = Math.random() * this.WORLD_WIDTH * this.TILE_SIZE;
                y = 0;
                break;
            case 1: // 右
                x = this.WORLD_WIDTH * this.TILE_SIZE;
                y = Math.random() * this.WORLD_HEIGHT * this.TILE_SIZE;
                break;
            case 2: // 下
                x = Math.random() * this.WORLD_WIDTH * this.TILE_SIZE;
                y = this.WORLD_HEIGHT * this.TILE_SIZE;
                break;
            case 3: // 左
                x = 0;
                y = Math.random() * this.WORLD_HEIGHT * this.TILE_SIZE;
                break;
        }

        y = this.findSpawnPoint(x) - 50;

        if (Math.random() < 0.7) {
            this.enemies.push(new Slime(x, y, this));
        } else {
            this.enemies.push(new Zombie(x, y, this));
        }
    }

    updateUI() {
        // 更新生命值显示
        const healthPercent = (this.player.health / this.player.maxHealth) * 100;
        document.getElementById('healthFill').style.width = healthPercent + '%';
        document.getElementById('healthText').textContent = `${Math.max(0, this.player.health)}/${this.player.maxHealth}`;

        // 更新能量显示
        const energyPercent = (this.player.energy / this.player.maxEnergy) * 100;
        document.getElementById('energyFill').style.width = energyPercent + '%';
        document.getElementById('energyText').textContent = `${Math.floor(this.player.energy)}/${this.player.maxEnergy}`;
    }

    render() {
        // 清空画布
        this.ctx.fillStyle = '#87CEEB'; // 天空颜色
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.state === GameState.PLAYING) {
            // 保存当前状态
            this.ctx.save();

            // 应用相机变换
            this.ctx.translate(-this.camera.x, -this.camera.y);

            // 渲染世界
            if (this.world) {
                this.world.render(this.ctx, this.camera);
            }

            // 渲染粒子
            this.particles.forEach(particle => particle.render(this.ctx));

            // 渲染敌人
            this.enemies.forEach(enemy => enemy.render(this.ctx));

            // 渲染玩家
            if (this.player) {
                this.player.render(this.ctx);
            }

            // 恢复状态
            this.ctx.restore();

            // 渲准星光标（用于瞄准）
            this.renderCrosshair();
        }
    }

    renderCrosshair() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.lineWidth = 2;

        const size = 10;
        this.ctx.beginPath();
        this.ctx.moveTo(this.mouse.x - size, this.mouse.y);
        this.ctx.lineTo(this.mouse.x + size, this.mouse.y);
        this.ctx.moveTo(this.mouse.x, this.mouse.y - size);
        this.ctx.lineTo(this.mouse.x, this.mouse.y + size);
        this.ctx.stroke();
    }

    gameLoop(currentTime) {
        // 计算时间差
        this.deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1); // 限制最大时间差
        this.lastTime = currentTime;

        // 更新游戏逻辑
        this.update(this.deltaTime);

        // 渲染
        this.render();

        // 继续游戏循环
        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// 方块类型枚举
const TileType = {
    AIR: 0,
    DIRT: 1,
    GRASS: 2,
    STONE: 3,
    WOOD: 4,
    LEAVES: 5,
    SAND: 6,
    WATER: 7,
    BEDROCK: 8,
    COAL_ORE: 9,
    IRON_ORE: 10,
    GOLD_ORE: 11
};

// 方块属性
const TileProperties = {
    [TileType.AIR]: { name: '空气', color: 'transparent', solid: false },
    [TileType.DIRT]: { name: '泥土', color: '#8B4513', solid: true },
    [TileType.GRASS]: { name: '草方块', color: '#228B22', solid: true },
    [TileType.STONE]: { name: '石头', color: '#808080', solid: true },
    [TileType.WOOD]: { name: '木头', color: '#8B4513', solid: true },
    [TileType.LEAVES]: { name: '树叶', color: '#228B22', solid: false },
    [TileType.SAND]: { name: '沙子', color: '#F4A460', solid: true },
    [TileType.WATER]: { name: '水', color: '#4169E1', solid: false },
    [TileType.BEDROCK]: { name: '基岩', color: '#2F4F4F', solid: true },
    [TileType.COAL_ORE]: { name: '煤矿石', color: '#2F4F4F', solid: true },
    [TileType.IRON_ORE]: { name: '铁矿石', color: '#B87333', solid: true },
    [TileType.GOLD_ORE]: { name: '金矿石', color: '#FFD700', solid: true }
};

// 世界类
class World {
    constructor(width, height, game) {
        this.width = width;
        this.height = height;
        this.game = game;
        this.tiles = [];

        // 初始化方块数组
        for (let x = 0; x < width; x++) {
            this.tiles[x] = [];
            for (let y = 0; y < height; y++) {
                this.tiles[x][y] = TileType.AIR;
            }
        }
    }

    generateTerrain() {
        // 生成地形高度图
        const heightMap = this.generateHeightMap();

        for (let x = 0; x < this.width; x++) {
            const surfaceHeight = heightMap[x];

            // 生成地表层
            for (let y = 0; y < this.height; y++) {
                if (y < surfaceHeight) {
                    // 地面以上：空气
                    this.tiles[x][y] = TileType.AIR;
                } else if (y === surfaceHeight) {
                    // 地表层：草方块
                    this.tiles[x][y] = TileType.GRASS;
                } else if (y < surfaceHeight + 4) {
                    // 地下层：泥土
                    this.tiles[x][y] = TileType.DIRT;
                } else {
                    // 深层：主要是石头
                    this.tiles[x][y] = TileType.STONE;

                    // 随机生成矿物
                    if (Math.random() < 0.05) {
                        this.tiles[x][y] = this.generateOre(y);
                    }
                }
            }

            // 生成基岩层（在最底部）
            for (let y = this.height - 3; y < this.height; y++) {
                this.tiles[x][y] = TileType.BEDROCK;
            }

            // 生成地形特征
            this.generateFeatures(x, surfaceHeight);
        }
    }

    generateHeightMap() {
        const heightMap = [];
        const baseHeight = this.height * 0.6;

        for (let x = 0; x < this.width; x++) {
            // 使用多个正弦波生成自然地形
            let height = baseHeight;
            height += Math.sin(x * 0.05) * 10;
            height += Math.sin(x * 0.02) * 20;
            height += Math.sin(x * 0.01) * 30;
            height += Math.random() * 5 - 2.5;

            heightMap.push(Math.floor(Math.max(10, Math.min(this.height - 10, height))));
        }

        return heightMap;
    }

    generateOre(depth) {
        const rand = Math.random();
        if (depth > this.height * 0.7) {
            if (rand < 0.3) return TileType.GOLD_ORE;
            if (rand < 0.6) return TileType.IRON_ORE;
            return TileType.COAL_ORE;
        } else if (depth > this.height * 0.5) {
            if (rand < 0.2) return TileType.IRON_ORE;
            return TileType.COAL_ORE;
        }
        return TileType.COAL_ORE;
    }

    generateFeatures(x, surfaceHeight) {
        // 生成树木（在地表草方块上）
        if (Math.random() < 0.05 && surfaceHeight > 5 && surfaceHeight < this.height - 10) {
            this.generateTree(x, surfaceHeight + 1);
        }

        // 生成沙地（替换地表方块）
        if (Math.random() < 0.02 && surfaceHeight < this.height * 0.4) {
            this.generateSandPatch(x, surfaceHeight);
        }
    }

    generateTree(x, airY) {
        // airY是地表上方的第一个空气块
        const treeHeight = Math.floor(Math.random() * 3) + 4;

        // 树干（从地表向上生长）
        for (let y = airY; y < airY + treeHeight && y < this.height; y++) {
            this.tiles[x][y] = TileType.WOOD;
        }

        // 树叶
        const leafRadius = 2;
        const leafTop = airY + treeHeight - 1;

        for (let dx = -leafRadius; dx <= leafRadius; dx++) {
            for (let dy = -2; dy <= 2; dy++) {
                const tileX = x + dx;
                const tileY = leafTop + dy;

                if (tileX >= 0 && tileX < this.width &&
                    tileY >= 0 && tileY < this.height &&
                    Math.abs(dx) + Math.abs(dy) <= leafRadius) {
                    if (this.tiles[tileX][tileY] === TileType.AIR) {
                        this.tiles[tileX][tileY] = TileType.LEAVES;
                    }
                }
            }
        }
    }

    generateSandPatch(centerX, surfaceHeight) {
        const radius = Math.floor(Math.random() * 3) + 2;

        for (let dx = -radius; dx <= radius; dx++) {
            for (let dy = 0; dy <= 2; dy++) {
                const tileX = centerX + dx;
                const tileY = surfaceHeight + dy;

                if (tileX >= 0 && tileX < this.width &&
                    tileY >= 0 && tileY < this.height &&
                    Math.abs(dx) + Math.abs(dy) <= radius) {
                    if (this.tiles[tileX][tileY] === TileType.DIRT ||
                        this.tiles[tileX][tileY] === TileType.GRASS) {
                        this.tiles[tileX][tileY] = TileType.SAND;
                    }
                }
            }
        }
    }

    getTile(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return TileType.BEDROCK;
        }
        return this.tiles[x][y];
    }

    setTile(x, y, tileType) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.tiles[x][y] = tileType;
        }
    }

    render(ctx, camera) {
        if (!this.game || !this.game.TILE_SIZE) {
            console.error('World.render: game or TILE_SIZE is undefined');
            return;
        }

        const startX = Math.floor(camera.x / this.game.TILE_SIZE);
        const startY = Math.floor(camera.y / this.game.TILE_SIZE);
        const endX = Math.ceil((camera.x + camera.width) / this.game.TILE_SIZE);
        const endY = Math.ceil((camera.y + camera.height) / this.game.TILE_SIZE);

        for (let x = startX; x <= endX; x++) {
            for (let y = startY; y <= endY; y++) {
                if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
                    const tile = this.tiles[x][y];
                    if (tile !== TileType.AIR) {
                        const properties = TileProperties[tile];
                        ctx.fillStyle = properties.color;
                        ctx.fillRect(
                            x * this.game.TILE_SIZE,
                            y * this.game.TILE_SIZE,
                            this.game.TILE_SIZE,
                            this.game.TILE_SIZE
                        );

                        // 绘制方块边框
                        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(
                            x * this.game.TILE_SIZE,
                            y * this.game.TILE_SIZE,
                            this.game.TILE_SIZE,
                            this.game.TILE_SIZE
                        );

                        // 特殊方块渲染
                        this.renderSpecialTile(ctx, x, y, tile);
                    }
                }
            }
        }
    }

    renderSpecialTile(ctx, x, y, tileType) {
        const tileSize = this.game.TILE_SIZE;
        const px = x * tileSize;
        const py = y * tileSize;

        switch (tileType) {
            case TileType.GRASS:
                // 绘制草纹理
                ctx.fillStyle = '#90EE90';
                for (let i = 0; i < 5; i++) {
                    const grassX = px + Math.random() * tileSize;
                    const grassY = py + Math.random() * 4;
                    ctx.fillRect(grassX, grassY, 1, 2);
                }
                break;

            case TileType.COAL_ORE:
                // 绘制煤矿石纹理
                ctx.fillStyle = '#000000';
                ctx.fillRect(px + 8, py + 8, 4, 4);
                ctx.fillRect(px + 20, py + 20, 3, 3);
                break;

            case TileType.IRON_ORE:
                // 绘制铁矿石纹理
                ctx.fillStyle = '#CD853F';
                ctx.fillRect(px + 10, py + 10, 6, 6);
                ctx.fillRect(px + 18, py + 18, 4, 4);
                break;

            case TileType.GOLD_ORE:
                // 绘制金矿石纹理
                ctx.fillStyle = '#FFD700';
                ctx.fillRect(px + 12, py + 12, 8, 8);
                break;
        }
    }
}

// 玩家类
class Player {
    constructor(x, y, game) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.width = 24;
        this.height = 48;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.facing = 1; // 1为右，-1为左

        // 状态
        this.health = 100;
        this.maxHealth = 100;
        this.energy = 100;
        this.maxEnergy = 100;

        // 动画
        this.animationTime = 0;
        this.currentAnimation = 'idle';
    }

    update(deltaTime) {
        this.handleInput();
        this.applyPhysics(deltaTime);
        this.checkCollisions();
        this.updateStatus(deltaTime);
        this.updateAnimation(deltaTime);
    }

    handleInput() {
        // 左右移动
        if (this.game.keys['a'] || this.game.keys['arrowleft']) {
            this.velocityX = -this.game.MOVE_SPEED;
            this.facing = -1;
        } else if (this.game.keys['d'] || this.game.keys['arrowright']) {
            this.velocityX = this.game.MOVE_SPEED;
            this.facing = 1;
        } else {
            this.velocityX *= 0.8; // 摩擦力
        }

        // 跳跃
        if ((this.game.keys['w'] || this.game.keys['arrowup'] || this.game.keys[' ']) && this.onGround) {
            if (this.energy >= 10) {
                this.velocityY = this.game.JUMP_FORCE;
                this.energy -= 10;
                this.onGround = false;
            }
        }
    }

    applyPhysics(deltaTime) {
        // 应用重力
        if (!this.onGround) {
            this.velocityY += this.game.GRAVITY;
            this.velocityY = Math.min(this.velocityY, 20); // 最大下落速度
        }

        // 更新位置
        this.x += this.velocityX;
        this.y += this.velocityY;

        // 世界边界限制
        this.x = Math.max(0, Math.min(this.x, this.game.world.width * this.game.TILE_SIZE - this.width));

        // 地面检测
        if (this.y > this.game.world.height * this.game.TILE_SIZE - this.height) {
            this.y = this.game.world.height * this.game.TILE_SIZE - this.height;
            this.velocityY = 0;
            this.onGround = true;
        }
    }

    checkCollisions() {
        const tileX = Math.floor(this.x / this.game.TILE_SIZE);
        const tileY = Math.floor(this.y / this.game.TILE_SIZE);
        const tileWidth = Math.ceil(this.width / this.game.TILE_SIZE);
        const tileHeight = Math.ceil(this.height / this.game.TILE_SIZE);

        this.onGround = false;

        for (let x = tileX; x <= tileX + tileWidth; x++) {
            for (let y = tileY; y <= tileY + tileHeight; y++) {
                const tile = this.game.world.getTile(x, y);
                const properties = TileProperties[tile];

                if (properties.solid) {
                    this.resolveTileCollision(x, y);
                }
            }
        }
    }

    resolveTileCollision(tileX, tileY) {
        const tileLeft = tileX * this.game.TILE_SIZE;
        const tileRight = tileLeft + this.game.TILE_SIZE;
        const tileTop = tileY * this.game.TILE_SIZE;
        const tileBottom = tileTop + this.game.TILE_SIZE;

        const playerLeft = this.x;
        const playerRight = this.x + this.width;
        const playerTop = this.y;
        const playerBottom = this.y + this.height;

        // 检查是否有重叠
        if (playerRight > tileLeft && playerLeft < tileRight &&
            playerBottom > tileTop && playerTop < tileBottom) {

            // 计算重叠深度
            const overlapLeft = playerRight - tileLeft;
            const overlapRight = tileRight - playerLeft;
            const overlapTop = playerBottom - tileTop;
            const overlapBottom = tileBottom - playerTop;

            // 找到最小重叠方向
            const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

            if (minOverlap === overlapLeft && this.velocityX > 0) {
                // 从左侧碰撞
                this.x = tileLeft - this.width;
                this.velocityX = 0;
            } else if (minOverlap === overlapRight && this.velocityX < 0) {
                // 从右侧碰撞
                this.x = tileRight;
                this.velocityX = 0;
            } else if (minOverlap === overlapTop && this.velocityY > 0) {
                // 从上方碰撞
                this.y = tileTop - this.height;
                this.velocityY = 0;
                this.onGround = true;
            } else if (minOverlap === overlapBottom && this.velocityY < 0) {
                // 从下方碰撞
                this.y = tileBottom;
                this.velocityY = 0;
            }
        }
    }

    updateStatus(deltaTime) {
        // 恢复能量
        if (this.energy < this.maxEnergy) {
            this.energy = Math.min(this.maxEnergy, this.energy + 20 * deltaTime);
        }

        // 检查生命值
        if (this.health <= 0) {
            this.die();
        }
    }

    updateAnimation(deltaTime) {
        this.animationTime += deltaTime;

        if (Math.abs(this.velocityX) > 0.1) {
            this.currentAnimation = 'walk';
        } else {
            this.currentAnimation = 'idle';
        }

        if (!this.onGround) {
            this.currentAnimation = 'jump';
        }
    }

    takeDamage(damage) {
        this.health -= damage;
        this.health = Math.max(0, this.health);
    }

    heal(amount) {
        this.health += amount;
        this.health = Math.min(this.maxHealth, this.health);
    }

    die() {
        this.game.gameOver.classList.remove('hidden');
        this.game.state = GameState.GAME_OVER;
        document.getElementById('deathReason').textContent = '你被击败了！';
    }

    respawn() {
        this.health = this.maxHealth;
        this.energy = this.maxEnergy;
        this.x = this.game.world.width / 2 * this.game.TILE_SIZE;
        this.y = this.game.findSpawnPoint(this.x);
        this.velocityX = 0;
        this.velocityY = 0;
    }

    render(ctx) {
        ctx.save();

        // 绘制玩家
        ctx.fillStyle = '#FF6B6B';
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // 绘制玩家细节
        // 头部
        ctx.fillStyle = '#FDBCB4';
        ctx.fillRect(this.x + 4, this.y + 4, this.width - 8, 12);

        // 眼睛
        ctx.fillStyle = '#000000';
        if (this.facing === 1) {
            ctx.fillRect(this.x + 12, this.y + 8, 3, 3);
        } else {
            ctx.fillRect(this.x + 9, this.y + 8, 3, 3);
        }

        // 身体
        ctx.fillStyle = '#4169E1';
        ctx.fillRect(this.x + 2, this.y + 16, this.width - 4, 20);

        // 腿
        ctx.fillStyle = '#000080';
        if (this.currentAnimation === 'walk') {
            const walkOffset = Math.sin(this.animationTime * 10) * 2;
            ctx.fillRect(this.x + 4, this.y + 36, 6, 12 + walkOffset);
            ctx.fillRect(this.x + 14, this.y + 36, 6, 12 - walkOffset);
        } else {
            ctx.fillRect(this.x + 4, this.y + 36, 6, 12);
            ctx.fillRect(this.x + 14, this.y + 36, 6, 12);
        }

        ctx.restore();
    }
}

// 背包类
class Inventory {
    constructor(game) {
        this.game = game;
        this.slots = [];
        this.selectedSlot = 0;
        this.maxSlots = 10;

        // 初始化物品栏
        for (let i = 0; i < this.maxSlots; i++) {
            this.slots.push({
                type: 0,
                count: 0
            });
        }

        // 背包格子
        this.backpackSlots = [];
        this.maxBackpackSlots = 60;

        for (let i = 0; i < this.maxBackpackSlots; i++) {
            this.backpackSlots.push({
                type: 0,
                count: 0
            });
        }

        this.createBackpackUI();
    }

    createBackpackUI() {
        const backpackGrid = document.querySelector('.backpack-grid');
        backpackGrid.innerHTML = '';

        for (let i = 0; i < this.maxBackpackSlots; i++) {
            const slot = document.createElement('div');
            slot.className = 'backpack-slot';
            slot.dataset.slot = i;

            slot.addEventListener('click', () => {
                this.handleBackpackClick(i);
            });

            backpackGrid.appendChild(slot);
        }
    }

    addInitialItems() {
        // 给玩家一些初始物品
        this.addItem(TileType.WOOD, 20);
        this.addItem(TileType.STONE, 30);
        this.addItem(TileType.DIRT, 50);
        this.addItem(TileType.GRASS, 20);
        this.addItem(TileType.SAND, 10);
    }

    addItem(itemType, count) {
        // 首先尝试堆叠到现有物品
        for (let slot of this.slots) {
            if (slot.type === itemType && slot.count < 99) {
                const canAdd = Math.min(count, 99 - slot.count);
                slot.count += canAdd;
                count -= canAdd;

                if (count <= 0) {
                    this.updateUI();
                    return true;
                }
            }
        }

        // 如果还有剩余，尝试添加到空格子
        for (let slot of this.slots) {
            if (slot.type === 0) {
                slot.type = itemType;
                slot.count = Math.min(count, 99);
                this.updateUI();
                return true;
            }
        }

        // 如果快捷栏满了，尝试添加到背包
        if (count > 0) {
            return this.addToBackpack(itemType, count);
        }

        return false;
    }

    addToBackpack(itemType, count) {
        for (let slot of this.backpackSlots) {
            if (slot.type === itemType && slot.count < 99) {
                const canAdd = Math.min(count, 99 - slot.count);
                slot.count += canAdd;
                count -= canAdd;

                if (count <= 0) {
                    this.updateBackpackUI();
                    return true;
                }
            }
        }

        for (let slot of this.backpackSlots) {
            if (slot.type === 0) {
                slot.type = itemType;
                slot.count = Math.min(count, 99);
                this.updateBackpackUI();
                return true;
            }
        }

        return false;
    }

    removeItem(itemType, count) {
        // 首先从快捷栏移除
        for (let slot of this.slots) {
            if (slot.type === itemType) {
                const canRemove = Math.min(count, slot.count);
                slot.count -= canRemove;
                count -= canRemove;

                if (slot.count <= 0) {
                    slot.type = 0;
                    slot.count = 0;
                }

                if (count <= 0) {
                    this.updateUI();
                    return true;
                }
            }
        }

        // 如果快捷栏不够，从背包移除
        if (count > 0) {
            for (let slot of this.backpackSlots) {
                if (slot.type === itemType) {
                    const canRemove = Math.min(count, slot.count);
                    slot.count -= canRemove;
                    count -= canRemove;

                    if (slot.count <= 0) {
                        slot.type = 0;
                        slot.count = 0;
                    }

                    if (count <= 0) {
                        this.updateUI();
                        this.updateBackpackUI();
                        return true;
                    }
                }
            }
        }

        return false;
    }

    selectSlot(slotIndex) {
        if (slotIndex >= 0 && slotIndex < this.maxSlots) {
            this.selectedSlot = slotIndex;
            this.updateUI();
        }
    }

    getSelectedItem() {
        return this.slots[this.selectedSlot];
    }

    handleBackpackClick(slotIndex) {
        const slot = this.backpackSlots[slotIndex];
        const selectedSlot = this.slots[this.selectedSlot];

        // 交换物品
        const tempType = selectedSlot.type;
        const tempCount = selectedSlot.count;

        selectedSlot.type = slot.type;
        selectedSlot.count = slot.count;

        slot.type = tempType;
        slot.count = tempCount;

        this.updateUI();
        this.updateBackpackUI();
    }

    updateUI() {
        const inventorySlots = document.querySelectorAll('.inventory-slot');

        inventorySlots.forEach((slotElement, index) => {
            const slot = this.slots[index];
            const itemIcon = slotElement.querySelector('.item-icon');
            const itemCount = slotElement.querySelector('.item-count');

            // 更新选中状态
            slotElement.classList.toggle('active', index === this.selectedSlot);

            // 更新物品显示
            if (slot.type > 0) {
                const properties = TileProperties[slot.type];
                itemIcon.textContent = this.getItemIcon(slot.type);
                itemIcon.style.color = properties.color;
                itemCount.textContent = slot.count > 1 ? slot.count : '';
            } else {
                itemIcon.textContent = '';
                itemCount.textContent = '';
            }
        });
    }

    updateBackpackUI() {
        const backpackSlots = document.querySelectorAll('.backpack-slot');

        backpackSlots.forEach((slotElement, index) => {
            const slot = this.backpackSlots[index];

            if (slot.type > 0) {
                const properties = TileProperties[slot.type];
                slotElement.textContent = this.getItemIcon(slot.type);
                slotElement.style.color = properties.color;
                slotElement.title = `${properties.name} x${slot.count}`;

                if (slot.count > 1) {
                    slotElement.innerHTML += `<span class="item-count">${slot.count}</span>`;
                }
            } else {
                slotElement.textContent = '';
                slotElement.title = '';
            }
        });
    }

    getItemIcon(itemType) {
        const icons = {
            [TileType.DIRT]: '█',
            [TileType.GRASS]: '▓',
            [TileType.STONE]: '▀',
            [TileType.WOOD]: '▒',
            [TileType.LEAVES]: '░',
            [TileType.SAND]: '▓',
            [TileType.WATER]: '≈',
            [TileType.COAL_ORE]: '◆',
            [TileType.IRON_ORE]: '●',
            [TileType.GOLD_ORE]: '★'
        };

        return icons[itemType] || '?';
    }
}

// 敌人基类
class Enemy {
    constructor(x, y, game) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 32;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.health = 50;
        this.maxHealth = 50;
        this.damage = 10;
        this.moveSpeed = 1;
        this.facing = 1;
        this.animationTime = 0;
        this.attackCooldown = 0;
    }

    update(deltaTime) {
        this.updateAI(deltaTime);
        this.applyPhysics(deltaTime);
        this.checkCollisions();
        this.updateTimers(deltaTime);
        this.checkPlayerCollision();
    }

    updateAI(deltaTime) {
        const player = this.game.player;
        const distanceToPlayer = Math.sqrt(
            Math.pow(player.x - this.x, 2) +
            Math.pow(player.y - this.y, 2)
        );

        if (distanceToPlayer < 200) {
            // 追踪玩家
            if (player.x < this.x) {
                this.velocityX = -this.moveSpeed;
                this.facing = -1;
            } else {
                this.velocityX = this.moveSpeed;
                this.facing = 1;
            }

            // 跳跃攻击
            if (distanceToPlayer < 50 && this.onGround && Math.random() < 0.02) {
                this.velocityY = -10;
            }
        } else {
            // 随机移动
            if (Math.random() < 0.02) {
                this.velocityX = (Math.random() - 0.5) * 2;
                this.facing = this.velocityX > 0 ? 1 : -1;
            } else {
                this.velocityX *= 0.9;
            }
        }
    }

    applyPhysics(deltaTime) {
        // 应用重力
        if (!this.onGround) {
            this.velocityY += this.game.GRAVITY;
            this.velocityY = Math.min(this.velocityY, 20);
        }

        // 更新位置
        this.x += this.velocityX;
        this.y += this.velocityY;
    }

    checkCollisions() {
        const tileX = Math.floor(this.x / this.game.TILE_SIZE);
        const tileY = Math.floor(this.y / this.game.TILE_SIZE);
        const tileWidth = Math.ceil(this.width / this.game.TILE_SIZE);
        const tileHeight = Math.ceil(this.height / this.game.TILE_SIZE);

        this.onGround = false;

        for (let x = tileX; x <= tileX + tileWidth; x++) {
            for (let y = tileY; y <= tileY + tileHeight; y++) {
                const tile = this.game.world.getTile(x, y);
                const properties = TileProperties[tile];

                if (properties.solid) {
                    this.resolveTileCollision(x, y);
                }
            }
        }
    }

    resolveTileCollision(tileX, tileY) {
        const tileLeft = tileX * this.game.TILE_SIZE;
        const tileRight = tileLeft + this.game.TILE_SIZE;
        const tileTop = tileY * this.game.TILE_SIZE;
        const tileBottom = tileTop + this.game.TILE_SIZE;

        const enemyLeft = this.x;
        const enemyRight = this.x + this.width;
        const enemyTop = this.y;
        const enemyBottom = this.y + this.height;

        if (enemyRight > tileLeft && enemyLeft < tileRight &&
            enemyBottom > tileTop && enemyTop < tileBottom) {

            const overlapLeft = enemyRight - tileLeft;
            const overlapRight = tileRight - enemyLeft;
            const overlapTop = enemyBottom - tileTop;
            const overlapBottom = tileBottom - enemyTop;

            const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

            if (minOverlap === overlapLeft && this.velocityX > 0) {
                this.x = tileLeft - this.width;
                this.velocityX = 0;
            } else if (minOverlap === overlapRight && this.velocityX < 0) {
                this.x = tileRight;
                this.velocityX = 0;
            } else if (minOverlap === overlapTop && this.velocityY > 0) {
                this.y = tileTop - this.height;
                this.velocityY = 0;
                this.onGround = true;
            } else if (minOverlap === overlapBottom && this.velocityY < 0) {
                this.y = tileBottom;
                this.velocityY = 0;
            }
        }
    }

    checkPlayerCollision() {
        const player = this.game.player;

        if (this.x < player.x + player.width &&
            this.x + this.width > player.x &&
            this.y < player.y + player.height &&
            this.y + this.height > player.y) {

            if (this.attackCooldown <= 0) {
                player.takeDamage(this.damage);
                this.attackCooldown = 1;

                // 击退效果
                const knockbackX = player.x < this.x ? -5 : 5;
                player.velocityX = knockbackX;
                player.velocityY = -5;
            }
        }
    }

    updateTimers(deltaTime) {
        this.animationTime += deltaTime;
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
        }
    }

    takeDamage(damage) {
        this.health -= damage;
        this.health = Math.max(0, this.health);

        // 受伤粒子效果
        for (let i = 0; i < 5; i++) {
            this.game.particles.push(new Particle(
                this.x + this.width / 2,
                this.y + this.height / 2,
                '#FF0000'
            ));
        }
    }

    render(ctx) {
        // 子类实现具体渲染
    }
}

// 史莱姆敌人
class Slime extends Enemy {
    constructor(x, y, game) {
        super(x, y, game);
        this.width = 24;
        this.height = 24;
        this.health = 30;
        this.maxHealth = 30;
        this.damage = 5;
        this.moveSpeed = 2;
        this.jumpCooldown = 0;
        this.color = '#00FF00';
    }

    updateAI(deltaTime) {
        super.updateAI(deltaTime);

        // 史莱姆会定期跳跃
        if (this.onGround && this.jumpCooldown <= 0 && Math.random() < 0.05) {
            this.velocityY = -8;
            this.jumpCooldown = 1;
        }
    }

    updateTimers(deltaTime) {
        super.updateTimers(deltaTime);
        if (this.jumpCooldown > 0) {
            this.jumpCooldown -= deltaTime;
        }
    }

    render(ctx) {
        ctx.save();

        // 身体
        const squash = this.onGround ? 0.8 : 1.2;
        const stretch = this.onGround ? 1.2 : 0.8;

        ctx.fillStyle = this.color;
        ctx.fillRect(
            this.x,
            this.y + (1 - squash) * this.height / 2,
            this.width,
            this.height * squash
        );

        // 眼睛
        ctx.fillStyle = '#FFFFFF';
        const eyeY = this.y + this.height / 3;
        if (this.facing === 1) {
            ctx.fillRect(this.x + 14, eyeY, 4, 4);
        } else {
            ctx.fillRect(this.x + 6, eyeY, 4, 4);
        }

        ctx.fillStyle = '#000000';
        if (this.facing === 1) {
            ctx.fillRect(this.x + 15, eyeY + 1, 2, 2);
        } else {
            ctx.fillRect(this.x + 7, eyeY + 1, 2, 2);
        }

        ctx.restore();
    }
}

// 僵尸敌人
class Zombie extends Enemy {
    constructor(x, y, game) {
        super(x, y, game);
        this.width = 28;
        this.height = 40;
        this.health = 50;
        this.maxHealth = 50;
        this.damage = 15;
        this.moveSpeed = 1;
        this.color = '#8B4513';
    }

    render(ctx) {
        ctx.save();

        // 身体
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x + 4, this.y + 12, this.width - 8, this.height - 12);

        // 头部
        ctx.fillStyle = '#90EE90';
        ctx.fillRect(this.x + 6, this.y + 2, this.width - 12, 12);

        // 眼睛
        ctx.fillStyle = '#FF0000';
        if (this.facing === 1) {
            ctx.fillRect(this.x + 16, this.y + 6, 3, 3);
        } else {
            ctx.fillRect(this.x + 9, this.y + 6, 3, 3);
        }

        // 手臂
        ctx.fillStyle = this.color;
        const armSwing = Math.sin(this.animationTime * 5) * 5;
        ctx.fillRect(this.x - 2, this.y + 15 + armSwing, 4, 12);
        ctx.fillRect(this.x + this.width - 2, this.y + 15 - armSwing, 4, 12);

        // 腿
        const legSwing = Math.sin(this.animationTime * 8) * 3;
        ctx.fillRect(this.x + 6, this.y + this.height - 10, 5, 10 + legSwing);
        ctx.fillRect(this.x + 17, this.y + this.height - 10, 5, 10 - legSwing);

        ctx.restore();
    }
}

// 粒子效果类
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.velocityX = (Math.random() - 0.5) * 4;
        this.velocityY = (Math.random() - 0.5) * 4 - 2;
        this.color = color;
        this.life = 1;
        this.size = Math.random() * 4 + 2;
    }

    update(deltaTime) {
        this.x += this.velocityX;
        this.y += this.velocityY;
        this.velocityY += 0.2; // 重力
        this.life -= deltaTime * 2;
        this.size *= 0.98;
    }

    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.restore();
    }
}

// 游戏初始化
let game;

window.addEventListener('DOMContentLoaded', () => {
    game = new Game();
});