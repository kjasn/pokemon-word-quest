"""Render three original battle entrance cues. Run with Python 3; no dependencies."""

import math
from pathlib import Path
import struct
import wave

RATE = 22050
DURATION = 1.14
OUT = Path(__file__).resolve().parents[1] / "src/assets/battle"

# (start in seconds, MIDI note, duration); each cue has its own rhythm and harmony.
CUES = {
    "sunbreak": [(0, 57, .20), (.14, 64, .18), (.26, 69, .22), (.48, 72, .20), (.61, 76, .46), (.61, 57, .46)],
    "undertow": [(0, 50, .28), (.23, 57, .21), (.36, 60, .17), (.48, 62, .19), (.64, 65, .43), (.64, 50, .43)],
    "trail-signal": [(0, 55, .16), (.13, 67, .15), (.29, 70, .16), (.42, 69, .14), (.56, 74, .49), (.56, 55, .49)],
}

for title, notes in CUES.items():
    samples = [0.] * round(DURATION * RATE)
    for start, midi, length in notes:
        angular = math.tau * 440 * 2 ** ((midi - 69) / 12)
        for index in range(round(length * RATE)):
            t = index / RATE
            a = min(t / .012, 1, (length - t) / .10) * math.exp(-3.2 * t)
            phase = angular * t
            tone = math.sin(phase) + .24 * math.sin(2 * phase) + .09 * math.sin(3 * phase)
            samples[round(start * RATE) + index] += .26 * a * tone
    with wave.open(str(OUT / f"{title}.wav"), "wb") as audio:
        audio.setparams((1, 2, RATE, len(samples), "NONE", "not compressed"))
        audio.writeframes(b"".join(struct.pack("<h", round(sample * 32767)) for sample in samples))
