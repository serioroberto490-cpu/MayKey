# Salamander Grand Piano V3

- Original piano recordings: **Alexander Holm**, Yamaha C5, stereo 48 kHz / 24 bit.
- SFZ instrument and remapping: **sfzinstruments / kinwie**.
- Original project: <https://archive.org/details/SalamanderGrandPianoV3>.
- Source: <https://github.com/sfzinstruments/SalamanderGrandPiano>, pinned in the RootEar bank to `3382bf9496bba2486f5ab0de55a264d1dfc38404`.
- License: [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). See also `source/LICENSE` and `source/README.md`.

MayKey uses RootEar's stereo FLAC excerpts (up to eight seconds) of the C2–C7
anchors, layer 8. The original source catalog, `browser/bank.json`, also lists
layer 11, which is not distributed with MayKey. Intervening notes are played
from the nearest sample, transposed by at most one semitone plus the upstream
tuning correction, with a fade when the key is released. These excerpts are a
subset of the original SFZ instrument. No endorsement is implied.
