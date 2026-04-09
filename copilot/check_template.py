import pathlib
text = pathlib.Path('game.js').read_text(encoding='utf-8')
raw = 'addMessage(\\u5a06\\u3223\\u7e4b\\u9365\\u70b4\\u6f75\\u951b\\u5c80\\ue0c7  \\u6fb6\\u2543\\u6b91\\u93c3\\u546f\\u25bc\\u7f01\\u0445\\u753b\\u951b\\u4e63);'
target = raw.encode('ascii').decode('unicode_escape')
print('target found:', target in text)
