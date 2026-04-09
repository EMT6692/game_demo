import pathlib
text = pathlib.Path('game.js').read_text(encoding='utf-8')
start = text.index('addMessage(')
segment = text[start:start+80]
print(segment)
print(segment.encode('unicode_escape'))
