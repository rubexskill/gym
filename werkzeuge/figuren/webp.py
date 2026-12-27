"""Fertige Bilder (PNG aus bilder.py) in WebP für die App umwandeln: webp.py <ordner mit png> <gym/bilder/uebungen>
Bodenschatten laufen zum Bildrand weich aus, damit auf Karten keine Kante zu sehen ist."""
import glob, os, sys
import numpy as np
from PIL import Image

quelle, ziel = sys.argv[1:3]
os.makedirs(ziel, exist_ok=True)
N, B = 640, 110
r = np.minimum(np.arange(N), np.arange(N)[::-1]) / B
rand = np.clip(np.minimum(r[:, None], r[None, :]), 0, 1); rand = rand * rand * (3 - 2 * rand)
for f in sorted(glob.glob(quelle + '/*.png')):
    z = f'{ziel}/{os.path.basename(f)[:-4]}.webp'
    if os.path.exists(z) and os.path.getmtime(z) > os.path.getmtime(f) and '--neu' not in sys.argv: continue
    try: a = np.asarray(Image.open(f).convert('RGBA').resize((N, N), Image.LANCZOS)).astype(float)
    except OSError: continue      # wird gerade noch geschrieben
    schatten = np.clip((60 - a[:, :, :3].max(2)) / 30, 0, 1) * np.clip((235 - a[:, :, 3]) / 25, 0, 1)
    a[:, :, 3] *= 1 - schatten * (1 - rand)
    Image.fromarray(a.round().astype('uint8')).save(z, 'WEBP', quality=82, alpha_quality=85, method=6)
