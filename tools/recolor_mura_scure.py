# Mura realistiche dei post (Drive Brand ID/Sfondi/Varianti/Sfondo base 4.jpg, pietra grigia neutra) portate ai toni
# scuri del «Storia Wallpaper»: mappa di gradiente sulla luminosita' (nero -> bordeaux-bruno scuro -> malva spento).
import sys
from PIL import Image, ImageOps
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('L')
g = ImageOps.autocontrast(im, cutoff=1)
g = g.point(lambda v: int(255 * (v / 255) ** 1.35))  # ombre piu' profonde, come nei post
stops = [(0, (6, 2, 4)), (.45, (40, 22, 28)), (.8, (72, 42, 50)), (1, (104, 66, 74))]
lut = [[], [], []]
for v in range(256):
    t = v / 255
    for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
        if t <= t1:
            k = (t - t0) / (t1 - t0); break
    for i in range(3): lut[i].append(int(c0[i] + (c1[i] - c0[i]) * k))
col = Image.merge('RGB', [g.point(lut[i]) for i in range(3)])
col.save(out, quality=82, method=6); print(col.size)
