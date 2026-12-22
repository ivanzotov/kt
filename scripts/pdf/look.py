# /// script
# requires-python = ">=3.10"
# dependencies = ["pypdfium2>=4,<6", "pillow>=10"]
# ///
"""Pictures of the pages for the check by eye: every page at full size and sheets of 12.

    uv run look.py printed.pdf folder [12-20]
"""
import re
import shutil
import sys
from pathlib import Path

import pypdfium2
from PIL import Image

source, folder, part = sys.argv[1], Path(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else ''
pdf = pypdfium2.PdfDocument(source)
total = len(pdf)
first, last = 1, total
if part:
    found = re.fullmatch(r'(\d+)(?:-(\d+))?', part)
    if not found:
        sys.exit('pages are written as 12 or 12-20')
    first, last = int(found[1]), min(total, int(found[2] or found[1]))
shutil.rmtree(folder, ignore_errors=True)
folder.mkdir(parents=True)
small = []
for number in range(first, last + 1):
    page = pdf[number - 1]
    picture = page.render(scale=1536 / page.get_width()).to_pil().convert('RGB')
    picture.save(folder / f'page-{number:03}.png')
    small.append(picture.resize((640, 360), Image.LANCZOS))
for start in range(0, len(small), 12):
    group = small[start:start + 12]
    rows = -(-len(group) // 3)
    sheet = Image.new('RGB', (3 * 656 + 16, rows * 376 + 16), '#8a8f98')
    for i, picture in enumerate(group):
        sheet.paste(picture, (16 + i % 3 * 656, 16 + i // 3 * 376))
    sheet.save(folder / f'sheet-{start // 12 + 1:02}.png')
print(f'Pages {first} to {last} are in {folder}. Look at every page-*.png at full size, then at the sheets')
