#!/usr/bin/env python3
"""Turn script.md into speech and word timings.

  python3 tts.py check [scene-01 ...]                  length, risky words; prints the spoken text of the named scenes
  python3 tts.py estimate                              timings guessed from the text, for scenes without audio
  python3 tts.py voice [scene-01 ...]                  real audio from Caramel-2, on this Mac; finished phrases are kept

Everything on screen uses the words as written in script.md. say.json changes only what the voice says.
Writes src/words.json: {scene: {duration, audio, words: [{w, s, e}], subs: [{t, s, e}], hold}}
"""
import difflib, hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(os.path.join(ROOT, 'project.json')))
SAY = json.load(open(os.path.join(ROOT, 'say.json')))
AUDIO = os.path.join(ROOT, 'public', 'audio')
WORDS = os.path.join(ROOT, 'src', 'words.json')
TAKES = os.path.join(ROOT, 'takes')
CARAMEL = os.path.expanduser(os.environ.get('CARAMEL_HOME', '~/.local/share/caramel-2'))
TRIES = 4  # recordings of a phrase before giving up on a perfect one
GAP = 0.3  # silence between phrases, seconds
CPS = 13.6  # characters per second, close to a calm narrator
HOLD = re.compile(r'\[pause ([\d.]+)\]')
SUB_MAX = 90  # longest subtitle, in characters


def load(path, default):
    return json.load(open(path)) if os.path.exists(path) else default


def scenes():
    md = open(os.path.join(ROOT, P['script'])).read()
    md = md[md.index('## Narration'):].split('\n', 1)[1]
    md = re.split(r'^## ', md, flags=re.M)[0]
    found = re.findall(r'^### (\d+)\. [^\n]*\n(.*?)(?=^### |\Z)', md, re.S | re.M)
    if [int(n) for n, _ in found] != list(range(1, len(found) + 1)):
        sys.exit('Scene numbers in the script must run 1, 2, 3 without gaps')
    return [(f'scene-{int(n):02d}', ' '.join(HOLD.sub('', body).replace('`', '').split())) for n, body in found]


def holds():
    """[pause 4] at the end of a scene: seconds of silence before the next one."""
    md = open(os.path.join(ROOT, P['script'])).read()
    out = {}
    for n, body in re.findall(r'^### (\d+)\. [^\n]*\n(.*?)(?=^### |^## |\Z)', md, re.S | re.M):
        m = HOLD.search(body)
        out[f'scene-{int(n):02d}'] = float(m[1]) if m else 0
    return out


