# /// script
# requires-python = ">=3.10"
# dependencies = ["pypdfium2>=4,<6", "pillow>=10"]
# ///
"""Shows which pages look different after a change: the old PDF on the left, the new one on the right.

    uv run compare.py old.pdf printed.pdf info.json folder
"""
import json
import shutil
import sys
from pathlib import Path

import pypdfium2
from PIL import Image, ImageChops

old, new = pypdfium2.PdfDocument(sys.argv[1]), pypdfium2.PdfDocument(sys.argv[2])
info, folder = json.loads(Path(sys.argv[3]).read_text()), Path(sys.argv[4])
shutil.rmtree(folder, ignore_errors=True)
folder.mkdir(parents=True)


def flat(entries):
    for e in entries:
        yield e['title'], e['page']
        yield from flat(e.get('children', []))


def bookmarks(pdf):
    for mark in pdf.get_toc():
        try:
            yield mark.get_title(), mark.get_dest().get_index() + 1
        except AttributeError:  # pypdfium2 4
            yield mark.title, mark.page_index + 1


def draw(pdf, number):
    page = pdf[number - 1]
    return page.render(scale=1536 / page.get_width()).to_pil().convert('RGB')


before, after = {'': 1, **dict(bookmarks(old))}, {'': 1, **dict(flat(info['outline']))}
changed = 0
for title, number in after.items():
    if title not in before:
        print(f'new page {number}: {title}')
        continue
    a, b = draw(old, before[title]), draw(new, number)
    # The footer holds page numbers, which move with every new page.
    area = (0, 0, a.width, round(a.height * .87))
    difference = ImageChops.difference(a.crop(area), b.crop(area)).convert('L').point(lambda v: 255 if v > 24 else 0)
    if difference.getbbox():
        changed += 1
        both = Image.new('RGB', (a.width * 2 + 24, a.height), '#8a8f98')
        both.paste(a, (0, 0))
        both.paste(b, (a.width + 24, 0))
        both.save(folder / f'page-{number:03}.png')
        print(f'changed page {number}: {title or "the cover"}')
for title in before:
    if title not in after:
        print(f'gone: {title}')
print(f'{changed} of {len(after)} pages look different. Before and after are side by side in {folder}')
