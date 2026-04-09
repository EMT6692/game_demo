// 游戏配置常量

// 渲染与尺寸
const BLOCK_SIZE = 32;
const CHUNK_WIDTH = 16;
const WORLD_WIDTH_CHUNKS = 16; 
const WORLD_WIDTH = WORLD_WIDTH_CHUNKS * CHUNK_WIDTH;
const WORLD_HEIGHT = 128; 

// 物理
const GRAVITY = 0.5;
const MAX_FALL_SPEED = 12;
const JUMP_FORCE = 10;
const MOVE_SPEED = 4;
const PLAYER_WIDTH = 20;
const PLAYER_HEIGHT = 56; 

// 游戏逻辑
const PLAYER_MAX_HP = 100;
const INVINCIBLE_TIME = 0.5; // 受伤无敌时间(秒)
const DAY_DURATION = 600; // 一天的长度(秒)

// 物品/方块 ID 定义
const BLOCK = {
    AIR: 0,
    DIRT: 1,
    GRASS: 2,
    STONE: 3,
    WOOD: 4,
    LEAVES: 5,
    COAL: 6,
    IRON: 7,
    GOLD: 8,
    BEDROCK: 99,
    
    // 新增制造物品
    PLANK: 10,
    BRICK: 11,
    WORKBENCH: 12,
    
    // 物品（非方块）通常给个大点的 ID 或者通过属性区分
    // 这里为了简单，混合使用，但渲染时做区分
    WOOD_SWORD: 100,
    STONE_SWORD: 101,
    SLIME_BALL: 102
};

// 方块/物品属性
const ITEM_PROPS = {
    [BLOCK.AIR]:    { name: 'Air', type: 'air' },
    [BLOCK.DIRT]:   { color: '#5d4037', type: 'block', name: 'Dirt', solid: true },
    [BLOCK.GRASS]:  { color: '#388e3c', type: 'block', name: 'Grass', solid: true },
    [BLOCK.STONE]:  { color: '#757575', type: 'block', name: 'Stone', solid: true },
    [BLOCK.WOOD]:   { color: '#795548', type: 'block', name: 'Wood', solid: true },
    [BLOCK.LEAVES]: { color: '#4caf50', type: 'block', name: 'Leaves', transparent: true, solid: true },
    [BLOCK.COAL]:   { color: '#212121', type: 'block', name: 'Coal Ore', solid: true },
    [BLOCK.IRON]:   { color: '#d7ccc8', type: 'block', name: 'Iron Ore', solid: true },
    [BLOCK.GOLD]:   { color: '#ffecb3', type: 'block', name: 'Gold Ore', solid: true },
    [BLOCK.BEDROCK]:{ color: '#000000', type: 'block', name: 'Bedrock', unbreakable: true, solid: true },
    
    // 新增
    [BLOCK.PLANK]:  { color: '#d7a86f', type: 'block', name: 'Wood Plank', solid: true },
    [BLOCK.BRICK]:  { color: '#616161', type: 'block', name: 'Stone Brick', solid: true },
    [BLOCK.WORKBENCH]: { color: '#8d6e63', type: 'block', name: 'Workbench', solid: true },
    
    // 物品与工具
    [BLOCK.WOOD_SWORD]: { 
        color: '#8d6e63', type: 'tool', name: 'Wood Sword', 
        damage: 10, cooldown: 0.4, range: 60 
    },
    [BLOCK.STONE_SWORD]: { 
        color: '#9e9e9e', type: 'tool', name: 'Stone Sword', 
        damage: 20, cooldown: 0.4, range: 60 
    },
    [BLOCK.SLIME_BALL]: { color: '#76ff03', type: 'item', name: 'Slime Ball' }
};


// 为了兼容旧代码，保留 BLOCK_PROPS 引用
const BLOCK_PROPS = ITEM_PROPS;

// 合成配方
// out: {id, count}, in: [{id, count}]
const RECIPES = [
    {
        out: { id: BLOCK.PLANK, count: 4 },
        in: [{ id: BLOCK.WOOD, count: 1 }]
    },
    {
        out: { id: BLOCK.WORKBENCH, count: 1 },
        in: [{ id: BLOCK.PLANK, count: 4 }]
    },
    {
        out: { id: BLOCK.BRICK, count: 4 },
        in: [{ id: BLOCK.STONE, count: 1 }]
    },
    {
        out: { id: BLOCK.WOOD_SWORD, count: 1 },
        in: [{ id: BLOCK.PLANK, count: 2 }, { id: BLOCK.WOOD, count: 1 }]
    },
    {
        out: { id: BLOCK.STONE_SWORD, count: 1 },
        in: [{ id: BLOCK.BRICK, count: 2 }, { id: BLOCK.WOOD, count: 1 }]
    }
];

// 背包初始配置
const INVENTORY_SIZE = 9;
