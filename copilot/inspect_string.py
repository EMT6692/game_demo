import pathlib
text = pathlib.Path('game.js').read_text(encoding='utf-8')
needle = '欢迎回来'
print('needle present:', needle in text)
start = text.index('addMessage(')
segment = text[start:start+80]
print(segment.encode('unicode_escape'))
