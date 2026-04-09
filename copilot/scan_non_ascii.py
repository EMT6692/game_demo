from pathlib import Path
path = Path('game.js')
for lineno, line in enumerate(path.read_text(encoding='utf-8').splitlines(), start=1):
    if any(ord(ch) > 127 for ch in line):
        print(f"{lineno}: {line.encode('unicode_escape').decode('ascii', 'ignore')}")
