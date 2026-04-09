import pathlib
text = pathlib.Path('game.js').read_text(encoding='utf-8')
start = text.index('const TILE_TYPES = {')
end = text.index('const ITEM_DEFS', start)
snippet = text[start:end]
print(repr(snippet[-20:]))