def speech(shown):
    """The text for the voice, and for every shown character its position in that text."""
    keys = sorted(SAY, key=len, reverse=True)
    rx = re.compile('|'.join(r'(?<!\w)' + re.escape(k) + r'(?!\w)' for k in keys)) if keys else None
    out, pos, i = '', [], 0
    while i < len(shown):
        m = rx.match(shown, i) if rx else None
        if m:
            said = SAY[m[0]]
            pos += [len(out) + k * len(said) // len(m[0]) for k in range(len(m[0]))]
            pos[-1] = len(out) + len(said) - 1
            out += said
            i = m.end()
        else:
            pos.append(len(out))
            out += shown[i]
            i += 1
    return out, pos


def guess(spoken):
    """Start and end of every character, before the audio exists."""
    t, st, en = 0.0, [], []
    for c in spoken:
        d = 0.42 if c in '.!?' else 0.2 if c in ',:;' else 0.8 / CPS
        st.append(t)
        t += d
        en.append(t)
    return st, en


def entry(shown, pos, st, en, audio, spoken):
    words = []
    for m in re.finditer(r'\S+', shown):
        last = m.end() - 1
        while audio is False and last > m.start() and shown[last] in '.,:;!?':
            last -= 1
        words.append({'w': m[0], 's': round(st[pos[m.start()]], 3), 'e': round(en[pos[last]], 3)})
    subs, cur = [], []

    def flush():
        if cur:
            subs.append({'t': ' '.join(x['w'] for x in cur), 's': cur[0]['s'], 'e': cur[-1]['e']})
            cur.clear()

    sentence = []
    for x in words:
        sentence.append(x)
        if re.search(r'[.!?]["»”)]?$', x['w']) or x is words[-1]:
            total = len(' '.join(y['w'] for y in sentence))
            parts = -(-total // SUB_MAX)
            for y in sentence:
                cur.append(y)
                size = len(' '.join(z['w'] for z in cur))
                rest = total - size
                if parts > 1 and rest > 20 and (size >= total / parts or (y['w'][-1] in ',:;' and size > SUB_MAX * 0.45)):
                    total, parts = rest, max(1, parts - 1)
                    flush()
            flush()
            sentence = []
    return {'duration': round(max(en), 3), 'audio': audio, 'words': words, 'subs': subs}


def phrases(shown):
    """Pieces of one to three sentences, 60 to 170 characters: Caramel makes more mistakes in long text."""
    out = []
    for s in re.split(r'(?<=[.!?])\s+', shown):
        if out and len(out[-1]) < 60 and len(out[-1]) + len(s) < 170:
            out[-1] += ' ' + s
        else:
            out.append(s)
    if len(out) > 1 and len(out[-1]) < 25:
        out[-2] += ' ' + out.pop()
    return out


letters = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())

NUMBERS = {w: str(i) for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve'.split())} | {'first': '1st', 'second': '2nd', 'third': '3rd'}


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b, 1):
            new.append(min(row[j] + 1, new[-1] + 1, row[j - 1] + (x != y)))
        row = new
    return row[-1]


def wrong(shown, spoken, heard):
    """Share of letters the listener got wrong. Numbers are heard as digits, so both spellings count."""
    digits = lambda t: letters(re.sub(r'[a-z]+', lambda m: NUMBERS.get(m[0], m[0]), t.lower()))
    h = digits(' '.join(w['w'] for w in heard))
    return min(distance(digits(t), h) / max(1, len(digits(t))) for t in (shown, spoken))


def timed(spoken, heard, duration):
    """Start and end of every character of the spoken text, from the words the listener heard."""
    sound = []
    for w in heard:
        t = letters(w['w'])
        sound += [(c, w['s'] + (w['e'] - w['s']) * k / len(t), w['s'] + (w['e'] - w['s']) * (k + 1) / len(t)) for k, c in enumerate(t)]
    where = [i for i, c in enumerate(spoken) if letters(c)]
    known = {}
    match = difflib.SequenceMatcher(None, [letters(spoken[i]) for i in where], [x[0] for x in sound], autojunk=False)
    for a, b, size in match.get_matching_blocks():
        for k in range(size):
            known[where[a + k]] = sound[b + k][1:]
    ends = [(-1, 0.0)] + sorted((i, v[0]) for i, v in known.items()) + [(len(spoken), max([v[1] for v in known.values()], default=duration))]
    st = []
    for (i, x), (j, y) in zip(ends, ends[1:]):
        st += [x + (y - x) * (k - i) / (j - i) for k in range(max(i, 0), j)]
    st = [max(st[:i + 1][-1], 0) for i in range(len(st))]
    en = [known[i][1] if i in known else (st[i + 1] if i + 1 < len(st) else duration) for i in range(len(st))]
    return st, en


def probe(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]))


def record(jobs):
    """Makes the missing takes, two processes at a time."""
    todo = [j for j in jobs if not os.path.exists(j[1])]
    if not todo:
        return
    running = []
    for k in range(min(2, len(todo))):
        path = os.path.join(TAKES, f'jobs-{k}.json')
        json.dump(todo[k::2], open(path, 'w'))
        running.append(subprocess.Popen([f'{CARAMEL}/.venv/bin/python', os.path.join(ROOT, 'voice', 'speak.py'), CARAMEL, path]))
    if any([p.wait() for p in running]):
        sys.exit('Caramel stopped with an error, see above. Finished phrases are kept: run the command again.')


def listen(paths):
    """What each recording says. Remembered next to the recordings."""
    todo = [p for p in paths if not os.path.exists(p + '.json')]
    groups = [todo[k::4] for k in range(4) if todo[k::4]]
    procs = [subprocess.Popen([f'{CARAMEL}/listen', *g], stdout=subprocess.PIPE, text=True) for g in groups]
    for p in procs:
        for line in p.communicate()[0].splitlines():
            d = json.loads(line)
            json.dump(d['words'], open(d['file'] + '.json', 'w'))
        if p.returncode:
            sys.exit('The speech check failed')
    return {p: json.load(open(p + '.json')) for p in paths}


