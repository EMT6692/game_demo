class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        
        // 调整 Canvas 尺寸
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // 输入状态
        this.keys = {};
        this.mouse = { x: 0, y: 0, left: false, right: false };

        // 游戏对象
        this.world = new World();
        // 将玩家放置在世界中间的地面上
        const startX = (WORLD_WIDTH * BLOCK_SIZE) / 2;
        let startY = 0;
        // 寻找地面
        for (let y = 0; y < WORLD_HEIGHT; y++) {
            if (this.world.getBlock(Math.floor(startX / BLOCK_SIZE), y) !== BLOCK.AIR) {
                startY = (y - 2) * BLOCK_SIZE;
                break;
            }
        }
        this.player = new Player(startX, startY);

        // 摄像机
        this.camX = 0;
        this.camY = 0;

        // UI 元素缓存
        this.debugInfo = document.getElementById('debug-info');
        this.inventoryBar = document.getElementById('inventory-bar');
        this.craftingMenu = document.getElementById('crafting-menu');
        this.recipeList = document.getElementById('recipe-list');
        this.hpBarFill = document.getElementById('hp-bar-fill');
        this.hpText = document.getElementById('hp-text');
        
        this.isCraftingOpen = false;
        this.initInventoryUI();

        // 绑定事件
        this.bindEvents();


        // 启动循环
        this.lastTime = 0;
        requestAnimationFrame((t) => this.loop(t));
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.ctx.imageSmoothingEnabled = false; // 像素风
    }

    bindEvents() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            // 数字键切换物品槽
            const num = parseInt(e.key);
            if (!isNaN(num) && num >= 1 && num <= 9) {
                this.player.selectedSlot = num - 1;
                this.updateInventoryUI();
            }

            // E 键打开/关闭制作菜单
            if (e.key.toLowerCase() === 'e') {
                this.toggleCrafting();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        this.canvas.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouse.left = true;
            if (e.button === 2) this.mouse.right = true;
            this.handleInteraction();
        });

        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.left = false;
            if (e.button === 2) this.mouse.right = false;
        });

        // 阻止右键菜单
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    initInventoryUI() {
        this.inventoryBar.innerHTML = '';
        for (let i = 0; i < INVENTORY_SIZE; i++) {
            const slot = document.createElement('div');
            slot.className = 'inv-slot';
            slot.dataset.index = i;
            slot.onclick = () => {
                this.player.selectedSlot = i;
                this.updateInventoryUI();
            };
            
            // 图标和数量
            const icon = document.createElement('div');
            icon.className = 'inv-block-icon';
            slot.appendChild(icon);

            const count = document.createElement('span');
            count.className = 'count';
            slot.appendChild(count);

            this.inventoryBar.appendChild(slot);
        }
        this.updateInventoryUI();
    }

    updateInventoryUI() {
        const slots = this.inventoryBar.children;
        for (let i = 0; i < slots.length; i++) {
            const slot = slots[i];
            const item = this.player.inventory[i];
            
            // 选中状态
            if (i === this.player.selectedSlot) slot.classList.add('active');
            else slot.classList.remove('active');

            // 更新内容
            const icon = slot.querySelector('.inv-block-icon');
            const count = slot.querySelector('.count');

            if (item.id !== BLOCK.AIR && item.count > 0) {
                const prop = BLOCK_PROPS[item.id];
                icon.style.backgroundColor = prop ? prop.color : 'transparent';
                count.textContent = item.count;
            } else {
                icon.style.backgroundColor = 'transparent';
                count.textContent = '';
            }
        }
    }

    toggleCrafting() {
        this.isCraftingOpen = !this.isCraftingOpen;
        if (this.isCraftingOpen) {
            this.craftingMenu.classList.remove('hidden');
            this.updateCraftingUI();
        } else {
            this.craftingMenu.classList.add('hidden');
        }
    }

    updateCraftingUI() {
        this.recipeList.innerHTML = '';
        
        RECIPES.forEach(recipe => {
            const canCraft = this.canCraft(recipe);
            const outProp = BLOCK_PROPS[recipe.out.id];
            
            const div = document.createElement('div');
            div.className = `recipe-item ${canCraft ? '' : 'disabled'}`;
            
            // 图标
            const icon = document.createElement('div');
            icon.className = 'recipe-icon';
            icon.style.backgroundColor = outProp.color;
            div.appendChild(icon);
            
            // 详情
            const details = document.createElement('div');
            details.className = 'recipe-details';
            
            const name = document.createElement('div');
            name.className = 'recipe-name';
            name.textContent = `${outProp.name} x${recipe.out.count}`;
            details.appendChild(name);
            
            const cost = document.createElement('div');
            cost.className = 'recipe-cost';
            const costText = recipe.in.map(ing => {
                const ingProp = BLOCK_PROPS[ing.id];
                const hasCount = this.countItem(ing.id);
                return `${ingProp.name}: ${hasCount}/${ing.count}`;
            }).join(', ');
            cost.textContent = costText;
            details.appendChild(cost);
            
            div.appendChild(details);
            
            div.onclick = () => {
                if (canCraft) {
                    this.craftItem(recipe);
                }
            };
            
            this.recipeList.appendChild(div);
        });
    }

    countItem(id) {
        let count = 0;
        for (let item of this.player.inventory) {
            if (item.id === id) count += item.count;
        }
        return count;
    }

    canCraft(recipe) {
        for (let ing of recipe.in) {
            if (this.countItem(ing.id) < ing.count) return false;
        }
        return true;
    }

    craftItem(recipe) {
        // 扣除材料
        for (let ing of recipe.in) {
            this.removeItem(ing.id, ing.count);
        }
        // 添加成品
        this.addToInventory(recipe.out.id, recipe.out.count); // 注意：这里需要修改 addToInventory 支持数量
        
        // 刷新 UI
        this.updateInventoryUI();
        this.updateCraftingUI();
    }

    removeItem(id, count) {
        for (let item of this.player.inventory) {
            if (item.id === id) {
                if (item.count >= count) {
                    item.count -= count;
                    count = 0;
                } else {
                    count -= item.count;
                    item.count = 0;
                    item.id = BLOCK.AIR;
                }
                if (count <= 0) break;
            }
        }
        // 清理空槽位
        for (let item of this.player.inventory) {
            if (item.count <= 0) item.id = BLOCK.AIR;
        }
    }

    handleInteraction() {
        // 计算鼠标在世界中的坐标
        const worldX = this.mouse.x + this.camX;
        const worldY = this.mouse.y + this.camY;

        const tileX = Math.floor(worldX / BLOCK_SIZE);
        const tileY = Math.floor(worldY / BLOCK_SIZE);

        // 距离检查 (玩家中心到点击点的距离)
        const playerCenterX = this.player.x + this.player.width / 2;
        const playerCenterY = this.player.y + this.player.height / 2;
        const dist = Math.sqrt(Math.pow(worldX - playerCenterX, 2) + Math.pow(worldY - playerCenterY, 2));

        if (dist > BLOCK_SIZE * 5) return; // 5格范围内

        if (this.mouse.left) {
            // 优先处理攻击
            const currentItem = this.player.inventory[this.player.selectedSlot];
            const itemProp = BLOCK_PROPS[currentItem.id];
            
            // 如果手持工具/武器，或者点击了远处的敌人，尝试攻击
            // 这里简化逻辑：左键总是尝试攻击范围内的敌人，如果没有敌人则尝试挖掘
            
            let attacked = false;
            if (itemProp && itemProp.type === 'tool') {
                if (this.player.attackCooldown <= 0) {
                    // 执行攻击逻辑
                    attacked = this.performAttack(itemProp);
                }
            }

            if (!attacked) {
                // 挖掘
                const blockId = this.world.getBlock(tileX, tileY);
                if (blockId !== BLOCK.AIR && blockId !== BLOCK.BEDROCK) {
                    this.world.setBlock(tileX, tileY, BLOCK.AIR);
                    this.addToInventory(blockId);
                    
                    // 简单的粒子效果
                    this.spawnParticles(tileX * BLOCK_SIZE + BLOCK_SIZE/2, tileY * BLOCK_SIZE + BLOCK_SIZE/2, BLOCK_PROPS[blockId].color);
                }
            }
        } else if (this.mouse.right) {

            // 放置
            const currentItem = this.player.inventory[this.player.selectedSlot];
            if (currentItem.id !== BLOCK.AIR && currentItem.count > 0) {
                // 不能放置在已有方块上，也不能放置在玩家身上
                const targetBlock = this.world.getBlock(tileX, tileY);
                if (targetBlock === BLOCK.AIR) {
                    // 碰撞检查：不能放置在玩家占据的格子里
                    const tileRect = { 
                        x: tileX * BLOCK_SIZE, 
                        y: tileY * BLOCK_SIZE, 
                        w: BLOCK_SIZE, 
                        h: BLOCK_SIZE 
                    };
                    const playerRect = this.player.getRect();
                    
                    if (!Utils.checkCollision(tileRect, playerRect)) {
                        this.world.setBlock(tileX, tileY, currentItem.id);
                        currentItem.count--;
                        if (currentItem.count <= 0) {
                            currentItem.id = BLOCK.AIR;
                        }
                        this.updateInventoryUI();
                    }
                }
            }
        }
    }

    addToInventory(blockId, amount = 1) {
        // 1. 尝试堆叠
        for (let item of this.player.inventory) {
            if (item.id === blockId && item.count < 64) {
                const space = 64 - item.count;
                const add = Math.min(space, amount);
                item.count += add;
                amount -= add;
                if (amount <= 0) {
                    this.updateInventoryUI();
                    return;
                }
            }
        }
        // 2. 寻找空槽
        if (amount > 0) {
            for (let item of this.player.inventory) {
                if (item.id === BLOCK.AIR || item.count === 0) {
                    item.id = blockId;
                    item.count = amount;
                    this.updateInventoryUI();
                    return;
                }
            }
        }
    }

    performAttack(weapon) {
        this.player.attackTimer = 0.2; // 动画时长
        this.player.attackCooldown = weapon.cooldown || 0.5;
        
        // 攻击判定框
        const range = weapon.range || 50;
        const attackRect = {
            x: this.player.facingRight ? this.player.x + this.player.width : this.player.x - range,
            y: this.player.y,
            w: range,
            h: this.player.height
        };
        
        let hit = false;
        // 检查所有敌人
        for (let enemy of this.world.enemies) {
            if (!enemy.dead && Utils.checkCollision(attackRect, enemy.getRect())) {
                enemy.takeDamage(weapon.damage || 5, this.player.x);
                this.spawnParticles(enemy.x + enemy.width/2, enemy.y + enemy.height/2, '#ff0000', 5);
                hit = true;
            }
        }
        return hit;
    }

    spawnParticles(x, y, color, count = 5) {
        // 简单的粒子系统接口，稍后实现
        if (!this.particles) this.particles = [];
        for(let i=0; i<count; i++) {
            this.particles.push({
                x: x, y: y,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                life: 1.0,
                color: color
            });
        }
    }

    updateParticles(dt) {
        if (!this.particles) return;
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += GRAVITY * 0.5; // 粒子重力
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
    }

    renderParticles() {
        if (!this.particles) return;
        for (let p of this.particles) {
            this.ctx.fillStyle = p.color;
            this.ctx.globalAlpha = p.life;
            this.ctx.fillRect(p.x, p.y, 4, 4);
        }
        this.ctx.globalAlpha = 1.0;
    }

    updatePlayerStatsUI() {
        const hpPercent = Math.max(0, this.player.hp / this.player.maxHp) * 100;
        this.hpBarFill.style.width = `${hpPercent}%`;
        this.hpText.textContent = `${Math.ceil(this.player.hp)}/${this.player.maxHp}`;
    }

    loop(timestamp) {
        const dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        // 限制最大 dt，防止切出切回时卡顿
        if (dt > 0.1) {
            requestAnimationFrame((t) => this.loop(t));
            return;
        }

        this.update(dt);
        this.render();

        // 持续交互（按住鼠标）
        // 简单的节流，防止瞬间挖穿地心
        if (this.mouse.left || this.mouse.right) {
             // 实际游戏中可能需要加一个 cooldown
             // 这里简单处理：每 10 帧允许一次交互，或者依赖点击事件
             // 为了简单体验，目前仅在点击时触发一次(handleInteraction在mousedown调用)
             // 如果想要按住连续挖掘，可以在这里调用 handleInteraction，但需要加计时器
        }

        // 更新调试信息
        this.debugInfo.textContent = `FPS: ${Math.floor(1/dt)} | Pos: (${Math.floor(this.player.x/BLOCK_SIZE)}, ${Math.floor(this.player.y/BLOCK_SIZE)})`;

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        this.player.update(dt, this.world, this.keys);

        // 摄像机跟随
        // 目标位置：玩家中心减去屏幕一半
        const targetCamX = this.player.x + this.player.width / 2 - this.width / 2;
        const targetCamY = this.player.y + this.player.height / 2 - this.height / 2;

        // 简单的平滑插值
        this.camX += (targetCamX - this.camX) * 0.1;
        this.camY += (targetCamY - this.camY) * 0.1;

        // 摄像机边界限制
        this.camX = Utils.clamp(this.camX, 0, WORLD_WIDTH * BLOCK_SIZE - this.width);
        this.camY = Utils.clamp(this.camY, 0, WORLD_HEIGHT * BLOCK_SIZE - this.height);

        // 粒子系统
        this.updateParticles(dt);

        // 敌人更新
        this.world.updateEnemies(dt, this.player);
        
        // 玩家状态更新 UI
        this.updatePlayerStatsUI();
    }

    render() {
        // 清空背景
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // 绘制背景视差
        this.renderBackground();

        // 绘制世界
        this.world.render(this.ctx, this.camX, this.camY, this.width, this.height);

        // 绘制敌人
        this.world.renderEnemies(this.ctx, this.camX, this.camY);

        // 绘制玩家
        this.player.render(this.ctx, this.camX, this.camY);
        
        // 绘制粒子
        this.renderParticles();
    }

    renderBackground() {
        // 简单的云层和远山
        // 远山
        this.ctx.fillStyle = '#b3e5fc'; // 浅蓝
        const mountainOffset = (this.camX * 0.1) % this.width;
        
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.height);
        for(let i=0; i<=this.width; i+=50) {
            const h = Math.sin((i + this.camX * 0.1) * 0.01) * 100 + 200;
            this.ctx.lineTo(i, this.height - h);
        }
        this.ctx.lineTo(this.width, this.height);
        this.ctx.fill();

        // 近山
        this.ctx.fillStyle = '#81d4fa'; // 深一点的蓝
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.height);
        for(let i=0; i<=this.width; i+=30) {
            const h = Math.sin((i + this.camX * 0.2) * 0.02) * 50 + 100;
            this.ctx.lineTo(i, this.height - h);
        }
        this.ctx.lineTo(this.width, this.height);
        this.ctx.fill();
        
        // 太阳/月亮
        this.ctx.fillStyle = '#fff176';
        this.ctx.beginPath();
        this.ctx.arc(this.width - 100, 100, 40, 0, Math.PI * 2);
        this.ctx.fill();
    }

    renderCursor() {
        const worldX = this.mouse.x + this.camX;
        const worldY = this.mouse.y + this.camY;
        const tileX = Math.floor(worldX / BLOCK_SIZE);
        const tileY = Math.floor(worldY / BLOCK_SIZE);

        // 检查距离
        const playerCenterX = this.player.x + this.player.width / 2;
        const playerCenterY = this.player.y + this.player.height / 2;
        const dist = Math.sqrt(Math.pow(worldX - playerCenterX, 2) + Math.pow(worldY - playerCenterY, 2));

        if (dist <= BLOCK_SIZE * 5) {
            const drawX = tileX * BLOCK_SIZE - this.camX;
            const drawY = tileY * BLOCK_SIZE - this.camY;
            
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(drawX, drawY, BLOCK_SIZE, BLOCK_SIZE);
        }
    }
}

// 启动游戏
window.onload = () => {
    new Game();
};
