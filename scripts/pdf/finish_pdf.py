# /// script
# requires-python = ">=3.10"
# dependencies = ["pypdf>=5,<7"]
# ///
"""Adds bookmarks and document details to a PDF printed from Chrome, then checks its navigation.

    uv run finish_pdf.py printed.pdf info.json result.pdf

The engine runs it as the last step of a build.

info.json, with pages counted from 1:

    {
      "title": "Billing module: knowledge transfer", "author": "Billing team",
      "subject": "Code as of 2026-01-31, commit 1a2b3c4", "language": "en",
      "contents": [2, 3],
      "outline": [
        {"title": "Contents", "page": 2},
        {"title": "1. Purpose and size", "page": 4, "children": [{"title": "The module has three jobs", "page": 5}]}
      ]
    }

Titles must be written as on the page: the check looks for them there. A leading chapter number is ignored.
"""
import json
import logging
import re
import sys

from pypdf import PdfReader, PdfWriter
from pypdf.generic import Fit, NameObject, TextStringObject

logging.getLogger('pypdf').setLevel(logging.ERROR)
NEEDED = ('title', 'author', 'subject', 'language', 'contents', 'outline')


def flat(items):
    for item in items:
        yield item
        yield from flat(item.get('children', []))


def finish(source, info, target):
    writer = PdfWriter(clone_from=source)
    if writer.outline:
        sys.exit(f'{source} already has bookmarks. Print it again without them.')

    def add(items, parent=None):
        for item in items:
            mark = writer.add_outline_item(item['title'], item['page'] - 1, parent=parent, fit=Fit.fit(), is_open=False)
            add(item.get('children', []), mark)

    add(info['outline'])
    writer.add_metadata({'/Title': info['title'], '/Author': info['author'], '/Subject': info['subject'],
                         '/Keywords': ', '.join(info.get('keywords', []))})
    writer.root_object[NameObject('/Lang')] = TextStringObject(info['language'])
    writer.page_mode = '/UseOutlines'
    writer.page_layout = '/SinglePage'
    writer.create_viewer_preferences().display_doctitle = True
    writer.write(target)


def page_of(reader, link, names):
    """The page a link leads to, None for a web link, 0 for a broken one."""
    action = link.get('/A', {})
    action = action.get_object() if hasattr(action, 'get_object') else action
    if '/URI' in action:
        return None
    goal = link.get('/Dest', action.get('/D'))
    goal = goal.get_object() if hasattr(goal, 'get_object') else goal
    if isinstance(goal, str):
        goal = names.get(str(goal)) or names.get(str(goal).lstrip('/'))
        return reader.get_destination_page_number(goal) + 1 if goal else 0
    if not goal:
        return 0
    number = reader.get_page_number(goal[0].get_object())
    return number + 1 if number is not None else 0


def fonts_not_embedded(page):
    for font in (page.get('/Resources', {}).get('/Font') or {}).values():
        font = font.get_object()
        part = font['/DescendantFonts'][0].get_object() if '/DescendantFonts' in font else font
        if font.get('/Subtype') == '/Type3':
            continue
        details = part.get('/FontDescriptor')
        if not details or not any(k in details.get_object() for k in ('/FontFile', '/FontFile2', '/FontFile3')):
            yield str(font.get('/BaseFont'))


def fonts_of(page):
    for font in (page.get('/Resources', {}).get('/Font') or {}).values():
        font = font.get_object()
        part = font['/DescendantFonts'][0].get_object() if '/DescendantFonts' in font else font
        name = part.get('/BaseFont') or (font.get('/FontDescriptor') or {}).get('/FontName') or font.get('/Name') or ''
        if hasattr(name, 'get_object'):
            name = name.get_object()
        yield re.sub(r'^/?([A-Z]{6}\+)?', '', str(name))


