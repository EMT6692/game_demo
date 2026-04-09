import pathlib
text = pathlib.Path('game.js').read_text(encoding='utf-8')
first = text.index('addMessage("New world generated!");')
next_idx = text.index('addMessage(', first + 1)
segment = text[next_idx:next_idx+100]
print(segment)
print(segment.encode('unicode_escape'))
