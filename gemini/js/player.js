class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = PLAYER_WIDTH;
        this.height = PLAYER_HEIGHT;
        
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.facingRight = true;

        // 简单的背包数据：[blockId, count]
        this.inventory = new Array(INVENTORY_SIZE).fill(null).map(() => ({ id: BLOCK.AIR, count: 0 }));
        this.selectedSlot = 0;

        // 给背包一些初始工具或物品（可选）
        this.inventory[0] = { id: BLOCK.DIRT, count: 10 };
        this.inventory[1] = { id: BLOCK.WOOD_SWORD, count: 1 };

        // 战斗属性
        this.hp = PLAYER_MAX_HP;
        this.maxHp = PLAYER_MAX_HP;
        this.invincibleTimer = 0;
        this.attackCooldown = 0;
        this.attackTimer = 0; // 用于攻击动画
    }

    update(dt, world, keys) {
        // 冷却时间更新
        if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
        if (this.attackCooldown > 0) this.attackCooldown -= dt;
        if (this.attackTimer > 0) this.attackTimer -= dt;

        // 1. 处理输入

        if (keys['a'] || keys['arrowleft']) {
            this.vx = -MOVE_SPEED;
            this.facingRight = false;
        } else if (keys['d'] || keys['arrowright']) {
            this.vx = MOVE_SPEED;
            this.facingRight = true;
        } else {
            this.vx = 0;
        }

        if ((keys['w'] || keys['arrowup'] || keys[' ']) && this.onGround) {
            this.vy = -JUMP_FORCE;
            this.onGround = false;
        }

        // 2. 应用重力
        this.vy += GRAVITY;
        if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

        // 3. 物理移动与碰撞检测
        this.handleCollisions(world);
    }

    handleCollisions(world) {
        this.onGround = false;

        // --- X 轴移动 ---
        this.x += this.vx;
        // 检查碰撞
        let playerRect = this.getRect();
        let tiles = this.getOverlappingTiles(world, playerRect);
        
        for (let tile of tiles) {
            if (tile.solid) {
                if (this.vx > 0) {
                    // 向右撞墙
                    this.x = tile.x * BLOCK_SIZE - this.width - 0.01;
                } else if (this.vx < 0) {
                    // 向左撞墙
                    this.x = tile.x * BLOCK_SIZE + BLOCK_SIZE + 0.01;
                }
                this.vx = 0;
                break; // 只处理第一个碰撞即可（简化）
            }
        }

        // --- Y 轴移动 ---
        this.y += this.vy;
        playerRect = this.getRect();
        tiles = this.getOverlappingTiles(world, playerRect);

        for (let tile of tiles) {
            if (tile.solid) {
                if (this.vy > 0) {
                    // 落地
                    this.y = tile.y * BLOCK_SIZE - this.height - 0.01;
                    this.onGround = true;
                    this.vy = 0;
                } else if (this.vy < 0) {
                    // 顶头
                    this.y = tile.y * BLOCK_SIZE + BLOCK_SIZE + 0.01;
                    this.vy = 0;
                }
                break;
            }
        }

        // --- 边界检查 ---
        if (this.x < 0) this.x = 0;
        if (this.x > WORLD_WIDTH * BLOCK_SIZE - this.width) this.x = WORLD_WIDTH * BLOCK_SIZE - this.width;
        // 掉出世界底部（简单的重生逻辑）
        if (this.y > WORLD_HEIGHT * BLOCK_SIZE) {
            this.y = 0;
            this.vy = 0;
        }
    }

    // 获取玩家当前 AABB
    getRect() {
        return { x: this.x, y: this.y, w: this.width, h: this.height };
    }

    // 获取与玩家 AABB 重叠的所有方块坐标
    getOverlappingTiles(world, rect) {
        const startX = Math.floor(rect.x / BLOCK_SIZE);
        const endX = Math.floor((rect.x + rect.w) / BLOCK_SIZE);
        const startY = Math.floor(rect.y / BLOCK_SIZE);
        const endY = Math.floor((rect.y + rect.h) / BLOCK_SIZE);

        const tiles = [];
        for (let y = startY; y <= endY; y++) {
            for (let x = startX; x <= endX; x++) {
                const blockId = world.getBlock(x, y);
                if (blockId !== BLOCK.AIR) {
                    const prop = BLOCK_PROPS[blockId];
                    if (prop && prop.solid) {
                        tiles.push({ x, y, id: blockId, solid: true });
                    }
                }
            }
        }
        return tiles;
    }

    render(ctx, camX, camY) {
        const drawX = this.x - camX;
        const drawY = this.y - camY;

        // 绘制玩家
        ctx.save(); // 保存状态以便处理闪烁和旋转

        // 受伤闪烁
        if (this.invincibleTimer > 0 && Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        ctx.fillStyle = '#e91e63'; // 身体颜色
        ctx.fillRect(drawX, drawY, this.width, this.height);

        // 眼睛（指示方向）
        ctx.fillStyle = 'white';
        const eyeOffset = this.facingRight ? 12 : 4;
        ctx.fillRect(drawX + eyeOffset, drawY + 8, 4, 4);
        
        // 选中物品（手上拿的东西）
        const selectedItem = this.inventory[this.selectedSlot];
        if (selectedItem && selectedItem.id !== BLOCK.AIR && selectedItem.count > 0) {
            const prop = BLOCK_PROPS[selectedItem.id];
            if (prop) {
                ctx.fillStyle = prop.color;
                let handX = this.facingRight ? drawX + this.width - 5 : drawX - 5;
                let handY = drawY + 20;
                
                // 简单的攻击动画 (挥动)
                if (this.attackTimer > 0) {
                    ctx.translate(handX + 5, handY + 5);
                    const angle = this.facingRight ? Math.PI / 4 : -Math.PI / 4;
                    const swing = this.facingRight ? -Math.PI / 2 * (this.attackTimer / 0.2) : Math.PI / 2 * (this.attackTimer / 0.2);
                    ctx.rotate(angle + swing);
                    ctx.fillRect(-5, -5, 10, 24); // 剑身长一点
                } else {
                    ctx.fillRect(handX, handY, 10, 10);
                }
            }
        }
        
        ctx.restore();
    }

    takeDamage(amount) {
        if (this.invincibleTimer > 0) return;
        
        this.hp -= amount;
        this.invincibleTimer = INVINCIBLE_TIME;
        
        // 简单的击退
        this.vy = -5;
        
        if (this.hp < 0) this.hp = 0;
        
        // 更新 UI (这里最好通过事件或回调，但为了简单直接操作 DOM 或者在 Game loop 中更新)
        // 暂时在 Game loop 中统一更新 UI
    }

    heal(amount) {
        this.hp += amount;
        if (this.hp > this.maxHp) this.hp = this.maxHp;
    }
}
