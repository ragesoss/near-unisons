"""Python 3.10+, standard library only. Run next to measurements.csv and sound/."""
import csv
from fractions import Fraction as Q
from itertools import combinations
from math import cos, pi
from pathlib import Path
from statistics import median
import struct
import wave

ROOT = Path(__file__).resolve().parent


def gap(low, c, h):
    return h * low / 2 + c * h * (h*h - 4)


def recorded(rows):
    print("h   seen   direction   closer   median error in Hz (harmonic, stiffness)")
    expected = {5: (8, 7, 6), 6: (7, 7, 5), 7: (7, 7, 6), 8: (6, 6, 2)}
    for h in (5, 6, 7, 8):
        a, b = [], []
        sign = 0
        for r in rows:
            if not r[f"gap{h}"]:
                continue
            observation = Q(r[f"gap{h}"])
            low = Q(r["gap2"])
            c = Q(11 if r["pair"] == "A" else -11, 1000)
            H, S = gap(low, 0, h), gap(low, c, h)
            a.append(abs(observation-H))
            b.append(abs(observation-S))
            sign += (observation-H) * c > 0 and abs(observation-H) > Q(25, 1000)
        closer = sum(x-y > Q(5, 100) for x, y in zip(a, b))
        assert (len(a), sign, closer) == expected[h]
        print(h, len(a), sign, closer, float(median(a)), float(median(b)), sep="     ")


def pcm(name):
    with wave.open(str(ROOT / "sound" / (name + ".wav"))) as f:
        assert (f.getnframes(), f.getframerate(), f.getsampwidth(), f.getnchannels()) == (96000, 48000, 2, 1)
        return struct.unpack("<96000h", f.readframes(96000))


def sounds():
    """Compare every PCM sample with the formula, allowing a rounding unit."""
    original = pcm("pair")
    expected = [f for h in range(1, 9)
                for f in (250*h, 250*h + gap(4.74, -.011, h))]
    for i, sample in enumerate(original):
        phase = 2*pi*i/48000
        reference = 32767 * .04 * sum(cos(f*phase) for f in expected)
        assert abs(sample - reference) <= .501
    for name, delta in (("prediction", 16.59), ("control", 1.25)):
        modified = pcm(name)
        for i, (v, w) in enumerate(zip(original, modified)):
            extra = 32767 * .01 * cos(2*pi*(1750+delta)*i/48000 + .38)
            assert abs(w - v - extra) <= 1.001
    print("Three audio files agree with the synthesis recipe.")


def selection(rows):
    """Check the selection rule on ideal candidate lists, independently of spectral estimation."""
    for r in rows:
        low, c = Q(r["gap2"]), Q(11 if r["pair"] == "A" else -11, 1000)
        estimate = 7 * median(gap(low, c, h)/h for h in (2, 3, 4))
        target = gap(low, c, 7)
        decoy = 7 * low/2
        control = Q(5, 4)
        def choose(extra):
            return min((target, extra), key=lambda x: abs(x-estimate))
        assert choose(decoy) == decoy and choose(control) == target
        if r["pair"] == "B" and r["window"] == "6":
            print("B6 extrapolation, target, selected with added tone (Hz)",
                  *map(float, [estimate, target, choose(decoy)]))
    print("Selection verified for all nine inputs and controls.")


def game():
    scores = {}
    for triple in combinations(range(2, 9), 3):
        scores[triple] = min(j*k*(k-j) for j, k in combinations(triple, 2))
    best = max(scores.values())
    winners = [t for t in scores if scores[t] == best]
    assert len(scores) == 35 and best == 56
    assert winners == [(j, 7, 8) for j in range(2, 6)]
    print("Best triples", winners, "Worst separation", Q(1, 5*best), "Hz")


if __name__ == "__main__":
    with (ROOT / "measurements.csv").open(newline="") as f:
        rows = list(csv.DictReader(f))
    assert len(rows) == 9
    recorded(rows)
    sounds()
    selection(rows)
    game()
