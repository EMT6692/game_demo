import pathlib
text = pathlib.Path('game.js').read_text(encoding='utf-8')
start = text.index('const CRAFTING_RECIPES = [')
next_index = text.find('\n\n', start)
print('first double newline index', next_index)
segment = text[start:start+200]
print(segment.encode('unicode_escape').decode('ascii', 'ignore'))
