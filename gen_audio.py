#!/usr/bin/env python3
"""Procedurally generate clean, seamlessly-looping focus sounds + tick variants.

Output: mono 16-bit WAV, 22.05 kHz. No third-party deps.
"""
import math
import os
import random
import struct
import wave

SR = 22050
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "electron", "assets", "audio")
os.makedirs(OUT, exist_ok=True)

random.seed(20261227)


# ---------------------------------------------------------------- helpers
def write_wav(name, samples, sr=SR):
    peak = max(1e-9, max(abs(s) for s in samples))
    # normalise to -3 dBFS
    gain = 0.707 * 32767.0 / peak
    path = os.path.join(OUT, name)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(b"".join(
            struct.pack("<h", int(max(-32767, min(32767, s * gain)))) for s in samples
        ))
    print(f"{name:14s} {len(samples)/sr:5.1f}s  {os.path.getsize(path)/1024:6.0f} KB")


def seamless(samples, fade=1.5, sr=SR):
    """Fold a `fade` second tail back over the head so the loop point is inaudible."""
    n = int(fade * sr)
    body = samples[:-n]
    tail = samples[-n:]
    out = list(body)
    for i in range(n):
        t = i / n
        # equal-power crossfade
        a = math.cos(t * math.pi / 2)
        b = math.sin(t * math.pi / 2)
        out[i] = out[i] * a + tail[i] * b
    return out


def lowpass(samples, cutoff, sr=SR):
    a = math.exp(-2 * math.pi * cutoff / sr)
    y = 0.0
    out = []
    for s in samples:
        y = (1 - a) * s + a * y
        out.append(y)
    return out


def highpass(samples, cutoff, sr=SR):
    a = math.exp(-2 * math.pi * cutoff / sr)
    y = 0.0
    out = []
    for s in samples:
        y = (1 - a) * s + a * y
        out.append(s - y)
    return out


def bandpass(samples, lo, hi, sr=SR):
    return lowpass(highpass(samples, lo, sr), hi, sr)


def white(n):
    return [random.uniform(-1, 1) for _ in range(n)]


def brown(n):
    out = []
    y = 0.0
    for _ in range(n):
        y = y * 0.995 + random.uniform(-1, 1) * 0.06
        out.append(y)
    return out


