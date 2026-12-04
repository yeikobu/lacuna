#!/usr/bin/env python3
"""Cuts the demo clips out of the raw screen recording (not in git): crop to the conversation, 30 fps,
and one loudness for every clip (the recording is very quiet). Usage: python3 prepare-clips.py <recording.mov>"""
import json, re, subprocess, sys
from pathlib import Path

SRC = sys.argv[1]
OUT = Path(__file__).parent / 'assets' / 'clips'
OUT.mkdir(parents=True, exist_ok=True)

# Each scene is one clip made of pieces of the recording (seconds), joined with straight cuts.
SCENES = {
    'ask':    [(42.3, 55.95)],                               # "How do you say descansar un poco?"
    'save':   [(62.3, 67.0), (72.6, 80.0)],                  # "Can you add these phrases to Lacuna?" → saved
    'review': [(85.8, 89.2), (91.1, 93.8), (96.7, 101.8)],   # uses it → "won't ask you again for 52 days"
}
CROP = 'crop=790:600:140:0,scale=1000:760:flags=lanczos,fps=30,format=yuv420p'

# One loudness measurement over everything used, so all clips get the same gain.
first = min(a for parts in SCENES.values() for a, _ in parts)
last = max(b for parts in SCENES.values() for _, b in parts)
probe = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-ss', str(first), '-to', str(last), '-i', SRC,
                        '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-vn', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', probe, re.S).group(0))
norm = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
        f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")

for name, parts in SCENES.items():
    inputs, chains, labels = [], [], ''
    for i, (a, b) in enumerate(parts):
        inputs += ['-ss', str(a), '-to', str(b), '-i', SRC]
        chains.append(f'[{i}:v]{CROP},setpts=PTS-STARTPTS[v{i}];[{i}:a]aresample=48000,asetpts=PTS-STARTPTS,'
                      f'afade=t=in:d=0.04,afade=t=out:st={b - a - 0.06:.2f}:d=0.06[a{i}]')
        labels += f'[v{i}][a{i}]'
    graph = ';'.join(chains) + f';{labels}concat=n={len(parts)}:v=1:a=1[v][a0];[a0]{norm}[a]'
    out = OUT / f'{name}.mp4'
    subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-v', 'error', '-y', *inputs, '-filter_complex', graph,
                    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow',
                    '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', str(out)], check=True)
    dur = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(out)],
                         capture_output=True, text=True).stdout.strip()
    print(f'{name}: {float(dur):.2f}s')
