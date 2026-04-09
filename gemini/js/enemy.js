class Enemy {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = 32;
        this.height = 32;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.facingRight = true;
        this.dead = false;
        
        // 属性
        this.hp = 100;
        this.maxHp = 100;
        this.damage = 10;
        this.speed = 2;
        this.jumpForce = 8;
        
        // 简单的 AI 状态
        this.state = 'idle'; // idle, chase, attack
        this.target = null;
        this.knockback = { x: 0, y: 0 };
    }

    update(dt, world, player) {
        if (this.dead) return;

        // 简单的 AI：如果玩家在范围内，则追逐
        const dist = Math.sqrt(Math.pow(player.x - this.x, 2) + Math.pow(player.y - this.y, 2));
        
        // 击退效果衰减
        this.vx = this.knockback.x;
        this.vy += GRAVITY;
        this.knockback.x *= 0.8;
        
        if (Math.abs(this.knockback.x) < 0.1) this.knockback.x = 0;

        // 只有在没有受到强力击退时才移动
        if (Math.abs(this.knockback.x) < 1) {
            if (dist < 300) {
                if (player.x > this.x + 10) {
                    this.vx = this.speed;
                    this.facingRight = true;
                } else if (player.x < this.x - 10) {
                    this.vx = -this.speed;
                    this.facingRight = false;
                } else {
                    this.vx = 0;
                }

                // 遇到障碍物跳跃
                if (this.onGround && this.vx !== 0) {
                    // 检查前方是否有方块
                    const checkX = this.facingRight ? this.x + this.width + 5 : this.x - 5;
                    const checkY = this.y + this.height - 5; // 脚部高度
                    
                    // 简单的自动跳跃逻辑：如果前方有墙，跳
                    // 这里需要更精细的检测，暂时简化
                    const tileX = Math.floor(checkX / BLOCK_SIZE);
                    const tileY = Math.floor(checkY / BLOCK_SIZE);
                    if (world.getBlock(tileX, tileY) !== BLOCK.AIR) {
                         this.vy = -this.jumpForce;
                         this.onGround = false;
                    }
                }
            } else {
                this.vx = 0;
            }
        }

        // 物理碰撞
        this.handleCollisions(world);
    }

    handleCollisions(world) {
        this.onGround = false;

        // X 轴
        this.x += this.vx;
        let rect = this.getRect();
        let tiles = this.getOverlappingTiles(world, rect);
        
        for (let tile of tiles) {
            if (tile.solid) {
                if (this.vx > 0) this.x = tile.x * BLOCK_SIZE - this.width - 0.01;
                else if (this.vx < 0) this.x = tile.x * BLOCK_SIZE + BLOCK_SIZE + 0.01;
                this.vx = 0;
                break;
            }
        }

        // Y 轴
        this.y += this.vy;
        rect = this.getRect();
        tiles = this.getOverlappingTiles(world, rect);

        for (let tile of tiles) {
            if (tile.solid) {
                if (this.vy > 0) {
                    this.y = tile.y * BLOCK_SIZE - this.height - 0.01;
                    this.onGround = true;
                    this.vy = 0;
                } else if (this.vy < 0) {
                    this.y = tile.y * BLOCK_SIZE + BLOCK_SIZE + 0.01;
                    this.vy = 0;
                }
                break;
            }
        }
    }

    getRect() {
        return { x: this.x, y: this.y, w: this.width, h: this.height };
    }

    getOverlappingTiles(world, rect) {
        // 复用 Player 的逻辑，或者提取到 Utils
        // 这里简单复制一份以保持独立性，或者之后重构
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

    takeDamage(amount, fromX) {
        this.hp -= amount;
        // 击退
        const dir = this.x > fromX ? 1 : -1;
        this.knockback.x = dir * 5;
        this.vy = -3;
        this.onGround = false;

        if (this.hp <= 0) {
            this.dead = true;
        }
    }

    render(ctx, camX, camY) {
        if (this.dead) return;
        const drawX = this.x - camX;
        const drawY = this.y - camY;

        // 简单的史莱姆绘制
        ctx.fillStyle = this.type === 'slime' ? '#76ff03' : '#f44336';
        
        // 史莱姆跳跃时的挤压效果
        let h = this.height;
        let w = this.width;
        let yOff = 0;
        if (!this.onGround) {
            h = this.height * 1.1;
            w = this.width * 0.9;
            yOff = -2;
        } else {
            h = this.height * 0.9;
            w = this.width * 1.1;
            yOff = 2;
        }

        ctx.fillRect(drawX + (this.width - w)/2, drawY + (this.height - h) + yOff, w, h);
        
        // 血条
        const hpPercent = this.hp / this.maxHp;
        ctx.fillStyle = 'red';
        ctx.fillRect(drawX, drawY - 10, this.width, 4);
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(drawX, drawY - 10, this.width * hpPercent, 4);
    }
}
