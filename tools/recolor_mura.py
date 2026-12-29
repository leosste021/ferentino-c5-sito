# Ricolora la foto originale delle mura (rosata/seppia) con i toni oro-beige delle mura del DS: mappa di gradiente sulla luminosita'
import sys
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = None
src, ref, out = sys.argv[1], sys.argv[2], sys.argv[3]
r = Image.open(ref).convert('RGB'); r = r.crop((0, 0, r.width, int(r.height * .6)))
px = sorted(r.resize((200, 120)).getdata(), key=lambda p: .299 * p[0] + .587 * p[1] + .114 * p[2])
pick = lambda q: tuple(sum(c[i] for c in px[int(len(px) * q) - 6:int(len(px) * q) + 6]) // 12 for i in range(3))
dark, mid, light = pick(.04), pick(.5), pick(.96)
dark = tuple(int(v * .62) for v in dark); mid = tuple(int(v * .97) for v in mid)
print('toni DS', dark, mid, light)
im = Image.open(src).convert('RGB'); im.thumbnail((2400, 3000), Image.LANCZOS)
g = ImageOps.autocontrast(im.convert('L'), cutoff=1)
lut = []
for c in range(3):
    for v in range(256):
        t = v / 255
        a, b, tt = (dark[c], mid[c], t / .5) if t < .5 else (mid[c], light[c], (t - .5) / .5)
        lut.append(int(a + (b - a) * tt))
col = Image.merge('RGB', [g.point(lut[c * 256:(c + 1) * 256]) for c in range(3)])
col.save(out, quality=80, method=6); print(col.size)
