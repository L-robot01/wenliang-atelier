# -*- coding: utf-8 -*-
"""把 Apple Music 歌单数据写进 data.js 的 TRACKS"""
import io, json, re

pl = json.load(io.open('tools/pl-songs.json', encoding='utf-8'))
songs = pl['songs'][:20]

rows = []
for s in songs:
    if not s.get('preview'):
        continue
    obj = {
        'title': s['name'],
        'artist': s['artist'],
        'dur': s.get('dur') or 0,
        'preview': s['preview'],
        'art': s.get('art') or '',
        'view': s.get('view') or '',
    }
    rows.append('  ' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')))

block = 'const TRACKS = [\n' + ',\n'.join(rows) + '\n];'

p = 'assets/js/data.js'
src = io.open(p, encoding='utf-8').read()
new, n = re.subn(r'const TRACKS = \[[\s\S]*?\n\];', block, src, count=1)
assert n == 1, 'TRACKS block not found'
io.open(p, 'w', encoding='utf-8').write(new)
print('tracks written:', len(rows), 'chars:', len(block))
