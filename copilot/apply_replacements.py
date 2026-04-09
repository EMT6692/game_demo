from pathlib import Path

replacements = {
    "// 4 分钟一个昼�?": "// 4-minute day cycle",
    "新的世界生成完成�?": "New world generated!",
    "欢迎回来，第  天的旅程继续！": "Welcome back! Day  continues.",
    "存档加载失败，重新生成世界�?": "Save load failed. Regenerating world.",
    "背包已满，物品掉落在地面�?": "Inventory full. Items dropped on the ground.",
    "合成  成功！": "Crafted  successfully!",
    "材料不足或需求未满足�?": "Missing materials or requirements.",
    "你死了，但精神永存�?": "You died, but your spirit endures.",
    "新的一天，�? 天。": "A new day dawns — Day .",
    "天气变化�?{state.weather.name}": "Weather changed to .",
    " 崩落成粉末。": " crumbled into dust.",
    "受到了怪物攻击�?": "You were hit by a monster!",
    "生命已满，暂不需要食物�?": "Health is full; no food needed." ,
    "你吃掉了苹果，恢�?15 生命�?": "You ate an apple and restored 15 health.",
    "药剂生效，感觉好多了�?": "Potion took effect. Feeling better!",
    "存档已清除，新的冒险开始！": "Save cleared. A new adventure begins!",
    "背包已展开，可点击切换物品�?": "Inventory open. Click to swap items.",
    "ITEM_DEFS.healthPotion = { id: \"healthPotion\", name: \"草药药剂\", icon: \"🧪\" };": "ITEM_DEFS.healthPotion = { id: \"healthPotion\", name: \"Herbal Potion\", icon: \"P\" };",
    "{ id: \"clear\", name: \"晴朗\", skyTint": "{ id: \"clear\", name: \"Clear Skies\", skyTint",
    "{ id: \"rain\", name: \"小雨\", skyTint": "{ id: \"rain\", name: \"Light Rain\", skyTint",
    "{ id: \"storm\", name: \"暴风\", skyTint": "{ id: \"storm\", name: \"Stormfront\", skyTint",
    "let label = \"黎明\";": "let label = \"Dawn\";",
    "label = \"白昼\";": "label = \"Daytime\";",
    "label = \"黄昏\";": "label = \"Dusk\";",
    "label = \"夜晚\";": "label = \"Night\";",
    "label = \"凌晨\";": "label = \"Late Night\";",
    "const item = ITEM_DEFS[slot.itemId] || { icon: \"�?": "const item = ITEM_DEFS[slot.itemId] || { icon: \"?\"",
    "slotEl.title = ${item.name} ×;": "slotEl.title = ${item.name} x;",
    "const reqText = Object.entries(recipe.requires).map(([id, qty]) => ${ITEM_DEFS[id]?.icon || \"�?}×).join(\"  \";": "const reqText = Object.entries(recipe.requires).map(([id, qty]) => ${ITEM_DEFS[id]?.icon || \"?\"} x).join(\"  \";",
    "ctx.fillText(ITEM_DEFS[drop.itemId]?.icon || \"�?": "ctx.fillText(ITEM_DEFS[drop.itemId]?.icon || \"?\"",
    "// 兼容旧版存档": "// Compatibility with older saves",
    "// \\u934f\\u714e\\ue190\\u93c3\\u0445\\u5897\\u93c8?": "// Compatibility shim for legacy inventories"
}

text = Path('game.js').read_text(encoding='utf-8')
for old, new in replacements.items():
    text = text.replace(old, new)

# Replace multiplication symbol × globally with x for safety
text = text.replace('×', 'x')

Path('game.js').write_text(text, encoding='utf-8')
