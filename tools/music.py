#!/usr/bin/env python3
"""Writes sound/party.ogg: the 16 second chiptune Update Party plays.

An original piece, synthesised here from nothing but numpy, so the plugin
ships no sampled or borrowed audio. 128 BPM, A minor, 32 beats plus a tail.
The sections line up with Demo.js: intro 0-4, build 4-12, drop at 12,
groove 12-28, last bar 28-32, with the final chord on beat 31.
"""
import subprocess, sys, os
import numpy as np

SR = 44100
BPM = 128.0
BEAT = 60.0 / BPM
LENGTH = 32 * BEAT + 1.6
N = int(LENGTH * SR)
rng = np.random.default_rng(46)

def at(beat): return int(round(beat * BEAT * SR))
def hz(note):
    names = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}
    n, o = note[:-1], int(note[-1])
    return 440.0 * 2 ** ((names[n] + 12 * (o - 4)) / 12)

def env(n, a=0.004, d=0.08, s=0.6, r=0.06):
    t = np.arange(n) / SR
    e = np.ones(n) * s
    ai = int(a * SR); di = int(d * SR); ri = int(r * SR)
    e[:ai] = np.linspace(0, 1, max(ai, 1))[:len(e[:ai])]
    seg = e[ai:ai + di]; e[ai:ai + di] = np.linspace(1, s, len(seg)) if len(seg) else seg
    if ri and n > ri: e[-ri:] *= np.linspace(1, 0, ri)
    return e

def pulse(f, n, duty=0.25, vib=0.0):
    t = np.arange(n) / SR
    ph = np.cumsum(np.full(n, f) * (1 + vib * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 3 - 0.5, 0, 1))) / SR
    return np.where((ph % 1) < duty, 1.0, -1.0)

def tri(f, n):
    ph = (np.arange(n) * f / SR) % 1
    return 4 * np.abs(ph - 0.5) - 1

def onepole(x, a):
    y = np.empty_like(x); s = 0.0
    a = np.broadcast_to(a, x.shape)
    for i in range(len(x)):
        s += a[i] * (x[i] - s); y[i] = s
    return y

mix = {k: np.zeros(N) for k in ('lead', 'arp', 'bass', 'drums', 'fx', 'pad')}
def add(bus, start, sig, gain=1.0):
    end = min(N, start + len(sig)); mix[bus][start:end] += sig[:end - start] * gain

CHORDS = {  # bar -> chord tones
    'Am': ['A3', 'C4', 'E4'], 'F': ['F3', 'A3', 'C4'], 'C': ['C4', 'E4', 'G4'], 'G': ['G3', 'B3', 'D4'], 'A': ['A3', 'C#4', 'E4'],
}
BARS = ['Am', 'F', 'G', 'Am', 'F', 'C', 'G', 'Am']   # bar 0..7 (beats 0-32)

# Arpeggio: 16ths, through the whole piece, quieter before the drop.
for bar, ch in enumerate(BARS):
    tones = CHORDS[ch]
    pat = [0, 1, 2, 1, 0, 2, 1, 2] * 2
    for i, k in enumerate(pat):
        b = bar * 4 + i * 0.25
        if b >= 31: break
        oct_ = 2 if bar >= 3 and i % 4 == 2 else 1
        f = hz(tones[k]) * oct_
        n = at(0.25) - 40
        g = 0.10 if bar < 3 else 0.075
        add('arp', at(b), pulse(f, n, 0.125) * env(n, 0.002, 0.05, 0.35, 0.02), g)

# Pad under the intro and the build.
for bar in range(3):
    n = at(4)
    sig = sum(tri(hz(t) * 0.5, n) for t in CHORDS[BARS[bar]]) / 3
    add('pad', at(bar * 4), sig * env(n, 0.4, 0.5, 0.8, 0.4), 0.22)

# Bass: from beat 4, eighths on the root, octave pop on the off-beat after the drop.
for bar in range(1, 8):
    root = CHORDS[BARS[bar]][0]
    for i in range(8):
        b = bar * 4 + i * 0.5
        if b >= 31: break
        f = hz(root) / 2 * (2 if (bar >= 3 and i % 2 == 1) else 1)
        n = at(0.5) - 60
        sig = 0.7 * tri(f, n) + 0.3 * pulse(f, n, 0.5)
        add('bass', at(b), sig * env(n, 0.003, 0.12, 0.5, 0.03), 0.30 if bar >= 3 else 0.22)

# Lead: the hook, beats 12-28, and its answer, 28-31.
L = [  # (beat, length, note)
    (12, 1, 'E5'), (13, .5, 'A5'), (13.5, .5, 'G5'), (14, 1, 'E5'), (15, .5, 'D5'), (15.5, .5, 'E5'),
    (16, 1.5, 'C5'), (17.5, .5, 'D5'), (18, 1, 'E5'), (19, 1, 'A4'),
    (20, 1, 'E5'), (21, .5, 'G5'), (21.5, .5, 'A5'), (22, 1, 'B5'), (23, .5, 'G5'), (23.5, .5, 'E5'),
    (24, 1.5, 'D5'), (25.5, .5, 'B4'), (26, 1, 'D5'), (27, 1, 'G5'),
    (28, .5, 'A5'), (28.5, .5, 'G5'), (29, .5, 'E5'), (29.5, .5, 'G5'), (30, .5, 'A5'), (30.5, .5, 'C6'),
]
for b, l, note in L:
    n = at(l) - 80
    sig = pulse(hz(note), n, 0.25, vib=0.006)
    add('lead', at(b), sig * env(n, 0.004, 0.10, 0.65, 0.05), 0.16)

