"""Compone la imagen de vista previa (Open Graph) con la estética Aurora Mística."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, random

W, H = 1200, 630
BG_TOP, BG_MID, BG_DEEP = (42,31,87), (23,17,50), (12,10,30)
GOLD, CREAM, CREAM_LIGHT = (212,175,55), (244,233,200), (251,243,214)
TURQ, MAGENTA, VIOLET = (79,230,196), (217,107,207), (123,107,217)

def radial_bg():
    img = Image.new("RGB", (W, H), BG_DEEP)
    px = img.load()
    cx, cy = W/2, -H*0.08          # foco arriba del centro, como el gradiente CSS
    maxd = math.hypot(W*0.62, H*0.9)
    for y in range(H):
        for x in range(0, W, 2):    # de 2 en 2 y se duplica: 2x más rápido
            t = min(math.hypot(x-cx, y-cy)/maxd, 1.0)
            if t < 0.44:
                k = t/0.44
                c = tuple(int(BG_TOP[i] + (BG_MID[i]-BG_TOP[i])*k) for i in range(3))
            else:
                k = (t-0.44)/0.56
                c = tuple(int(BG_MID[i] + (BG_DEEP[i]-BG_MID[i])*k) for i in range(3))
            px[x, y] = c
            if x+1 < W: px[x+1, y] = c
    return img

def aurora(img, color, cx, cy, radius, opacity):
    """Resplandor con caída radial suave, como el `radial-gradient` del CSS.

    Una elipse plana con blur deja un borde duro visible: el desenfoque solo
    suaviza el perímetro, no el interior. Aquí la opacidad decae de forma
    continua desde el centro, que es lo que produce la difusión real."""
    glow = Image.new("RGBA", (W, H), (*color, 0))
    px = glow.load()
    x0, x1 = max(0, int(cx-radius)), min(W, int(cx+radius))
    y0, y1 = max(0, int(cy-radius)), min(H, int(cy+radius))
    for y in range(y0, y1):
        for x in range(x0, x1):
            t = math.hypot(x-cx, y-cy) / radius
            if t >= 1.0:
                continue
            # Caída cuadrática: concentra el color en el centro y lo disuelve
            # mucho antes del borde nominal.
            px[x, y] = (*color, int(255 * opacity * (1-t)**2))
    return Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")

img = radial_bg()
img = aurora(img, TURQ,     40, -40, 520, 0.55)
img = aurora(img, MAGENTA, 1210, 330, 540, 0.50)
img = aurora(img, VIOLET,   420, 730, 480, 0.42)

d = ImageDraw.Draw(img)

# Estrellas
random.seed(14)
for _ in range(90):
    x, y = random.randint(0, W), random.randint(0, H)
    r = random.choice([1, 1, 1.5, 2])
    a = random.randint(90, 220)
    d.ellipse([x-r, y-r, x+r, y+r], fill=(255,255,255,a) if r > 1 else (230,230,240))

# Geometría sagrada: semilla de la vida, muy tenue
gx, gy, gr = 1010, 150, 78
for dx, dy in [(0,0),(0,-1),(0,1),(-0.866,-0.5),(0.866,-0.5),(-0.866,0.5),(0.866,0.5)]:
    cx, cy = gx + dx*gr, gy + dy*gr
    d.ellipse([cx-gr, cy-gr, cx+gr, cy+gr], outline=(60,90,85), width=1)

serif   = ImageFont.truetype("/tmp/fonts/cormorant-500.ttf", 96)
italic  = ImageFont.truetype("/tmp/fonts/cormorant-400i.ttf", 33)
sans    = ImageFont.truetype("/tmp/fonts/jost-400.ttf", 21)

def centered(text, font, y, fill):
    w = d.textbbox((0,0), text, font=font)[2]
    d.text(((W-w)/2, y), text, font=font, fill=fill)

def star4(cx, cy, r, fill):
    d.polygon([(cx, cy-r), (cx+r*0.26, cy-r*0.26), (cx+r, cy),
               (cx+r*0.26, cy+r*0.26), (cx, cy+r), (cx-r*0.26, cy+r*0.26),
               (cx-r, cy), (cx-r*0.26, cy-r*0.26)], fill=fill)

eyebrow = "C A R T A   N A T A L"
ew = d.textbbox((0,0), eyebrow, font=sans)[2]
d.text(((W-ew)/2, 150), eyebrow, font=sans, fill=GOLD)
star4((W-ew)/2 - 30, 161, 8, GOLD)
star4((W+ew)/2 + 30, 161, 8, GOLD)
centered("La energía del Universo", serif, 205, CREAM_LIGHT)
centered("«Naciste bajo un cielo que no se repetirá jamás.»", italic, 340, (200,195,180))

# Regla dorada
d.line([(W/2-150, 410), (W/2+150, 410)], fill=(120,100,45), width=1)
d.ellipse([W/2-4, 406, W/2+4, 414], fill=GOLD)

centered("Carta natal completa · casas Placidus · sinastría", sans, 445, (150,145,135))

img.save("/tmp/og-image.png", optimize=True)
print("generada:", img.size)
