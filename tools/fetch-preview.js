const fs = require('fs');
const https = require('https');

const pl = JSON.parse(fs.readFileSync('tools/pl-songs.json', 'utf8'));

function lookup(ids, country) {
  return new Promise((resolve, reject) => {
    const url = `https://itunes.apple.com/lookup?id=${ids.join(',')}&entity=song&country=${country}&limit=200`;
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      let buf = '';
      res.setEncoding('utf8');
      res.on('data', c => (buf += c));
      res.on('end', () => {
        try { resolve(JSON.parse(buf)); } catch (e) { reject(new Error('bad json ' + buf.slice(0, 120))); }
      });
    }).on('error', reject);
  });
}

(async () => {
  const byId = new Map();
  const ids = pl.songs.map(s => s.id).filter(Boolean);
  for (const country of ['cn', 'tw']) {
    for (let i = 0; i < ids.length; i += 90) {
      const chunk = ids.slice(i, i + 90);
      try {
        const r = await lookup(chunk, country);
        (r.results || []).forEach(t => {
          if (!byId.has(t.trackId)) {
            byId.set(t.trackId, {
              preview: t.previewUrl || '',
              art: (t.artworkUrl100 || '').replace('100x100', '400x400'),
              view: t.trackViewUrl || '',
              name: t.trackName,
              artist: t.artistName
            });
          }
        });
        console.log(country, i, 'got', (r.results || []).length, 'mapped', byId.size);
      } catch (e) {
        console.log(country, i, 'ERR', e.message);
      }
    }
  }
  let withPreview = 0;
  pl.songs = pl.songs.map(s => {
    const hit = byId.get(Number(s.id));
    const preview = hit?.preview || '';
    if (preview) withPreview++;
    return { ...s, preview, art: hit?.art || s.art, view: hit?.view || '' };
  });
  pl.withPreview = withPreview;
  fs.writeFileSync('tools/pl-songs.json', JSON.stringify(pl, null, 1));
  console.log('total', pl.songs.length, 'withPreview', withPreview);
})();
