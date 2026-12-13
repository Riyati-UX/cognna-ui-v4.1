"""Stitch chapter clips with cross-fades, add the generated music bed. usage: python3 assemble.py out.mp4"""
import json, subprocess, sys, os
D = os.path.dirname(os.path.abspath(__file__))
C = os.path.join(D, 'clips')
ORDER = ['intro', 'signin', 'home', 'dash', 'discover', 'detect', 'respond', 'investigate', 'settings', 'states', 'outro']
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, 'walkthrough.mp4')
XF = 0.6  # cross-fade seconds
W, H = 1728, 1116


def probe(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())


def card_start(f, upto=5.0):
    """first frame after any blank/white lead-in where the chapter card has faded in."""
    out = subprocess.run(['ffmpeg', '-v', 'error', '-t', str(upto), '-i', f, '-vf', 'fps=10,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-'], capture_output=True, text=True).stdout
    vals, t = [], None
    for line in out.splitlines():
        if line.startswith('frame:'):
            t = float(line.split('pts_time:')[1])
        elif 'YAVG=' in line and t is not None:
            vals.append((t, float(line.split('=')[1])))
    lw = max([t for t, y in vals if y > 120] or [-1])
    rest = [(t, y) for t, y in vals if t > lw]
    if not rest:
        return 0.0
    base = min(y for t, y in rest[:8])
    for t, y in rest:
        if y > base + 1.5:
            return max(0.0, t - 0.1)
    return lw + 0.1 if lw >= 0 else 0.0


segs = []
for c in ORDER:
    f = os.path.join(C, c + '.webm')
    meta = json.load(open(os.path.join(C, c + '.json')))
    trim = max(meta['trim'], card_start(f))
    dur = probe(f) - trim - 0.25
    segs.append((c, f, trim, dur))
    print(f'{c:12s} trim={trim:.2f} dur={dur:.2f} issues={meta["issues"]}')

total = sum(s[3] for s in segs) - XF * (len(segs) - 1)
print('total', round(total, 1))
music = os.path.join(D, 'music.wav')
subprocess.run(['python3', os.path.join(D, 'music.py'), str(total + 1), music], check=True)

args = ['ffmpeg', '-y', '-v', 'error']
for c, f, trim, dur in segs:
    args += ['-ss', f'{trim:.3f}', '-t', f'{dur:.3f}', '-i', f]
args += ['-i', music]
fl = []
for i, s in enumerate(segs):
    fl.append(f'[{i}:v]fps=30,scale={W}:{H}:flags=lanczos,setsar=1,format=yuv420p,settb=AVTB[v{i}]')
acc, off = 'v0', segs[0][3]
for i in range(1, len(segs)):
    off -= XF
    fl.append(f'[{acc}][v{i}]xfade=transition=fade:duration={XF}:offset={off:.3f}[x{i}]')
    acc = f'x{i}'
    off += segs[i][3]
fl.append(f'[{acc}]fade=t=in:st=0:d=0.8,fade=t=out:st={total - 1.2:.3f}:d=1.2[vout]')
fl.append(f'[{len(segs)}:a]volume=0.85,afade=t=in:st=0:d=2,afade=t=out:st={total - 4:.3f}:d=4,atrim=0:{total:.3f}[aout]')
args += ['-filter_complex', ';'.join(fl), '-map', '[vout]', '-map', '[aout]',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
         '-c:a', 'aac', '-b:a', '160k', OUT]
subprocess.run(args, check=True)
print('wrote', OUT, round(os.path.getsize(OUT) / 1e6, 1), 'MB', round(probe(OUT), 1), 's')