def untold(reader, told):
    """Pictures without words and headings that skip a level, as a screen reader meets them."""
    pages = {p.indirect_reference.idnum: n for n, p in enumerate(reader.pages, 1)}
    level = 0
    stack = [(reader.trailer['/Root']['/StructTreeRoot'], None)]
    while stack:
        node, on = stack.pop()
        node = node.get_object()
        if isinstance(node, list):
            stack += [(k, on) for k in reversed(node)]
            continue
        if not hasattr(node, 'get'):
            continue
        if '/Pg' in node:
            on = pages.get(node.raw_get('/Pg').idnum, on)
        kind = str(node.get('/S', ''))
        if kind == '/Figure' and not str(node.get('/Alt', '')).strip():
            yield f'page {on}: a picture has no words for people who cannot see it'
        elif kind == '/Figure':
            told.append(on)
        if re.fullmatch('/H[1-6]', kind):
            now = int(kind[2])
            if now > level + 1:
                yield f'page {on}: a heading of level {now} comes after level {level}'
            level = now
        if '/K' in node and kind != '/Figure':
            stack.append((node['/K'], on))


def check(target, info):
    reader = PdfReader(target)
    total = len(reader.pages)
    names = reader.named_destinations
    entries = list(flat(info['outline']))
    found, links, web = [], {}, 0
    squeeze = lambda text: re.sub(r'[\W_]+', '', text).lower()

    known = [squeeze(re.sub(r'\bvariable\b', '', f, flags=re.I)) for f in info.get('fonts', [])]
    strange = {}

    for number, page in enumerate(reader.pages, 1):
        marks = [a.get_object() for a in page.get('/Annots') or []]
        goals = [page_of(reader, a, names) for a in marks if a.get('/Subtype') == '/Link']
        web += goals.count(None)
        links[number] = [g for g in goals if g is not None]
        box = page.cropbox
        for a in marks:
            x1, y1, x2, y2 = (float(v) for v in a['/Rect'])
            # Chrome cuts links at the edge of the page, so one that touches the edge did not fit.
            if min(x1, x2) < box.left + 1 or max(x1, x2) > box.right - 1 or min(y1, y2) < box.bottom + 1 or max(y1, y2) > box.top - 1:
                found.append(f'page {number}: a link runs off the page')
                break
        if 0 in links[number]:
            found.append(f'page {number}: a link leads nowhere')
        if not page.extract_text().strip():
            found.append(f'page {number}: no text, so it cannot be searched or copied')
        found += [f'page {number}: font {f} is not embedded' for f in set(fonts_not_embedded(page))]
        for name in set(fonts_of(page)):
            if name and not any(squeeze(name).startswith(f) for f in known):
                strange.setdefault(name, []).append(str(number))
        if number > max(info['contents']) and not set(links[number]) & set(info['contents']):
            found.append(f'page {number}: no link back to the contents')

    # A letter the project's font lacks is drawn with whatever font the computer has.
    if known:
        found += [f'pages {", ".join(on)}: some characters are drawn with {name}, not with a font of theme.css' for name, on in strange.items()]
    listed = {g for n in info['contents'] for g in links[n]}
    for item in entries:
        title, number = item['title'], item['page']
        if not 1 <= number <= total:
            found.append(f'bookmark "{title}": there is no page {number}')
            continue
        if squeeze(re.sub(r'^\d+\. ', '', title)) not in squeeze(reader.pages[number - 1].extract_text()):
            found.append(f'bookmark "{title}": page {number} has no such title')
        if number not in info['contents'] + info.get('continued', []) and number not in listed:
            found.append(f'"{title}": the contents have no link to page {number}')
    marked = {item['page'] for item in entries}
    found += [f'page {n}: no bookmark' for n in range(2, total + 1) if n not in marked and n not in info['contents']]
    if '/StructTreeRoot' not in reader.trailer['/Root']:
        found.append('no tags for screen readers: print with tagged PDF switched on')
    else:
        told = []
        found += untold(reader, told)
        if len(told) < info.get('pictures', 0):
            found.append(f'{info["pictures"]} pictures have words, only {len(told)} of them reached the PDF')

    for problem in found:
        print(problem)
    print(f'{total} pages, {len(entries)} bookmarks, {sum(map(len, links.values()))} links inside, {web} to the web. Problems: {len(found)}')
    return bool(found)


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    data = json.load(open(sys.argv[2], encoding='utf-8'))
    missing = [k for k in NEEDED if not data.get(k)]
    if missing:
        sys.exit(f'{sys.argv[2]} has no {", ".join(missing)}')
    finish(sys.argv[1], data, sys.argv[3])
    sys.exit(check(sys.argv[3], data))
