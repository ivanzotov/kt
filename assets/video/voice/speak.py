"""Runs inside Caramel's own environment: speak.py <caramel folder> <jobs.json>, jobs are [text, wav, voice, tone, seed]."""
import json, sys
from pathlib import Path

sys.path.insert(0, sys.argv[1])
from caramel import CaramelEngine

engine = CaramelEngine()
jobs = json.load(open(sys.argv[2]))
for i, (text, wav, voice, tone, seed) in enumerate(jobs, 1):
    part = Path(wav).with_suffix('.part.wav')
    engine.generate(text, voice=voice, style=tone, seed=seed, best_of=2, output=part)
    part.rename(wav)
    print(f'{i}/{len(jobs)}', flush=True)
