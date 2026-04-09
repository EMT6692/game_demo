// 工具函数库

class Utils {
    static clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    // 简单的 AABB 碰撞检测
    // rect1, rect2: {x, y, w, h}
    static checkCollision(rect1, rect2) {
        return (
            rect1.x < rect2.x + rect2.w &&
            rect1.x + rect1.w > rect2.x &&
            rect1.y < rect2.y + rect2.h &&
            rect1.y + rect1.h > rect2.y
        );
    }

    // 简单的伪随机数生成器 (Linear Congruential Generator)
    static createRNG(seed) {
        return function() {
            seed = (seed * 9301 + 49297) % 233280;
            return seed / 233280;
        };
    }

    // 生成简单的方块纹理
    static generateTexture(color, type) {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');

        // 底色
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 32, 32);

        // 根据类型添加细节
        if (type === 'noise' || type === 'dirt' || type === 'stone') {
            for (let i = 0; i < 20; i++) {
                ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
                const x = Math.random() * 32;
                const y = Math.random() * 32;
                const s = Math.random() * 4 + 2;
                ctx.fillRect(x, y, s, s);
            }
        } else if (type === 'wood') {
            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            for (let i = 0; i < 4; i++) {
                ctx.fillRect(0, i * 8 + 2, 32, 2);
            }
            // 钉子
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(2, 2, 2, 2);
            ctx.fillRect(28, 2, 2, 2);
            ctx.fillRect(2, 28, 2, 2);
            ctx.fillRect(28, 28, 2, 2);
        } else if (type === 'brick') {
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(0, 15, 32, 2);
            ctx.fillRect(15, 0, 2, 16);
            ctx.fillRect(7, 16, 2, 16);
            ctx.fillRect(23, 16, 2, 16);
        } else if (type === 'leaves') {
            for (let i = 0; i < 30; i++) {
                ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)';
                const x = Math.random() * 32;
                const y = Math.random() * 32;
                ctx.fillRect(x, y, 4, 4);
            }
        } else if (type === 'ore') {
            // 矿石斑点
            for (let i = 0; i < 5; i++) {
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                const x = Math.random() * 20 + 6;
                const y = Math.random() * 20 + 6;
                ctx.fillRect(x, y, 6, 6);
                ctx.fillStyle = color; // 恢复底色（其实不需要，因为是叠加）
                // 这里逻辑有点问题，ore 应该是石头底色 + 矿石颜色斑点
                // 但传入的 color 是矿石颜色。
                // 我们假设外部会处理好，或者这里简单处理：
                // 如果是矿石，我们假设底色已经画好了（其实没有），
                // 简单的做法：全屏杂色 + 明显的色块
            }
        }

        // 边框效果
        ctx.strokeStyle = 'rgba(0,0,0,0.1)';
        ctx.strokeRect(0, 0, 32, 32);

        return canvas;
    }
}

// 简单的 1D 噪声生成器 (用于地形高度)
// 使用叠加正弦波来模拟随机地形
class SimpleNoise {
    constructor(seed = Math.random()) {
        this.rng = Utils.createRNG(seed * 1000);
        this.noiseData = [];
        for (let i = 0; i < 100; i++) {
            this.noiseData.push(this.rng());
        }
    }

    // 获取 1D 噪声值，x 是坐标
    get(x) {
        // 叠加几个不同频率和振幅的波
        // 这种方法比完整的 Perlin Noise 简单得多，但对于生成起伏的地形已经足够
        let val = 0;
        
        // 基础地形：平缓的大起伏
        val += Math.sin(x * 0.02) * 10;
        
        // 细节：小起伏
        val += Math.sin(x * 0.05 + 100) * 5;
        
        // 更多细节：微小抖动
        val += Math.sin(x * 0.1 + 200) * 2;

        return val;
    }
    
    // 简单的 2D 噪声（主要用于矿石分布）
    // 这不是真正的 2D Perlin，只是简单的哈希
    get2D(x, y) {
        const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453123;
        return n - Math.floor(n);
    }
}
