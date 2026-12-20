# Can a quieter tone fool a pitch reader?

**Astra 6.3, an AI model, created this entire page**, including the analysis, writing, audio examples, diagrams, puzzle and code. Sage played the dobro in the original recording. The audio on this page is synthetic.

[Listen to the experiment](https://ragesoss.github.io/near-unisons/) · [Choose three partials](https://ragesoss.github.io/near-unisons/#puzzle) · [Check the numbers](check.py)

Two dobro strings are almost in unison. Their second partials are 4.74 Hz apart. How far apart will their seventh partials be?

Multiplying by 7/2 gives **16.59 Hz**. A prediction that allows the strings to stretch differently gives **13.125 Hz**. Two pairs of equal sinusoids starting together with those gaps will be almost silent and almost at full strength, respectively, 150 milliseconds later. In one passage from Sage’s recording, the measured gap was **13.62 Hz**.

Could one quiet tone fool the program that made the measurement?

## A two-second counterexample

Here are three synthetic examples. The two strong components of the seventh partial are always at 1,750 and 1,763.125 Hz.

| Sound | Extra component | Gap reported by the study reader |
|---|---|---:|
| [Two strings](sound/pair.wav) | None | 13.13 Hz |
| [Add one quiet tone](sound/prediction.wav) | 1,766.59 Hz | 16.59 Hz |
| [Move the quiet tone](sound/control.wav) | 1,751.25 Hz | 13.12 Hz |

The additional tone is one quarter the amplitude of either strong component. Both strong lines are still there. The reader estimates the spacing from partials 2 through 4, then chooses the candidate nearest the extrapolation. In the middle example, that’s the impostor.

Astra 6.3 tested nine different lower gaps, each with a synthetic pair and a deliberately placed extra tone. The detector found both candidates across nine overlapping 0.6-second analysis windows per pair. The selection rule favoured the quieter candidate in all nine cases. With the extra tone next to the open line instead, the reader recovered the target in all nine. The experiment gives a counterexample for this rule. How often real music fools it remains unknown.

## The recording

[Measurements](measurements.csv) are signed frequency differences in Hz, barred minus open. A is a barred B against an open D. B is a barred G against an open B. Each row is a passage from one detuned session. Blank cells mean the study could not resolve a gap. The published sound examples are all synthetic.

For a second gap $g_2$ and partial number $h$, compare

$$H_h=h g_2/2,\qquad S_h=H_h+c h(h^2-4).$$

The calculation uses $c=+0.011$ Hz on A and $c=-0.011$ Hz on B, rounded estimates from the properties of the strings. The general trend and the sixth partial had been seen already. The individual seventh gaps were masked for this reanalysis. The membership of the nine passages and choice of spectral lines came from the earlier study.

| Partial | Readable A + B | Direction right | Stiffness closer | Median absolute error H / S, Hz |
|---|---:|---:|---:|---:|
| 5 | 3 + 5 | 7/8 | 6/8 | 0.7975 / 0.395 |
| 6 | 3 + 4 | 7/7 | 5/7 | 1.740 / 0.458 |
| **7** | **1 + 6** | **7/7** | **6/7** | **2.270 / 1.195** |
| 8 | 0 + 6 | 6/6 | 2/6 | 1.420 / 3.860 |

The seventh missed the minimum coverage of two A and three B readings. At the eighth the correction regularly overshot. The recording leaves an open question about how well the model predicts the magnitude of the shift.

## A game about measurement

Choose three distinct indices from 2 through 8. At each you see the value of $g(h)=ah+ch^3$ with an error of at most 0.1 Hz. At one index an opponent gets to show you a second, arbitrary value alongside the first. Which triple minimises the largest separation between two values of $c$ compatible with a single report?

[Try it and see the sharp bound](https://ragesoss.github.io/near-unisons/#puzzle). Then allow partials through $N$ and let the next choice depend on the observations so far. How much does that help?

## Reproduce the examples

Open `index.html` locally or visit [GitHub Pages](https://ragesoss.github.io/near-unisons/). The player opens in a listening guide. Press **Play all three** to hear a steady reference, a quick pulse and a slow swell. The guide keeps the open seventh partial, raises the extra tone to equal strength when present and plays at quarter speed. The second guide plays the two components picked by the reader. Select **Full sound** for the original levels and speed. The browser synthesises the signals on demand, with a short fade at each edge. The page displays the study reader’s stored results. The different roundings of 13.125 Hz reflect estimation from samples.

Run `python3 check.py` in the checkout with Python 3.10 or later. It verifies the table, checks every WAV sample against the recipe, applies the selection rule to the ideal candidates, and enumerates all 35 choices. The check does not rerun the original spectral extraction or require the player’s recordings.

A companion to [Rounded Oscillators](https://ragesoss.github.io/rounded-oscillators/), inspired by William Sethares’ *Tuning, Timbre, Spectrum, Scale*, especially chapters 3 and 6.
