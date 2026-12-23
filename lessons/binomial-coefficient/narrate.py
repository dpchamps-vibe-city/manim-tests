"""Render Paul's speech in thought-sized takes, saving the cue times used by scenes.py.

From the project root: .venv/bin/python lessons/binomial-coefficient/narrate.py
Manifest rows are [cue name, spoken text, thinking time in seconds].
"""

import json
import subprocess
import tempfile
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
VOICE = ROOT / 'public/lessons' / HERE.name / 'audio/voice'
RATE = 24000


def combine(cues, clips, output):
    starts = {}
    with wave.open(str(output), 'wb') as track:
        track.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        for name, _, pause in cues:
            starts[name] = round(track.getnframes() / RATE, 4)
            with wave.open(str(clips / f'{name}.wav'), 'rb') as take:
                if take.getparams()[:3] != (1, 2, RATE):
                    raise ValueError(f'Unexpected audio format: {name}')
                track.writeframes(take.readframes(take.getnframes()))
            track.writeframes(bytes(2 * round(pause * RATE)))
        starts['end'] = round(track.getnframes() / RATE, 4)
    return starts


def main():
    chapters = json.loads((HERE / 'narration-manifest.json').read_text())
    VOICE.mkdir(parents=True, exist_ok=True)
    timing = {}
    with tempfile.TemporaryDirectory() as tmp:
        for chapter in chapters:
            name = chapter['id']
            clips = Path(tmp) / name
            jobs = [dict(out=str(clips / f'{cue}.wav'), text=text) for cue, text, _ in chapter['cues']]
            jobs.extend(dict(out=str(VOICE / f'{key}.wav'), text=text) for key, text in chapter['questions'].items())
            manifest = Path(tmp) / 'clips.json'
            manifest.write_text(json.dumps(jobs))
            subprocess.run(['node', str(ROOT / '.agents/skills/pocket-tts/scripts/generate.ts'),
                            '--manifest', str(manifest), '--voice', 'paul', '--overwrite'], check=True)
            timing[name] = combine(chapter['cues'], clips, VOICE / f'{name}.wav')
    (HERE / 'cue-times.json').write_text(json.dumps(timing, indent=2) + '\n')


if __name__ == '__main__':
    main()
