from pathlib import Path

pairs = [
    ("ITEM_DEFS.healthPotion = { id: \"healthPotion\", name: \"草药药剂\", icon: \"🧪\" };", "ITEM_DEFS.healthPotion = { id: \"healthPotion\", name: \"Herbal Potion\", icon: \"P\" };"),
    ("{ id: \"clear\", name: \"晴朗\", skyTint", "{ id: \"clear\", name: \"Clear Skies\", skyTint"),
    ("{ id: \"rain\", name: \"小雨\", skyTint", "{ id: \"rain\", name: \"Light Rain\", skyTint"),
    ("{ id: \"storm\", name: \"暴风\", skyTint", "{ id: \"storm\", name: \"Stormfront\", skyTint"),
    ("let label = \"黎明\";", "let label = \"Dawn\";"),
    ("label = \"白昼\";", "label = \"Daytime\";"),
    ("label = \"黄昏\";", "label = \"Dusk\";"),
    ("label = \"夜晚\";", "label = \"Night\";"),
    ("label = \"凌晨\";", "label = \"Late Night\";"),
]

text = Path('game.js').read_text(encoding='utf-8')
for old, new in pairs:
    text = text.replace(old, new)

Path('game.js').write_text(text, encoding='utf-8')