# Final chord on beat 31: A major, everything rings out.
n = N - at(31)
for t in ['A3', 'C#4', 'E4', 'A4', 'C#5', 'E5']:
    add('lead', at(31), pulse(hz(t), n, 0.25 if t[-1] == '5' else 0.5, vib=0.004) * env(n, 0.003, 0.4, 0.45, 0.9), 0.07)
add('bass', at(31), tri(hz('A1'), n) * env(n, 0.003, 0.5, 0.6, 0.9), 0.4)

# Drums.
def kick(n=int(0.35 * SR)):
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + 0.25 * np.exp(-t * 300) * rng.uniform(-1, 1, n)
def snare(n=int(0.22 * SR)):
    t = np.arange(n) / SR
    nz = rng.uniform(-1, 1, n); nz = nz - onepole(nz, 0.25)
    return 0.8 * nz * np.exp(-t * 18) + 0.4 * np.sin(2 * np.pi * 185 * t) * np.exp(-t * 30)
def hat(n=int(0.05 * SR), open_=False):
    if open_: n = int(0.2 * SR)
    t = np.arange(n) / SR
    nz = rng.uniform(-1, 1, n); nz = nz - onepole(nz, 0.6)
    return nz * np.exp(-t * (25 if open_ else 90))
def crash(n=int(2.2 * SR)):
    t = np.arange(n) / SR
    nz = rng.uniform(-1, 1, n); nz = nz - onepole(nz, 0.35)
    return nz * np.exp(-t * 2.2)

K, S, H, HO, CR = kick(), snare(), hat(), hat(open_=True), crash()
for i in range(8, 24):          # hats from beat 4
    add('drums', at(4 + i * 0.5 - 4), H, 0.18 if i % 2 else 0.12)
for b in range(12, 31):
    add('drums', at(b), K, 0.85)
    if b % 2 == 1: add('drums', at(b), S, 0.5)
    add('drums', at(b + 0.5), HO if b % 4 == 3 else H, 0.16 if b % 4 == 3 else 0.2)
for b in (8, 9, 10, 11):        # build: kick on the beat, then 8ths, then 16ths
    add('drums', at(b), K, 0.55)
for i in range(8): add('drums', at(10 + i * 0.25), S, 0.15 + i * 0.04)
for i in range(4): add('drums', at(11 + i * 0.25), S, 0.42)
add('drums', at(12), CR, 0.4); add('drums', at(28), CR, 0.25); add('drums', at(31), CR, 0.45)
add('drums', at(31), K, 1.0)

# Riser into the drop, beats 8-12.
n = at(4)
t = np.arange(n) / n
nz = rng.uniform(-1, 1, n)
riser = onepole(nz, 0.01 + 0.5 * t ** 2) * t ** 1.5
riser += 0.3 * np.sin(2 * np.pi * np.cumsum(200 + 1600 * t ** 2) / SR) * t ** 2
add('fx', at(8), riser, 0.35)
# A soft 'whoosh' as the intro text lands, beat 0.
n = int(0.6 * SR); t = np.arange(n) / n
add('fx', 0, onepole(rng.uniform(-1, 1, n), 0.05) * np.sin(np.pi * t), 0.3)

# Echo on lead and arp, a dotted eighth.
def echo(x, delay, fb, wet):
    d = int(delay * SR); y = x.copy()
    for k in range(1, 6):
        g = wet * fb ** (k - 1)
        if k * d >= len(x): break
        y[k * d:] += x[:-k * d] * g
    return y
mix['lead'] = echo(mix['lead'], BEAT * 0.75, 0.45, 0.35)
mix['arp'] = echo(mix['arp'], BEAT * 0.75, 0.4, 0.25)

out = sum(mix.values())
# Gentle sidechain: duck everything but drums under each kick after the drop.
duck = np.ones(N)
for b in range(12, 31):
    s = at(b); n = int(0.18 * SR)
    duck[s:s + n] = np.minimum(duck[s:s + n], 0.6 + 0.4 * np.linspace(0, 1, n))
out = mix['drums'] + (out - mix['drums']) * duck
# Fade the very end, soft clip, normalise to -1 dBFS.
f = int(0.5 * SR); out[-f:] *= np.linspace(1, 0, f) ** 2
out = np.tanh(out * 1.2)
out *= 10 ** (-1 / 20) / np.max(np.abs(out))
stereo = np.stack([out, echo(out, 0.011, 0.0, 0.0)], 1)  # tiny width from a 11 ms copy
stereo[:, 1] = 0.85 * out + 0.15 * np.roll(out, int(0.011 * SR))
pcm = (stereo * 32767).astype('<i2').tobytes()
dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'sound', 'party.ogg')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-',
                '-c:a', 'libvorbis', '-q:a', '4', dst], input=pcm, check=True)
print(dst, round(LENGTH, 2), 's')