def voice(all_scenes, only):
    if P['language'] != 'en':
        sys.exit('Caramel speaks only English')
    if not os.path.exists(f'{CARAMEL}/listen'):
        sys.exit('Run "npm run voice:setup" first')
    os.makedirs(TAKES, exist_ok=True)
    os.makedirs(AUDIO, exist_ok=True)
    V = P['voice']
    plan = {n: phrases(shown) for n, shown in all_scenes if not only or n in only}
    lines = {t: speech(t) for ps in plan.values() for t in ps}
    best = {}
    for seed in range(697, 697 + TRIES):
        name = lambda t: os.path.join(TAKES, hashlib.sha256(json.dumps([lines[t][0], V['name'], V['tone'], seed]).encode()).hexdigest()[:16] + '.wav')
        left = [t for t in lines if t not in best or best[t][0] > 0.04]
        if not left:
            break
        print(f'take {seed - 696}: {len(left)} phrases', flush=True)
        record([[lines[t][0], name(t), V['name'], V['tone'], seed] for t in left])
        heard = listen([name(t) for t in left])
        for t in left:
            score = wrong(t, lines[t][0], heard[name(t)])
            if t not in best or score < best[t][0]:
                best[t] = (score, name(t), heard[name(t)])
    result = load(WORDS, {})
    for n, shown in all_scenes:
        if n not in plan:
            continue
        st, en, offset, parts, filters = [], [], 0.0, [], []
        for k, t in enumerate(plan[n]):
            _, path, words = best[t]
            length = probe(path)
            a, b = timed(lines[t][0], words, length)
            st += [offset + x / V['tempo'] for x in a]
            en += [offset + x / V['tempo'] for x in b]
            offset += length / V['tempo'] + GAP
            if k < len(plan[n]) - 1:  # the space between two phrases
                st.append(offset - GAP)
                en.append(offset)
            parts += ['-i', path]
            filters.append(f'[{k}]atempo={V["tempo"]},apad=pad_dur={GAP}[a{k}]')
        spoken, pos = speech(shown)
        if spoken != ' '.join(lines[t][0] for t in plan[n]):
            sys.exit(f'{n}: a say.json entry crosses the end of a sentence')
        graph = ';'.join(filters) + ';' + ''.join(f'[a{k}]' for k in range(len(filters))) + f'concat=n={len(filters)}:v=0:a=1'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *parts, '-filter_complex', graph, '-b:a', '192k', os.path.join(AUDIO, f'{n}.mp3')], check=True)
        result[n] = entry(shown, pos, st, en, True, spoken)
    save(result)
    print('total', round(sum(v['duration'] + v.get('hold', 0) + P['pause'] for v in result.values())), 's')
    doubt = sorted(((s, t, ' '.join(w['w'] for w in h)) for t, (s, _, h) in best.items() if s > 0.04), reverse=True)
    print(f'{len(best)} phrases, {len(doubt)} not heard exactly as written:')
    for s, t, h in doubt:
        print(f'  {s:.0%} {t}\n      heard: {h}')


def save(result):
    hold = holds()
    json.dump({n: {**result[n], 'hold': hold[n]} for n, _ in scenes() if n in result}, open(WORDS, 'w'), ensure_ascii=False, indent=1)


def minutes(chars):
    return f'{chars} characters, about {chars / CPS / 60:.1f} min'


def main():
    mode, args = (sys.argv[1] if len(sys.argv) > 1 else 'check'), sys.argv[2:]
    all_scenes = scenes()
    latin_script = P['language'] in ('en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'cs', 'sv', 'tr')

    if mode == 'check':
        total = 0
        for n, shown in all_scenes:
            spoken, _ = speech(shown)
            total += len(spoken)
            odd = set(re.findall(r'\S*[_/{}<>=#@]\S*|\S*[a-z][A-Z]\S*|\w*\d\w*', spoken))
            if not latin_script:
                odd |= set(re.findall(r'[A-Za-z][\w.-]*', spoken))
            long = [s for s in re.split(r'(?<=[.!?])\s+', shown) if len(s) > 180]
            print(n, len(spoken), f'| add to say.json: {sorted(odd)}' if odd else '', f'| too long to say in one breath: {long[0][:50]}…' if long else '')
            if n in args:
                print('   ', spoken)
        print(len(all_scenes), 'scenes,', minutes(total))
        return

    if mode == 'estimate':
        old, result = load(WORDS, {}), {}
        for n, shown in all_scenes:
            spoken, pos = speech(shown)
            result[n] = old[n] if old.get(n, {}).get('audio') and ' '.join(w['w'] for w in old[n]['words']) == shown else entry(shown, pos, *guess(spoken), False, spoken)
        save(result)
        print('total', round(sum(v['duration'] + P['pause'] for v in result.values())), 's')
        return

    if mode == 'voice':
        voice(all_scenes, args)
        return

    sys.exit(__doc__)


if __name__ == '__main__':
    main()
