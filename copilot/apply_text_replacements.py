from pathlib import Path

pairs = [
    ("addMessage(\"新的世界生成完成�?);", "addMessage(\"New world generated!\");"),
    ("addMessage(欢迎回来，第  天的旅程继续！);", "addMessage(Welcome back! Day  continues.);"),
    ("addMessage(\"存档加载失败，重新生成世界�?);", "addMessage(\"Save load failed. Regenerating world.\");"),
    ("addMessage(\"背包已满，物品掉落在地面�?, \"warn\");", "addMessage(\"Inventory full. Items dropped on the ground.\", \"warn\");"),
    ("addMessage(合成  成功！);", "addMessage(Crafted  successfully!);") ,
    ("addMessage(\"材料不足或需求未满足�?, \"warn\");", "addMessage(\"Missing materials or requirements.\", \"warn\");"),
    ("addMessage(\"你死了，但精神永存�?, \"warn\");", "addMessage(\"You died, but your spirit endures.\", \"warn\");"),
    ("addMessage(新的一天，�? 天。);", "addMessage(A new day dawns — Day .);") ,
    ("addMessage(天气变化�?{state.weather.name});", "addMessage(Weather changed to .);") ,
    ("else addMessage(${tile.name} 崩落成粉末。, \"warn\");", "else addMessage(${tile.name} crumbled into dust., \"warn\");"),
    ("addMessage(\"受到了怪物攻击�?, \"warn\");", "addMessage(\"You were hit by a monster!\", \"warn\");"),
    ("addMessage(\"生命已满，暂不需要食物�?, \"warn\");", "addMessage(\"Health is full; no food needed.\", \"warn\");"),
    ("addMessage(\"你吃掉了苹果，恢�?15 生命�?);", "addMessage(\"You ate an apple and restored 15 health.\");"),
    ("addMessage(\"药剂生效，感觉好多了�?);", "addMessage(\"Potion took effect. Feeling better!\");"),
    ("addMessage(\"存档已清除，新的冒险开始！\");", "addMessage(\"Save cleared. A new adventure begins!\");"),
    ("addMessage(\"背包已展开，可点击切换物品�?, \"info\");", "addMessage(\"Inventory open. Click to swap items.\", \"info\");"),
    ("// 兼容旧版�?", "// Compatibility with older saves"),
    ("ITEM_DEFS.healthPotion = { id: \"healthPotion\", name: \"草药药剂\", icon: \"🧪\" };", "ITEM_DEFS.healthPotion = { id: \"healthPotion\", name: \"Herbal Potion\", icon: \"P\" };"),
    ("{ id: \"clear\", name: \"晴朗\", skyTint", "{ id: \"clear\", name: \"Clear Skies\", skyTint"),
    ("{ id: \"rain\", name: \"小雨\", skyTint", "{ id: \"rain\", name: \"Light Rain\", skyTint"),
    ("{ id: \"storm\", name: \"暴风\", skyTint", "{ id: \"storm\", name: \"Stormfront\", skyTint"),
    ("let label = \"黎明\";", "let label = \"Dawn\";"),
    ("label = \"白昼\";", "label = \"Daytime\";"),
    ("label = \"黄昏\";", "label = \"Dusk\";"),
    ("label = \"夜晚\";", "label = \"Night\";"),
    ("label = \"凌晨\";", "label = \"Late Night\";"),
    ("const item = ITEM_DEFS[slot.itemId] || { icon: \"�?", "const item = ITEM_DEFS[slot.itemId] || { icon: \"?\""),
    ("slotEl.title = ${item.name} ×;", "slotEl.title = ${item.name} x;"),
    ("const reqText = Object.entries(recipe.requires).map(([id, qty]) => ${ITEM_DEFS[id]?.icon || \"�?}×).join(\"  \";", "const reqText = Object.entries(recipe.requires).map(([id, qty]) => ${ITEM_DEFS[id]?.icon || \"?\"} x).join(\"  \";") ,
    ("ctx.fillText(ITEM_DEFS[drop.itemId]?.icon || \"�?", "ctx.fillText(ITEM_DEFS[drop.itemId]?.icon || \"?\"")
]

text = Path('game.js').read_text(encoding='utf-8')
for old, new in pairs:
    text = text.replace(old, new)

text = text.replace('×', 'x')

Path('game.js').write_text(text, encoding='utf-8')
