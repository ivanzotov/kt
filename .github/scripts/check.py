"""Checks that the files of the skill agree with each other. Run from anywhere: python3 .github/scripts/check.py"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
problems = []


def slug(title):
    return re.sub(r'[^\w\- ]', '', title.lower()).strip().replace(' ', '-')


skill = (ROOT / 'SKILL.md').read_text()
head = re.match(r'---\n(.*?)\n---\n', skill, re.S)
fields = dict(re.findall(r'^([a-z-]+): *(.*)$', head[1], re.M)) if head else {}
plugin = json.loads((ROOT / '.claude-plugin/plugin.json').read_text())
market = json.loads((ROOT / '.claude-plugin/marketplace.json').read_text())
entry = market['plugins'][0]
latest = re.search(r'^## (\S+)', (ROOT / 'CHANGELOG.md').read_text(), re.M)

if not {fields.get('name')} == {plugin['name'], entry['name']}:
    problems.append('the name differs between SKILL.md, plugin.json and marketplace.json')
if not 0 < len(fields.get('description', '')) <= 1024:
    problems.append('SKILL.md: the description must have 1 to 1024 characters')
if len(fields.get('compatibility', '')) > 500:
    problems.append('SKILL.md: compatibility is longer than 500 characters')
if plugin['description'] != entry['description']:
    problems.append('the description differs between plugin.json and marketplace.json')
if not latest or latest[1] != plugin['version']:
    problems.append('the version differs between plugin.json and CHANGELOG.md')
if len(skill.splitlines()) > 500:
    problems.append('SKILL.md is longer than 500 lines')

pages = [*ROOT.glob('*.md'), *ROOT.glob('references/*.md')]
for page in pages:
    text = re.sub(r'```.*?```', '', page.read_text(), flags=re.S)
    text = re.sub(r'`[^`\n]*`(?!\])', '', text)
    links = re.findall(r'\]\(([^)\s]+)\)', text) + re.findall(r'(?:src|href)="([^"]+)"', text)
    for link in links:
        if re.match(r'[a-z]+:', link):
            continue
        name, _, anchor = link.partition('#')
        target = (page.parent / name).resolve() if name else page
        if not target.exists():
            problems.append(f'{page.name}: no file {link}')
        elif anchor and anchor not in map(slug, re.findall(r'^#+ (.*)$', target.read_text(), re.M)):
            problems.append(f'{page.name}: no section {link}')
for page in ROOT.glob('references/*.md'):
    if f'references/{page.name}' not in skill:
        problems.append(f'SKILL.md does not mention references/{page.name}')

print('\n'.join(problems) or 'All files agree.')
sys.exit(bool(problems))
