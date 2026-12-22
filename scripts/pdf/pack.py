# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools>=4.50", "brotli>=1.1", "pillow>=10"]
# ///
"""Makes the fonts and the pictures of the HTML document small enough to live inside it.

    uv run pack.py given.json made.json

Fonts keep only the letters that are used. Screenshots keep only the part that is shown, at twice its size on the page.
"""
import base64
import io
import json
import logging
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from PIL import Image

logging.getLogger('fontTools').setLevel(logging.ERROR)
WIDEST = 2 * 1392
TYPES = {'.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif'}
data = lambda kind, body: f'data:{kind};base64,{base64.b64encode(body).decode()}'


def inside(text):
    """The numbers of a unicode-range, or None for all of them."""
    if not text:
        return None
    found = set()
    for part in text.split(','):
        first, _, last = part.strip().upper().removeprefix('U+').partition('-')
        found |= set(range(int(first.replace('?', '0'), 16), int((last or first).replace('?', 'F'), 16) + 1))
    return found


def small_font(file, letters):
    options = subset.Options()
    options.flavor = 'woff2'
    options.notdef_outline = True
    font = subset.load_font(file, options)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=letters)
    cutter.subset(font)
    out = io.BytesIO()
    subset.save_font(font, out, options)
    return data('font/woff2', out.getvalue())


def picture(item):
    file = Path(item['file'])
    if 'crop' not in item or file.suffix.lower() == '.svg':
        return data(TYPES[file.suffix.lower()], file.read_bytes())
    image = Image.open(file).convert('RGBA')
    x, y, w, h = item['crop']
    image = image.crop((round(x / 100 * image.width), round(y / 100 * image.height), round((x + w) / 100 * image.width), round((y + h) / 100 * image.height)))
    if image.width > WIDEST:
        image = image.resize((WIDEST, round(image.height * WIDEST / image.width)), Image.LANCZOS)
    out = io.BytesIO()
    image.save(out, 'WEBP', quality=86, method=6)
    return data('image/webp', out.getvalue())


given = json.load(open(sys.argv[1], encoding='utf-8'))
faces, problems, has = [], [], {}
for face in given['faces']:
    wanted = {ord(c) for c in given['wanted'].get(face['family'], '')}
    allowed = inside(face['range'])
    if not wanted or face['style'] != 'normal' or (allowed is not None and not wanted & allowed):
        continue
    letters = (wanted if allowed is None else wanted & allowed) & set(TTFont(face['file'], lazy=True).getBestCmap())
    has.setdefault(face['family'], set()).update(letters)
    if letters:
        faces.append({**face, 'data': small_font(face['file'], letters)})
for family, text in given['strict'].items():
    lost = sorted(c for c in set(text) if c.isprintable() and not c.isspace() and ord(c) not in has.get(family, set()))
    if lost:
        problems.append(f'the font {family} has no letters for: {" ".join(lost[:12])}. Every computer would draw them differently. Use other characters or another font')
json.dump({'faces': faces, 'pictures': [picture(p) for p in given['pictures']], 'problems': problems}, open(sys.argv[2], 'w', encoding='utf-8'))
