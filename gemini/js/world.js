class World {
    constructor() {
        this.width = WORLD_WIDTH;
        this.height = WORLD_HEIGHT;
        // 使用一维数组存储地图数据，索引 = y * width + x
        this.tiles = new Uint8Array(this.width * this.height);
        this.noise = new SimpleNoise(Math.random());
        
        this.enemies = []; // 敌人列表
        
        // 纹理缓存
        this.textures = {};
        this.initTextures();

        // 生成世界
        this.generate();
    }

    initTextures() {
        // 为每种方块生成纹理
        for (let key in BLOCK_PROPS) {
            const id = parseInt(key);
            const prop = BLOCK_PROPS[id];
            if (prop.type === 'block' || prop.solid) {
                let textureType = 'noise';
                if (prop.name.includes('Wood')) textureType = 'wood';
                else if (prop.name.includes('Brick')) textureType = 'brick';
                else if (prop.name.includes('Leaves')) textureType = 'leaves';
                else if (prop.name.includes('Stone')) textureType = 'stone';
                else if (prop.name.includes('Dirt')) textureType = 'dirt';
                
                this.textures[id] = Utils.generateTexture(prop.color, textureType);
            }
        }
    }

    getIndex(x, y) {
        return y * this.width + x;
    }

    isValid(x, y) {
        return x >= 0 && x < this.width && y >= 0 && y < this.height;
    }

    getBlock(x, y) {
        if (!this.isValid(x, y)) return BLOCK.AIR;
        return this.tiles[this.getIndex(x, y)];
    }

    setBlock(x, y, id) {
        if (this.isValid(x, y)) {
            this.tiles[this.getIndex(x, y)] = id;
        }
    }

    generate() {
        const baseHeight = this.height / 2; // 地面基准高度

        // 1. 生成地形轮廓
        for (let x = 0; x < this.width; x++) {
            // 获取该列的地面高度
            // noise.get 返回的值大致在 -17 到 17 之间
            const h = Math.floor(baseHeight + this.noise.get(x));
            
            for (let y = 0; y < this.height; y++) {
                let blockId = BLOCK.AIR;

                if (y > h) {
                    // 地下
                    const depth = y - h;

                    if (depth < 4) {
                        // 表层是泥土
                        blockId = BLOCK.DIRT;
                        // 如果是第一层，且上方是空气（虽然这里是按列生成的，但大致如此），则是草地
                        if (depth === 1) blockId = BLOCK.GRASS; 
                    } else {
                        // 深层是石头
                        blockId = BLOCK.STONE;

                        // 矿石生成 (简单的概率分布)
                        if (Math.random() < 0.05) blockId = BLOCK.COAL;
                        else if (depth > 10 && Math.random() < 0.03) blockId = BLOCK.IRON;
                        else if (depth > 30 && Math.random() < 0.01) blockId = BLOCK.GOLD;
                    }
                } else if (y === this.height - 1) {
                     // 世界最底部基岩
                     blockId = BLOCK.BEDROCK;
                }

                this.setBlock(x, y, blockId);
            }

            // 2. 简单的植被生成 (树木)
            // 如果当前方块是草地，且上方有空间
            const groundY = h + 1;
            if (this.getBlock(x, groundY) === BLOCK.GRASS) {
                // 3% 概率生成树
                if (Math.random() < 0.03 && x > 2 && x < this.width - 2) {
                    this.generateTree(x, groundY - 1);
                }
            }
        }
    }

    generateTree(rootX, rootY) {
        const height = 4 + Math.floor(Math.random() * 3); // 树干高度 4-6

        // 树干
        for (let i = 0; i < height; i++) {
            this.setBlock(rootX, rootY - i, BLOCK.WOOD);
        }

        // 树叶 (简单的圆形或方形)
        const leafCenterY = rootY - height;
        for (let lx = rootX - 2; lx <= rootX + 2; lx++) {
            for (let ly = leafCenterY - 2; ly <= leafCenterY + 1; ly++) {
                // 简单的距离判断，做成圆形树冠
                if (Math.abs(lx - rootX) + Math.abs(ly - leafCenterY) <= 3) {
                    // 不要覆盖树干
                    if (this.getBlock(lx, ly) === BLOCK.AIR) {
                        this.setBlock(lx, ly, BLOCK.LEAVES);
                    }
                }
            }
        }
    }

    // 渲染视野内的世界
    render(ctx, camX, camY, screenW, screenH) {
        // 计算可见范围（单位：Tile）
        const startCol = Math.floor(camX / BLOCK_SIZE);
        const endCol = startCol + (screenW / BLOCK_SIZE) + 1;
        const startRow = Math.floor(camY / BLOCK_SIZE);
        const endRow = startRow + (screenH / BLOCK_SIZE) + 1;

        // 遍历可见区域
        for (let x = startCol; x <= endCol; x++) {
            for (let y = startRow; y <= endRow; y++) {
                const block = this.getBlock(x, y);
                
                if (block !== BLOCK.AIR) {
                    const prop = BLOCK_PROPS[block];
                    if (prop) {
                        // 计算屏幕坐标
                        const drawX = Math.floor(x * BLOCK_SIZE - camX);
                        const drawY = Math.floor(y * BLOCK_SIZE - camY);

                        // 使用纹理绘制
                        if (this.textures[block]) {
                            ctx.drawImage(this.textures[block], drawX, drawY, BLOCK_SIZE, BLOCK_SIZE);
                        } else {
                            ctx.fillStyle = prop.color;
                            ctx.fillRect(drawX, drawY, BLOCK_SIZE, BLOCK_SIZE);
                        }

                        // 简单的光照/阴影 (基于深度)
                        // 检查上方是否有方块
                        if (y > 0 && this.getBlock(x, y - 1) !== BLOCK.AIR) {
                            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                            ctx.fillRect(drawX, drawY, BLOCK_SIZE, BLOCK_SIZE);
                        }
                    }
                }

            }
        }
    }

    updateEnemies(dt, player) {
        // 简单的生成逻辑：如果敌人太少，随机生成
        if (this.enemies.length < 5) {
            // 在玩家附近随机位置生成
            const spawnX = player.x + (Math.random() - 0.5) * 1000;
            // 找地面
            const tileX = Math.floor(spawnX / BLOCK_SIZE);
            if (tileX > 0 && tileX < this.width) {
                for (let y = 0; y < this.height; y++) {
                    if (this.getBlock(tileX, y) !== BLOCK.AIR) {
                        const spawnY = (y - 2) * BLOCK_SIZE;
                        this.spawnEnemy(spawnX, spawnY, 'slime');
                        break;
                    }
                }
            }
        }

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(dt, this, player);
            
            // 检查与玩家的碰撞（造成伤害）
            if (!enemy.dead && Utils.checkCollision(enemy.getRect(), player.getRect())) {
                player.takeDamage(enemy.damage);
                // 简单的反弹
                const dir = player.x > enemy.x ? 1 : -1;
                player.vx = dir * 5;
            }

            if (enemy.dead) {
                this.enemies.splice(i, 1);
            }
        }
    }

    spawnEnemy(x, y, type) {
        this.enemies.push(new Enemy(x, y, type));
    }

    renderEnemies(ctx, camX, camY) {
        for (let enemy of this.enemies) {
            enemy.render(ctx, camX, camY);
        }
    }
}
