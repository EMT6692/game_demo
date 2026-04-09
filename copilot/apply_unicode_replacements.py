from pathlib import Path

unicode_replacements = {
    "// 4 \\u9352\\u55db\\u6313\\u6d93\\u20ac\\u6d93\\ue045\\u6a07\\u6fb6?": "// 4-minute day cycle",
    "\\u947d\\u590e\\u5d42\\u947d\\ue21a\\u588f": "Herbal Potion",
    "\\u9983\\u0418": "P",
    "\\u93c5\\u5b58\\u6e55": "Clear Skies",
    "\\u704f\\u5fdb\\u6d26": "Light Rain",
    "\\u93c6\\u64ae\\ue5d3": "Stormfront",
    "\\u93c2\\u626e\\u6b91\\u6d93\\u682b\\u666b\\u9422\\u71b8\\u579a\\u7039\\u5c7e\\u579a\\u951b?": "New world generated!",
    "\\u5a06\\u3223\\u7e4b\\u9365\\u70b4\\u6f75\\u951b\\u5c80\\ue0c7": "Welcome back! Day",
    "\\u6fb6\\u2543\\u6b91\\u93c3\\u546f\\u25bc\\u7f01\\u0445\\u753b\\u951b\\u4e63": "continues.",
    "\\u701b\\u6a3b\\u3002\\u9354\\u72ba\\u6d47\\u6fb6\\u8fab\\u89e6\\u951b\\u5c84\\u5678\\u93c2\\u626e\\u6553\\u93b4\\u612a\\u7b18\\u9423\\u5c7b\\u20ac?": "Save load failed. Regenerating world.",
    "\\u9473\\u5c7d\\u5bd8\\u5bb8\\u53c9\\u5f27\\u951b\\u5c80\\u58bf\\u935d\\u4f79\\u5e00\\u9480\\u85c9\\u6e6a\\u9366\\u4f34\\u6f70\\u9286?": "Inventory full. Items dropped on the ground.",
    "\\u935a\\u581f\\u579a": "Crafted",
    "\\u93b4\\u612c\\u59db\\u951b\\u4e63": "successfully!",
    "\\u93c9\\u612d\\u67a1\\u6d93\\u5d88\\u51bb\\u93b4\\u682d\\u6e36\\u59f9\\u509b\\u6e6d\\u5a4a\\xa4\\u51bb\\u9286?": "Missing materials or requirements.",
    "\\u6d63\\u72b3\\ue134\\u6d5c\\u55ed\\u7d1d\\u6d63\\u55d9\\u7c3f\\u7ec1\\u70b4\\u6848\\u701b\\u6a38\\u20ac?": "You died, but your spirit endures.",
    "\\u93c2\\u626e\\u6b91\\u6d93\\u20ac\\u6fb6\\u254b\\u7d1d\\u7ed7?": "A new day dawns — Day",
    "\\u6fb6\\u253f\\u20ac\\u4fd9": ".",
    "\\u6fb6\\u2542\\u76b5\\u9359\\u6a3a\\u5bf2\\u951b?": "Weather changed to",
    "\\u5b95\\u2544\\u60e4\\u93b4\\u612e\\u77c7\\u93c8\\ue0a0\\u20ac\\u4fd9": "crumbled into dust.",
    "\\u9359\\u6940\\u57cc\\u6d5c\\u55d8\\u20ac\\ue046\\u58bf\\u93c0\\u8bf2\\u56ae\\u951b?": "You were hit by a monster!",
    "\\u9422\\u71b7\\u61e1\\u5bb8\\u53c9\\u5f27\\u951b\\u5c7e\\u6b8f\\u6d93\\u5d89\\u6e36\\u7455\\u4f80\\ue5e4\\u9417\\u253f\\u20ac?": "Health is full; no food needed.",
    "\\u6d63\\u72b2\\u6086\\u93ba\\u5909\\u7c21\\u947b\\u89c4\\u7049\\u951b\\u5c7e\\u4eee\\u6fb6?15 \\u9422\\u71b7\\u61e1\\u9286?": "You ate an apple and restored 15 health.",
    "\\u947d\\ue21a\\u588f\\u9422\\u71b8\\u6665\\u951b\\u5c7e\\u5285\\u7459\\u590a\\u30bd\\u6fb6\\u6c2b\\u7c21\\u9286?": "Potion took effect. Feeling better!",
    "\\u9242?": "?",
    "\\u8133": " x",
    "\\u701b\\u6a3b\\u3002\\u5bb8\\u53c9\\u7afb\\u95c4\\u308f\\u7d1d\\u93c2\\u626e\\u6b91\\u9350\\u6397\\u6ad3\\u5bee\\u20ac\\u6fee\\u5b36\\u7d12": "Save cleared. A new adventure begins!",
    "\\u9473\\u5c7d\\u5bd8\\u5bb8\\u63d2\\u774d\\u5bee\\u20ac\\u951b\\u5c7d\\u5f72\\u9410\\u7470\\u56ae\\u9352\\u56e8\\u5d32\\u9417\\u2541\\u6427\\u9286?": "Inventory open. Click to swap items.",
    "\\u699b\\u5ea2\\u69d1": "Dawn",
    "\\u9427\\u82a5\\u6a07": "Daytime",
    "\\u699b\\u52ec\\u69d2": "Dusk",
    "\\u6fb6\\u6ec4\\u6ac4": "Night",
    "\\u9351\\u5c7e\\u6ad2": "Late Night"
}

text = Path('game.js').read_text(encoding='utf-8')
for key, replacement in unicode_replacements.items():
    target = key.encode('ascii').decode('unicode_escape')
    text = text.replace(target, replacement)

# Additional template literal adjustments
text = text.replace('Welcome back! Day  continues.', 'Welcome back! Day  continues.')
text = text.replace('Welcome back! Day', 'Welcome back! Day')
text = text.replace('Weather changed to .', 'Weather changed to .')
text = text.replace('A new day dawns — Day .', 'A new day dawns — Day .')

Path('game.js').write_text(text, encoding='utf-8')
