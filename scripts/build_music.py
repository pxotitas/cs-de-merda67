"""Prepara as músicas de public/music: corta, iguala o volume e converte.

uso: python3 scripts/build_music.py <pasta com os clones> [id ...]

as prontas vêm dos espelhos CC0 do OpenGameArt no GitHub (zuujis-cc0/opengameart-music, -2, -3...).
a da vizinhança é um arranjo próprio do tema do opus 76 de beethoven (1809), o mesmo da marcha turca, lido da partitura CC0 do
Mutopia Project. ela e os dois funks são compostos aqui mesmo, com percussão de Robj1925/free-sfx-library. precisa de ffmpeg, numpy e scipy.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

RATE = 44100
LIBS = Path(sys.argv[1])
OUT = Path(__file__).parent.parent / "public" / "music"
LOUDNESS = -19
LONGEST = 150
DRUMS = LIBS / "free-sfx-library/sounds/stargate-sample-pack/sgossner/VCSL/Membranophones"

# id do mapa: (repositório, arquivo)
READY = {
    "backrooms": ("7", "ps2-horror-mystery-ambient-theme/amb.mp3"),
    "biblioteca": ("7", "relaxing-lo-fi-songs/lofi/Low Under the Stars.mp3"),
    "castelo": ("2", "castle-stage/castle_stage_bpm180.mp3"),
    "cemiterio": ("5", "haunted-track/haunted_track_minor_0.mp3"),
    "cidade": ("2", "cool-city/cool_city_bpm124.mp3"),
    "construcao": ("7", "project-marion-03/empty_fields_0.ogg"),
    "deserto": ("6", "osiris-tomb/osiris_tomb_3-1_loop.ogg"),
    "egito": ("6", "osiris-tomb/osiris_tomb_earlier_releases_0/osiris_tomb-2-fast.ogg"),
    "estadio": ("4", "fast-cheerful-punk-rock-lo-fi/fastsong_0.ogg"),
    "labirinto": ("8", "the-arplands/the_arplands_0.ogg"),
    "navio": ("4", "ghost-beach-spicy/ghost_beach_spicy_2.mp3"),
    "neve": ("8", "snow-theme/snow_theme_1/Snow Theme/BGM_Snow_Theme_Loop.ogg"),
    "pista": ("9", "virtual-rush/virtual_rush_loop_0.mp3"),
    "praia": ("12", "beach-stage/beach_stage_bpm128.mp3"),
    "rampas": ("8", "trance-adventure/trance_adventure_bpm140.mp3"),
    "telhados": ("9", "urban-theme/urban_theme_bpm115.mp3"),
    "torres": ("10", "160bpm-electronic-loop/160bpm_electronic_loop.wav"),
    "vila": ("2", "banjosomething/banjo_something.mp3"),
    "kart-churrasqueira": ("11", "a-flawless-getaway/a_flawless_getaway_loop.mp3"),
    "kart-corredor": ("5", "hallway/hallway.ogg"),
    "kart-cova-rasa": ("8", "spooky-loop-bomba32-wipicks-vs-stumpystrust/spookloopable.ogg"),
    "kart-curral": ("5", "goofytheme/goofy_theme.mp3"),
    "kart-fosso": ("12", "bravery-run/bravery_run_bpm170_0.ogg"),
    "kart-geada": ("8", "snow-stage/snow_stage_bpm162.mp3"),
    "kart-laje-do-ceu": ("2", "as-fast-as-you-can-drums-and-bass/as_fast_as_you_can_v2_drams_bass_0.ogg"),
    "kart-orla": ("12", "beach-sports-theme-loop/ogg_beachtheme_3.ogg"),
    "kart-quarteirao": ("9", "urban-battle/urban_battle_bpm135.mp3"),
}


def decode(raw, channels=2):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-ac", str(channels), "-ar", str(RATE), "-f", "f32le", "-"], input=raw, capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).astype(np.float64).reshape(-1, channels)


def ready(repo, path):
    folder = LIBS / ("opengameart-music" + (f"-{repo}" if repo != "1" else ""))
    x = decode(subprocess.run(["git", "-C", str(folder), "show", f"HEAD:{path}"], capture_output=True, check=True).stdout)
    loud = np.where(np.abs(x).max(1) > np.abs(x).max() * 0.015)[0]
    x = x[loud[0] : loud[-1] + 1]
    if len(x) > LONGEST * RATE:
        # Longa demais pra baixar inteira: some aos poucos e volta do começo.
        x = x[: LONGEST * RATE].copy()
        x[-4 * RATE :] *= np.linspace(1, 0, 4 * RATE)[:, None]
    return x


def drum(path, length, gain):
    x = decode((DRUMS / path).read_bytes(), 1)[:, 0]
    x = x[np.argmax(np.abs(x) > np.abs(x).max() * 0.15) :][: int(length * RATE)]
    return x / np.abs(x).max() * gain * np.linspace(1, 0, len(x)) ** 0.7


def funk(bpm, riff, bass):
    """Tchu tchá tchá tchu tchu tchá, com conga por cima, grave embaixo e um apito pra chamar."""
    step = 60 / bpm / 4
    t = lambda length: np.arange(int(length * RATE)) / RATE
    rng = np.random.default_rng(5)
    k = t(0.32)
    kick = np.sin(2 * np.pi * np.cumsum(48 + 130 * np.exp(-k * 34)) / RATE) * np.exp(-k * 9) * 1.1
    c = t(0.2)
    burst = np.exp(-c * 30) + 0.8 * np.exp(-((c - 0.011) % 1) * 60) * (c > 0.011)
    clap = sosfilt(butter(2, [900, 5200], "band", fs=RATE, output="sos"), rng.normal(size=len(c))) * burst * 0.75
    hat = sosfilt(butter(2, 7500, "high", fs=RATE, output="sos"), rng.normal(size=int(0.05 * RATE))) * np.exp(-t(0.05) * 90) * 0.28
    low = drum("Conga/Tumba_HitN_v3_rr1_Sum.wav", 0.3, 0.5)
    mid = drum("Conga/Conga_HitN_v3_rr1_Sum.wav", 0.25, 0.45)
    top = drum("Conga/Quinto_HitN_v3_rr1_Sum.wav", 0.2, 0.4)

    def note(midi, length, gain, soft):
        n = t(length)
        f = 440 * 2 ** ((midi - 69) / 12)
        wave = sum(np.sign(np.sin(2 * np.pi * f * d * n)) for d in (0.996, 1.004)) / 2
        wave = sosfilt(butter(2, min(9000, f * soft), "low", fs=RATE, output="sos"), wave)
        return wave * np.minimum(1, n / 0.005) * np.exp(-n * 3.5 / length) * gain

    def whistle(length):
        n = t(length)
        return np.sin(2 * np.pi * 2350 * n + 2.2 * np.sin(2 * np.pi * 34 * n)) * np.minimum(1, n / 0.01) * np.minimum(1, (length - n) / 0.03) * 0.16

    bars = 32
    total = int(bars * 16 * step * RATE)
    out = np.zeros((total, 2))

    def put(sound, at, pan=0.0):
        place = np.arange(int(at * RATE), int(at * RATE) + len(sound)) % total
        out[place, 0] += sound * (1 - max(0, pan))
        out[place, 1] += sound * (1 + min(0, pan))

    for bar in range(bars):
        part = bar // 4
        start = bar * 16 * step
        breath = bar % 8 == 7
        for i in (0, 8, 10):
            if not (breath and i):
                put(kick, start + i * step)
        for i in (3, 6, 12) if not breath else (3, 6, 10, 12, 13, 14, 15):
            put(clap, start + i * step, 0.12)
        if part % 4 != 0:
            for i in range(0, 16, 2):
                put(hat * (1 if i % 4 else 0.6), start + i * step, -0.3)
        for i, hit in ((2, top), (4, mid), (5, mid), (7, low), (9, top), (11, mid), (14, low), (15, top)):
            put(hit * (0.8 + 0.3 * rng.random()), start + i * step, 0.35 if hit is top else -0.25)
        if part not in (0, 4):
            root = bass[bar % len(bass)]
            for i in (0, 3, 6, 8, 10, 12):
                put(note(root, step * 2, 0.5, 5), start + i * step)
        if part in (2, 3, 5, 6, 7):
            for i, midi in riff[bar % len(riff)]:
                put(note(midi, step * 2.4, 0.2, 6), start + i * step, 0.2)
                put(note(midi, step * 2.4, 0.07, 4), start + (i + 3) * step, -0.6)
        if bar % 8 == 0:
            for i, length in ((0, 1), (2, 1), (4, 3)):
                put(whistle(length * step), start + i * step, -0.2)
    return np.tanh(out * 0.9)


# Tema do opus 76: (nota MIDI ou None, duração em semicolcheias). Duas partes de 8 compassos de 2/4.
F, G, A, AS, B, CS, D, E, F2 = 66, 67, 69, 70, 71, 73, 74, 76, 78
MARCH_HEAD = [(A, 2), (F, 2), (F, 2), (F, 2), (A, 2), (F, 2), (F, 2), (F2, 2), (E, 1), (D, 1), (CS, 1), (B, 1), (A, 2)]
MARCH_A = MARCH_HEAD + [(G, 2), (F, 2), (G, 2), (A, 4)] + MARCH_HEAD + [(AS, 2), (B, 4)]
MARCH_B = [(D, 2), (B, 2), (B, 2), (B, 2), (E, 2), (CS, 2), (CS, 2), (CS, 2), (E, 2), (CS, 2), (E, 2), (CS, 2), (F2, 2), (D, 2), (F2, 2), (D, 2)] + MARCH_HEAD + [(CS, 2), (D, 4), (None, 4)]
CHORDS_A = ["D", "D", "A", "D", "D", "D", "A", "Bm"]
CHORDS_B = ["Bm", "A", "A", "D", "D", "D", "A", "D"]
CHORDS = {"D": (38, (62, 66, 69)), "A": (33, (61, 64, 69)), "Bm": (35, (62, 66, 71))}


def courtyard(bpm=94):
    """Batida de rap preguiçosa com um clarinete torto por cima e um acordeão marcando o contratempo."""
    step = 60 / bpm / 4
    rng = np.random.default_rng(11)
    t = lambda length: np.arange(int(length * RATE)) / RATE
    hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)
    low = lambda x, f: sosfilt(butter(2, f, "low", fs=RATE, output="sos"), x)
    band = lambda x, a, b: sosfilt(butter(2, [a, b], "band", fs=RATE, output="sos"), x)
    k = t(0.4)
    kick = np.sin(2 * np.pi * np.cumsum(44 + 110 * np.exp(-k * 30)) / RATE) * np.exp(-k * 8) * 1.1
    s = t(0.24)
    snare = band(rng.normal(size=len(s)), 700, 6000) * np.exp(-s * 20) * 0.75 + np.sin(2 * np.pi * 190 * s) * np.exp(-s * 26) * 0.5
    h = t(0.06)
    hat = sosfilt(butter(2, 7000, "high", fs=RATE, output="sos"), rng.normal(size=len(h))) * np.exp(-h * 80) * 0.2
    tap = drum("Conga/Quinto_HitN_v3_rr1_Sum.wav", 0.2, 0.3)

    def clarinet(midi, length, gain):
        n = t(length * 1.15)
        f = hz(midi) * (1 + 0.006 * np.sin(2 * np.pi * 5.6 * n) * np.minimum(1, n * 5))
        phase = 2 * np.pi * np.cumsum(f) / RATE
        wave = np.sin(phase) + 0.42 * np.sin(3 * phase) + 0.2 * np.sin(5 * phase) + 0.08 * np.sin(7 * phase)
        return wave * np.minimum(1, n / 0.018) * np.minimum(1, (n[-1] - n) / 0.05).clip(0, 1) * np.exp(-n * 1.2) * gain

    def accordion(midi, length, gain):
        n = t(length)
        wave = sum(((hz(midi) * d * n) % 1) * 2 - 1 for d in (0.994, 1, 1.006)) / 3
        return low(wave, 2400) * np.minimum(1, n / 0.012) * np.minimum(1, (length - n) / 0.04) * gain

    def bass(midi, length, gain):
        n = t(length)
        return np.tanh(np.sin(2 * np.pi * hz(midi) * n) * 1.8) * np.minimum(1, n / 0.006) * np.minimum(1, (length - n) / 0.05) * gain

    # Cada parte: melodia, acordes, oitava da melodia, e o que toca junto.
    parts = [(None, CHORDS_A, 0, "levinho"), (MARCH_A, CHORDS_A, 0, "levinho"), (MARCH_A, CHORDS_A, 0, "tudo"), (MARCH_B, CHORDS_B, 0, "tudo"), (MARCH_B, CHORDS_B, 12, "tudo"),
             (None, CHORDS_B, 0, "tudo"), (MARCH_A, CHORDS_A, 12, "cheio"), (MARCH_B, CHORDS_B, 0, "cheio"), (MARCH_A, CHORDS_A, 0, "seco")]
    total = int(len(parts) * 64 * step * RATE)
    out = np.zeros((total, 2))

    def put(sound, at, pan=0.0):
        place = np.arange(int(at * RATE), int(at * RATE) + len(sound)) % total
        out[place, 0] += sound * (1 - max(0, pan))
        out[place, 1] += sound * (1 + min(0, pan))

    # A segunda semicolcheia de cada par atrasa um pouco: é o balanço.
    swing = lambda i: (i + (0.22 if i % 2 else 0)) * step
    for p, (tune, chords, octave, mood) in enumerate(parts):
        start = p * 64
        at = start
        for midi, length in tune or []:
            if midi is not None:
                put(clarinet(midi + octave, length * step * 0.92, 0.3), swing(at), 0.12)
                if mood == "cheio":
                    put(clarinet(midi + octave - 12, length * step * 0.92, 0.16), swing(at), -0.35)
                put(clarinet(midi + octave, length * step * 0.7, 0.06), swing(at + 3), -0.6)
            at += length
        for bar, name in enumerate(chords):
            root, notes = CHORDS[name]
            here = start + bar * 8
            for beat in (2, 6):
                for midi in notes:
                    put(accordion(midi, step * 1.3, 0.085), swing(here + beat), -0.3)
            put(bass(root, step * 3.4, 0.5), swing(here))
            if mood != "levinho":
                put(bass(root + (12 if bar % 2 else 7), step * 1.6, 0.36), swing(here + 5))
            hits = ((0, kick), (4, snare)) if bar % 2 == 0 else ((0, kick), (3, kick), (4, snare))
            if mood != "seco" or bar % 4 == 3:
                for i, hit in hits:
                    put(hit, swing(here + i))
            if mood in ("tudo", "cheio"):
                for i in range(8) if mood == "cheio" else range(0, 8, 2):
                    put(hat * (0.7 + 0.5 * rng.random()), swing(here + i), 0.3)
            if mood == "cheio":
                for i in (1, 3, 6):
                    put(tap, swing(here + i), 0.5)
    # Chiado de vinil, bem baixinho.
    crackle = (rng.random(total) > 0.99985) * rng.normal(size=total)
    out += low(crackle, 5000)[:, None] * 0.5
    return np.tanh(out * 0.95)


FUNKS = {
    "vizinhanca": courtyard,
    "favela": lambda: funk(
        130,
        [[(0, 69), (3, 72), (6, 71), (8, 69), (10, 67), (12, 69)], [(0, 69), (3, 72), (6, 76), (8, 74), (12, 72)], [(0, 77), (3, 76), (6, 74), (8, 72), (10, 71), (12, 72)], [(0, 71), (3, 68), (6, 71), (12, 64)]],
        [45, 45, 41, 40],
    ),
    "kart-morro": lambda: funk(
        150,
        [[(0, 64), (2, 67), (3, 69), (6, 71), (8, 69), (11, 67), (12, 64)], [(0, 64), (3, 67), (6, 64), (8, 62), (12, 59)], [(0, 60), (3, 64), (6, 67), (8, 69), (10, 67), (12, 64)], [(0, 62), (3, 66), (6, 69), (8, 66), (12, 63)]],
        [40, 40, 36, 38],
    ),
}


def save(name, x):
    level = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stderr.decode()
    now = float(level.rsplit("I:", 1)[1].split("LUFS")[0])
    x = np.tanh(x * 10 ** ((LOUDNESS - now) / 20))
    OUT.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-", "-ar", "32000", "-b:a", "72k", str(OUT / f"{name}.mp3")], input=x.astype(np.float32).tobytes(), check=True)
    print(f"{name:20} {len(x) / RATE:6.1f}s  era {now:.1f} LUFS  {(OUT / f'{name}.mp3').stat().st_size // 1024} KB", flush=True)


for name, source in {**READY, **FUNKS}.items():
    if len(sys.argv) < 3 or name in sys.argv[2:]:
        save(name, source() if callable(source) else ready(*source))