# ---------------------------------------------------------------- rain
def make_rain(seconds=24):
    n = int(seconds * SR)
    noise = bandpass(white(n), 350, 7500)
    # slow, gentle swells so it never sounds like a static hiss
    out = []
    for i, s in enumerate(noise):
        t = i / SR
        swell = 0.82 + 0.18 * math.sin(2 * math.pi * t / 9.0) * math.sin(2 * math.pi * t / 23.0)
        out.append(s * swell)
    # droplets
    for _ in range(int(seconds * 7)):
        pos = random.randrange(0, n - SR // 4)
        amp = random.uniform(0.05, 0.16)
        f0 = random.uniform(900, 2600)
        dur = int(SR * random.uniform(0.03, 0.07))
        for k in range(dur):
            env = math.exp(-k / (dur * 0.32))
            out[pos + k] += amp * env * math.sin(2 * math.pi * f0 * k / SR)
    return seamless(out)


# ---------------------------------------------------------------- nature
def make_nature(seconds=24):
    n = int(seconds * SR)
    wind = lowpass(brown(n), 700)
    out = []
    for i, s in enumerate(wind):
        t = i / SR
        gust = 0.55 + 0.45 * math.sin(2 * math.pi * t / 11.0) ** 2
        out.append(s * gust)
    # leaves: sparse high shimmer
    leaves = bandpass(white(n), 3500, 9000)
    for i, s in enumerate(leaves):
        t = i / SR
        out[i] += s * 0.05 * (0.5 + 0.5 * math.sin(2 * math.pi * t / 7.0))
    # birds: short FM chirps
    for _ in range(int(seconds * 1.6)):
        pos = random.randrange(0, n - SR)
        reps = random.randint(1, 3)
        base = random.uniform(1900, 3400)
        for r in range(reps):
            start = pos + r * int(SR * random.uniform(0.09, 0.15))
            dur = int(SR * random.uniform(0.06, 0.11))
            for k in range(dur):
                if start + k >= n:
                    break
                env = math.sin(math.pi * k / dur) ** 2
                f = base * (1 + 0.35 * math.sin(2 * math.pi * 9 * k / SR))
                out[start + k] += 0.10 * env * math.sin(2 * math.pi * f * k / SR)
    return seamless(out)


# ---------------------------------------------------------------- water
def make_water(seconds=24):
    n = int(seconds * SR)
    noise = bandpass(white(n), 500, 4200)
    out = []
    phase = 0.0
    for i, s in enumerate(noise):
        t = i / SR
        # wandering band centre gives the burbling motion
        mod = 0.6 + 0.4 * math.sin(2 * math.pi * t / 5.3) * math.sin(2 * math.pi * t / 13.0)
        out.append(s * mod)
    # bubbles
    for _ in range(int(seconds * 9)):
        pos = random.randrange(0, n - SR // 3)
        amp = random.uniform(0.05, 0.14)
        f0 = random.uniform(320, 900)
        dur = int(SR * random.uniform(0.04, 0.09))
        for k in range(dur):
            env = math.exp(-k / (dur * 0.3))
            f = f0 * (1 + 1.8 * k / dur)  # rising pitch = bubble
            out[pos + k] += amp * env * math.sin(2 * math.pi * f * k / SR)
    return seamless(out)


# ---------------------------------------------------------------- fire
def make_fire(seconds=24):
    n = int(seconds * SR)
    base = lowpass(brown(n), 380)
    out = []
    for i, s in enumerate(base):
        t = i / SR
        out.append(s * (0.7 + 0.3 * math.sin(2 * math.pi * t / 3.7)))
    for _ in range(int(seconds * 11)):
        pos = random.randrange(0, n - SR // 5)
        amp = random.uniform(0.06, 0.22)
        dur = int(SR * random.uniform(0.008, 0.035))
        for k in range(dur):
            env = math.exp(-k / (dur * 0.25))
            out[pos + k] += amp * env * random.uniform(-1, 1)
    return seamless(out)


# ---------------------------------------------------------------- ticks
def make_tick():
    n = int(SR * 0.09)
    out = []
    for k in range(n):
        env = math.exp(-k / (SR * 0.006))
        click = random.uniform(-1, 1) * 0.5 + math.sin(2 * math.pi * 1750 * k / SR)
        out.append(env * click)
    return out


def make_chime(f0=880, seconds=1.4, decay=0.35):
    n = int(SR * seconds)
    out = []
    partials = [(1.0, 1.0), (2.01, 0.42), (3.02, 0.18), (4.98, 0.08)]
    for k in range(n):
        env = math.exp(-k / (SR * decay))
        s = 0.0
        for mult, amp in partials:
            s += amp * math.sin(2 * math.pi * f0 * mult * k / SR)
        out.append(env * s * 0.5)
    return out


def make_bell():
    return make_chime(f0=1245, seconds=1.9, decay=0.55)


def make_hands():
    n = int(SR * 0.14)
    out = []
    for k in range(n):
        env = math.exp(-k / (SR * 0.014))
        s = (math.sin(2 * math.pi * 420 * k / SR) * 0.6
             + math.sin(2 * math.pi * 960 * k / SR) * 0.25
             + random.uniform(-1, 1) * 0.25)
        out.append(env * s)
    return out


if __name__ == "__main__":
    write_wav("rain.wav", make_rain())
    write_wav("nature.wav", make_nature())
    write_wav("water.wav", make_water())
    write_wav("fire.wav", make_fire())
    write_wav("tick.wav", make_tick())
    write_wav("chime.wav", make_chime())
    write_wav("bell.wav", make_bell())
    write_wav("hands.wav", make_hands())
