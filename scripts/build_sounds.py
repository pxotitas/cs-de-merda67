"""Monta os efeitos de public/sounds a partir de bibliotecas CC0.

uso: python3 scripts/build_sounds.py <pasta com os clones> [nome ...]

os clones, todos do GitHub:
  Robj1925/free-sfx-library            (pacotes do Kenney, rubberduck, Warfork e outros)
  buddingmonkey/FreeFirearmsSFXLibrary (gravações de armas de Ben Jaszczak)
  KenneyNL/Starter-Kit-Racing
  zuujis-cc0/opengameart-music-5       (espelho CC0 do OpenGameArt)
precisa de ffmpeg, numpy e scipy.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, resample, sosfilt

RATE = 44100
LIBS = Path(sys.argv[1])
OUT = Path(__file__).parent.parent / "public" / "sounds"
PACKS = LIBS / "free-sfx-library" / "sounds" / "lavender-cc0-sounds"
GUNS = "FreeFirearmsSFXLibrary"


def load(path):
    if path.startswith((GUNS, "opengameart")):
        repo, inside = path.split("/", 1)
        raw = subprocess.run(["git", "-C", str(LIBS / repo), "show", f"HEAD:{inside}"], capture_output=True, check=True).stdout
    else:
        file = LIBS / path if path.startswith(("Starter", "free-sfx")) else PACKS / path
        raw = file.read_bytes()
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], input=raw, capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).astype(np.float64)


def attack(x, share=0.2):
    """Onde o som começa de verdade, pra ele tocar junto com a ação."""
    return max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * share)) - int(0.004 * RATE))


def cut(path, length=None, pitch=1.0, gain=1.0, at=0.0, skip=0.0, low=None, high=None, fade=None, share=0.2):
    """Um pedaço de gravação: começa no ataque, dura `length` e some no fim."""
    x = load(path)
    x = x[attack(x, share) + int(skip * RATE):]
    if length:
        x = x[: int(length * pitch * RATE)]
    if pitch != 1:
        x = resample(x, int(len(x) / pitch))
    if low:
        x = sosfilt(butter(2, low, "low", fs=RATE, output="sos"), x)
    if high:
        x = sosfilt(butter(2, high, "high", fs=RATE, output="sos"), x)
    tail = min(len(x), int((fade if fade is not None else len(x) / RATE * 0.5) * RATE))
    x = x.copy()
    if tail:
        x[-tail:] *= np.linspace(1, 0, tail) ** 1.6
    return int(at * RATE), x / max(1e-9, np.abs(x).max()) * gain


def mix(*layers):
    out = np.zeros(max(start + len(x) for start, x in layers))
    for start, x in layers:
        out[start : start + len(x)] += x
    return out


def tone(freq, length, gain=1.0, at=0.0, decay=6.0, shape="sine", slide=1.0):
    t = np.arange(int(length * RATE)) / RATE
    phase = 2 * np.pi * np.cumsum(freq * slide ** (t / length)) / RATE
    wave = np.sin(phase) if shape == "sine" else np.sign(np.sin(phase)) * 0.5 + np.sin(phase) * 0.5
    edge = np.minimum(1, t / 0.004) * np.minimum(1, (length - t) / 0.01)
    return int(at * RATE), wave * np.exp(-decay * t) * edge * gain


def pluck(freq, length, gain=1.0):
    """Corda: um ruído dando volta num atraso curto."""
    period = int(RATE / freq)
    rng = np.random.default_rng(7)
    out = np.zeros(int(length * RATE))
    out[:period] = rng.uniform(-1, 1, period)
    for i in range(period, len(out)):
        out[i] = 0.492 * (out[i - period] + out[i - period - 1 if i > period else 0])
    return 0, out / np.abs(out).max() * gain


def crush(x, drive, bits):
    steps = 2**bits
    return np.round(np.tanh(x / np.abs(x).max() * drive) * steps) / steps


def loop(x, cross=0.15):
    """Emenda o fim no começo, pro som dar a volta sem estalo."""
    n = int(cross * RATE)
    ramp = np.sqrt(np.linspace(0, 1, n))
    head = x[:n] * ramp + x[-n:] * ramp[::-1]
    return np.concatenate([head, x[n:-n]])


def berrante(length=1.5):
    """Chifre de boiadeiro: nota grave que entra rachando, sobe um tom e treme no fim."""
    t = np.arange(int(length * RATE)) / RATE
    pitch = 116 * (1 + 0.5 * np.clip((t - 0.1) / 0.14, 0, 1)) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t - 0.5, 0, 1))
    phase = 2 * np.pi * np.cumsum(pitch) / RATE
    brass = sum(np.sin(phase * k) / k**0.8 for k in range(1, 13))
    breath = np.random.default_rng(3).normal(size=len(t)) * 0.25
    x = sosfilt(butter(2, 1500, "low", fs=RATE, output="sos"), np.tanh(brass * 1.3) + breath)
    return 0, x * np.minimum(1, t / 0.06) * np.minimum(1, (length - t) / 0.35)


def drain(length=1.3):
    """Água sumindo no ralo: ruído que afina e borbulha."""
    t = np.arange(int(length * RATE)) / RATE
    rng = np.random.default_rng(9)
    low = np.sin(2 * np.pi * np.cumsum(420 * 0.16 ** (t / length)) / RATE)
    gulp = 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(7 + 14 * t / length) / RATE)
    wet = sosfilt(butter(2, [250, 1600], "band", fs=RATE, output="sos"), rng.normal(size=len(t)))
    return 0, (low + wet * 1.4) * (0.25 + 0.75 * gulp) * np.minimum(1, t / 0.05) * np.minimum(1, (length - t) / 0.2)


def fizz(length=0.9):
    """Refri estourando: o estalo e o chiado que vai morrendo."""
    t = np.arange(int(length * RATE)) / RATE
    hiss = sosfilt(butter(2, 2600, "high", fs=RATE, output="sos"), np.random.default_rng(5).normal(size=len(t)))
    return 0, hiss * np.exp(-3.2 * t) * np.minimum(1, t / 0.01) * np.minimum(1, (length - t) / 0.1)


def saw(length=0.2):
    """Uma volta da corrente. Os golpes são tão seguidos que emendam num motor só."""
    t = np.arange(int(length * RATE)) / RATE
    phase = 2 * np.pi * np.cumsum(96 + 22 * np.sin(np.pi * t / length)) / RATE
    motor = np.sign(np.sin(phase)) * 0.6 + np.sign(np.sin(phase * 2.02)) * 0.35 + np.random.default_rng(8).normal(size=len(t)) * 0.3
    return 0, sosfilt(butter(2, 3400, "low", fs=RATE, output="sos"), motor) * np.minimum(1, t / 0.012) * np.minimum(1, (length - t) / 0.05)


def blast(path, length, body, weight=0.8, air=2600, bright=None):
    """Tiro: a gravação sozinha é um estalo seco, então sobe a cauda e ganha um corpo grave."""
    _, x = cut(path, length, fade=length * 0.8, low=bright)
    t = np.arange(len(x)) / RATE
    level = np.maximum.accumulate(np.abs(x)[::-1])[::-1]
    squashed = x / (level + 0.03) ** 0.55
    noise = sosfilt(butter(2, air, "low", fs=RATE, output="sos"), np.random.default_rng(3).normal(size=len(x)))
    thump = np.sin(2 * np.pi * np.cumsum(body * (0.35 + 0.65 * np.exp(-t * 28))) / RATE) * np.exp(-t * 5 / length)
    punch = noise / np.abs(noise).max() * np.exp(-t * 11 / length)
    whole = squashed / np.abs(squashed).max() + weight * thump + weight * 0.9 * punch
    return np.tanh(whole * 1.7) * np.minimum(1, (length - t) / (length * 0.35)).clip(0, 1)


def foot(floor, take, low=None, pitch=1.0):
    """Um passo: a sola da gravação e um baque grave, que é o que se ouve de longe."""
    return mix(cut(f"kenney_impactsounds/Audio/footstep_{floor}_00{take}.ogg", 0.2, pitch=pitch, low=low), tone(95, 0.09, 0.3, decay=34, slide=0.6))


HITS = "kenney_impactsounds/Audio/"
BREAKS = "75-cc0-breaking-falling-hit-sfx/bfh1_"
MISC = "100-CC0-SFX/"
WAR = "warfork-cc0/sounds/"
ARCADE = "MMRetroArcadeSoundsPack1_0_5/"
JINGLE = "kenney_musicjingles/Audio/"
SHOT = GUNS + "/Prepared SFX/"
FOLEY = GUNS + "/Master Tracks/"

# nome: (volume em dB, receita). O volume é o do trecho de 40 ms mais alto, o mesmo de antes da troca.
SOUNDS = {
    # armas
    "pistol": (-6, lambda: blast(SHOT + "Walther PPQ/X_31P.wav", 0.3, 190, 0.6, 3600)),
    "heavy": (-5, lambda: blast(SHOT + "1911/A_34P.wav", 0.75, 130, 1.1, 2200)),
    "silenced": (-10, lambda: mix((0, blast(SHOT + "Walther PPQ/X_39P.wav", 0.18, 240, 0.35, 1500, bright=1300)), cut(FOLEY + "1911/A_17.wav", 0.12, gain=0.35, at=0.04))),
    "smg": (-6, lambda: blast(SHOT + "PPSh/P_30P.wav", 0.26, 210, 0.6, 4200)),
    "rifle": (-5, lambda: blast(SHOT + "AK-47/C_28P.wav", 0.5, 150, 0.9, 3000)),
    "carbine": (-6, lambda: blast(SHOT + "AR-15/D_24P.wav", 0.42, 185, 0.7, 4600)),
    "shotgun": (-6, lambda: mix((0, blast(SHOT + "Mossberg/N_26P.wav", 0.9, 105, 1.2, 1900)), cut(WAR + "weapons/weapon_switch.ogg", 0.3, gain=0.22, at=0.6))),
    "sniper": (-6, lambda: blast(SHOT + "Mosin Nagant/M_21P.wav", 1.6, 95, 1.2, 2400)),
    "rocket": (-10, lambda: mix(cut(WAR + "weapons/rocket_fire_strong.ogg", 0.9))),
    "launcher": (-9, lambda: mix(cut(WAR + "weapons/grenlaunch_strong.ogg", 0.5))),
    "bow": (-20, lambda: mix(pluck(150, 0.35), cut("Micro Pack - Organic Wooshes/Swish 3.wav", 0.3, gain=0.6))),
    "plasma": (-12, lambda: mix(tone(1500, 0.2, decay=12, shape="square", slide=0.18), tone(2600, 0.1, 0.4, decay=20, slide=0.3), cut(WAR + "weapons/electrobolt_strong.ogg", 0.18, gain=0.35, pitch=1.5))),
    "plasma_hit": (-16, lambda: mix(tone(700, 0.16, decay=18, slide=0.25), cut("25-CC0-bang-sfx/bang_03.ogg", 0.14, gain=0.4, high=1800))),
    "knife": (-12, lambda: mix(cut("Micro Pack - Organic Wooshes/Classic Swish 2.wav", 0.28))),
    "throw": (-14, lambda: mix(cut("Micro Pack - Organic Wooshes/Classic Swish 1.wav", 0.35, pitch=0.85))),
    "reload": (-17, lambda: mix(cut(FOLEY + "AR-15/D_5.wav", 0.2, gain=0.7), cut(FOLEY + "AR-15/D_4.wav", 0.25, gain=0.9, at=0.3), cut(FOLEY + "AR-15/D_13.wav", 0.16, at=0.58))),
    "empty": (-20, lambda: mix(cut(FOLEY + "AK-47/C_7.wav", 0.12))),
    "weapon_change": (-19, lambda: mix(cut("kenney_rpgaudio/Audio/clothBelt.ogg", 0.22, gain=0.5), cut(FOLEY + "1911/A_11.wav", 0.16, at=0.12))),
    # explosões e trecos
    "explosion": (-7, lambda: mix(cut(WAR + "weapons/gren_strong_explosion1.ogg", 1.3), cut("25-CC0-bang-sfx/cannon_02.ogg", 1.3, gain=0.7))),
    "flashbang": (-11, lambda: mix(cut("25-CC0-bang-sfx/bang_03.ogg", 0.5), tone(3900, 0.9, 0.12, decay=3))),
    "smoke": (-15, lambda: mix(cut("100-cc0-sfx-2/sfx100v2_air_02.ogg", 1.4, fade=0.9))),
    "horn": (-7, lambda: mix(berrante())),
    "drain": (-9, lambda: mix(drain())),
    "warp": (-10, lambda: mix(tone(240, 0.34, decay=3, slide=5.5), tone(361, 0.34, 0.6, decay=3, slide=5.5), tone(1400, 0.4, 0.5, at=0.16, decay=8, slide=0.4))),
    "fizz": (-10, lambda: mix(tone(520, 0.07, 1.2, decay=30, slide=0.3), fizz())),
    "saw": (-13, lambda: mix(saw())),
    "spring": (-9, lambda: mix(cut(MISC + "spring_04.ogg", 0.7))),
    "impact": (-16, lambda: mix(cut(HITS + "impactMining_001.ogg", 0.16, pitch=1.25))),
    # corpo
    "hit": (-12, lambda: mix(cut(HITS + "impactPunch_medium_001.ogg", 0.22))),
    "hitmark": (-14, lambda: mix(cut(HITS + "impactGeneric_light_002.ogg", 0.07, pitch=1.5), tone(1400, 0.06, 0.5, decay=30))),
    "headshot": (-10, lambda: mix(cut(HITS + "impactBell_heavy_001.ogg", 0.5, pitch=1.6, gain=0.7), cut(HITS + "impactPunch_heavy_002.ogg", 0.2))),
    "death": (-12, lambda: mix(cut("bb - Slide Whistle (Aug 2021)/Fast Drop.wav", 0.9, share=0.1))),
    "jump": (-19, lambda: mix(cut("kenney_rpgaudio/Audio/cloth3.ogg", 0.22))),
    "land": (-17, lambda: mix(cut(HITS + "impactSoft_heavy_001.ogg", 0.2))),
    **{f"step_{name}_{i + 1}": (level, lambda floor=floor, take=take, low=low, pitch=pitch: foot(floor, take, low, pitch))
       for name, floor, takes, level, low, pitch in (
           ("stone", "concrete", (2, 4), -15, None, 1), ("grass", "grass", (0, 2), -16, None, 1), ("wood", "wood", (1, 3), -14, None, 1),
           ("snow", "snow", (0, 3), -15, None, 1), ("sand", "snow", (1, 4), -16, 2600, 0.8), ("carpet", "carpet", (0, 1), -16, None, 1))
       for i, take in enumerate(takes)},
    "body_fall": (-12, lambda: mix(cut(HITS + "impactSoft_heavy_002.ogg", 0.4, pitch=0.8), cut(HITS + "impactPunch_heavy_001.ogg", 0.25, gain=0.6), cut("kenney_rpgaudio/Audio/cloth2.ogg", 0.4, gain=0.4, at=0.1))),
    "eat": (-21, lambda: mix(cut("80-CC0-creature-SFX/eat_02.ogg", 0.7))),
    "pickup": (-16, lambda: mix(cut(WAR + "items/weapon_pickup.ogg", 0.5))),
    # quebrar
    "break_clay": (-14, lambda: mix(cut(BREAKS + "rock_breaking_01.ogg", 0.9), cut(MISC + "dishes_02.ogg", 0.5, gain=0.5))),
    "break_glass": (-12, lambda: mix(cut(BREAKS + "glass_breaking_03.ogg", 0.9))),
    "break_plastic": (-12, lambda: mix(cut(HITS + "impactTin_medium_002.ogg", 0.3, pitch=0.8), cut(HITS + "impactPlank_medium_001.ogg", 0.25, gain=0.7))),
    "break_snow": (-14, lambda: mix(cut(HITS + "footstep_snow_001.ogg", 0.35, pitch=0.8), cut(HITS + "impactSoft_heavy_003.ogg", 0.3, gain=0.6))),
    "break_wood": (-14, lambda: mix(cut(BREAKS + "wood_breaking_02.ogg", 0.8))),
    "clang": (-11, lambda: mix(cut(HITS + "impactMetal_heavy_002.ogg", 0.7, pitch=0.85), cut(HITS + "impactPlate_heavy_001.ogg", 0.5, gain=0.6))),
    "tire_pop": (-9, lambda: mix(cut("25-CC0-bang-sfx/bang_03.ogg", 0.22), cut("100-cc0-sfx-2/sfx100v2_air_01.ogg", 1.1, gain=0.5, at=0.06, fade=0.8))),
    "engine_die": (-9, lambda: mix(cut("25-CC0-bang-sfx/bang_07.ogg", 0.5, gain=0.8), cut(HITS + "impactMetal_heavy_000.ogg", 0.6, pitch=0.6), cut("100-cc0-sfx-2/sfx100v2_air_02.ogg", 1.6, gain=0.5, at=0.15, fade=1.1))),
    # partida: sino de luta, gongo e apito, sem narrador
    "round_go": (-12, lambda: mix(cut(MISC + "bell_01.ogg", 0.35), cut(MISC + "bell_01.ogg", 0.35, at=0.24), cut(MISC + "bell_01.ogg", 1.4, at=0.48))),
    "round_final": (-11, lambda: mix(cut(MISC + "gong_01.ogg", 2.4))),
    "round_won": (-12, lambda: mix(cut(JINGLE + "Steel jingles/jingles_STEEL10.ogg"))),
    "round_lost": (-13, lambda: mix(cut("bb - Slide Whistle (Aug 2021)/Wobble Fall.wav", 1.8, share=0.1))),
    "round_tie": (-13, lambda: mix(cut("bb - Slide Whistle (Aug 2021)/Fast Rise Fall.wav", 1.4, share=0.1))),
    "match_won": (-11, lambda: mix(cut(JINGLE + "Sax jingles/jingles_SAX10.ogg"))),
    "match_lost": (-11, lambda: mix(cut(JINGLE + "Sax jingles/jingles_SAX07.ogg"))),
    "bomb_beep": (-12, lambda: mix(tone(1480, 0.09, decay=14, shape="square"))),
    "bomb_armed": (-11, lambda: mix(*[tone(932, 0.16, at=i * 0.2, decay=4, shape="square") for i in range(3)])),
    "good_news": (-11, lambda: mix(tone(523, 0.2, decay=5), tone(659, 0.2, at=0.1, decay=5), tone(784, 0.5, at=0.2, decay=4))),
    "bad_news": (-11, lambda: mix(tone(392, 0.22, decay=4, shape="square"), tone(311, 0.45, at=0.18, decay=4, shape="square"))),
    # o céu
    "sky_beam": (-6, lambda: mix(cut("100-cc0-sfx-2/sfx100v2_thunder_01.ogg", 3), cut(WAR + "weapons/electrobolt_strong.ogg", 0.7, gain=0.6))),
    "sky_rage": (-5, lambda: mix(cut("80-CC0-creature-SFX/roar_02.ogg", 2, pitch=0.7))),
    # nextbot: um trecho da música boba, torto e estourado
    "nextbot": (-9, lambda: loop(crush(resample(load("opengameart-music-5/goofytheme/goofy_theme.mp3")[: int(7.4 * RATE)], int(5.2 * RATE)), 9, 3))),
    "nextbot_spawn": (-8, lambda: mix(cut("80-CC0-creature-SFX/scream_01.ogg", 1.2, pitch=0.8), cut("25-CC0-bang-sfx/bang_07.ogg", 0.8, gain=0.8))),
    # kart
    "kart_beep": (-11, lambda: mix(tone(440, 0.28, decay=5, shape="square"))),
    "kart_go": (-10, lambda: mix(tone(880, 0.8, decay=3, shape="square"), cut(ARCADE + "Vehicles/ogg/Rev2.ogg", 1.1, gain=0.6))),
    "kart_boost": (-13, lambda: mix(cut("kenney_digitalaudio/Audio/phaserUp3.ogg", 0.5, gain=0.5), cut(WAR + "weapons/rocket_fire_strong.ogg", 0.7, pitch=1.2))),
    "kart_spark": (-17, lambda: mix(cut("kenney_digitalaudio/Audio/powerUp2.ogg", 0.35))),
    "kart_roll": (-16, lambda: mix(*[tone(520 + 130 * (i % 5), 0.07, at=i * 0.085, decay=18, shape="square") for i in range(12)])),
    "kart_item": (-13, lambda: mix(tone(784, 0.1, decay=8, shape="square"), tone(1175, 0.35, at=0.09, decay=7, shape="square"))),
    "kart_box": (-14, lambda: mix(cut(HITS + "impactGlass_light_001.ogg", 0.4), cut(MISC + "plop_01.ogg", 0.2, gain=0.8))),
    "kart_throw": (-14, lambda: mix(cut("Micro Pack - Organic Wooshes/Swish 1.wav", 0.35), cut("bb - Slide Whistle (Aug 2021)/Quick Rise.wav", 0.4, gain=0.5, share=0.1))),
    "kart_spin": (-11, lambda: mix(cut("Starter-Kit-Racing/audio/impact.ogg", 0.5), cut("bb - Slide Whistle (Aug 2021)/Wobble Drop.wav", 1.1, gain=0.6, at=0.05, share=0.1))),
    "kart_bump": (-13, lambda: mix(cut(HITS + "impactPlate_medium_001.ogg", 0.25), cut(HITS + "impactPunch_medium_003.ogg", 0.2))),
    "kart_hop": (-17, lambda: mix(cut(MISC + "spring_01.ogg", 0.28, pitch=1.4))),
    "kart_zap": (-9, lambda: mix(cut(WAR + "weapons/electrobolt_strong.ogg", 0.8), cut("100-cc0-sfx-2/sfx100v2_thunder_01.ogg", 1.8, gain=0.8))),
    "kart_lap": (-12, lambda: mix(*[tone(f, 0.3, at=i * 0.09, decay=6, shape="square") for i, f in enumerate((659, 784, 1047))])),
    "kart_last_lap": (-11, lambda: mix(*[tone(f, 0.22, at=i * 0.1, decay=5, shape="square") for i, f in enumerate((784, 784, 784, 1047, 1319, 1568))])),
    "kart_won": (-11, lambda: mix(*[tone(f, length, at=at, decay=3, shape="square") for f, at, length in ((784, 0, 0.2), (1047, 0.14, 0.2), (1319, 0.28, 0.2), (1568, 0.42, 0.34), (1319, 0.68, 0.2), (1568, 0.82, 1.1))])),
    "kart_done": (-12, lambda: mix(cut(JINGLE + "8-Bit jingles/jingles_NES03.ogg"))),
    # contínuos
    "skid": (-14, lambda: loop(load("Starter-Kit-Racing/audio/skid.ogg"))),
    "motor_car": (-13, lambda: loop(load("Starter-Kit-Racing/audio/engine.ogg"))),
    "motor_kart": (-13, lambda: loop(load("Starter-Kit-Racing/audio/engine-motorcycle.ogg"))),
    # menu e avisos
    "click": (-14, lambda: mix(cut(MISC + "plop_01.ogg", 0.12, pitch=1.6))),
    "ui_hover": (-22, lambda: mix(cut("kenney_uiaudio/Audio/rollover3.ogg", 0.06))),
    "ui_click": (-14, lambda: mix(cut(MISC + "plop_02.ogg", 0.16, pitch=1.2))),
    "ui_tab": (-14, lambda: mix(cut("kenney_rpgaudio/Audio/bookFlip2.ogg", 0.3))),
    "ui_back": (-16, lambda: mix(cut(MISC + "plop_01.ogg", 0.16, pitch=0.8))),
    "ui_toggle": (-13, lambda: mix(cut("kenney_uiaudio/Audio/switch7.ogg", 0.14))),
    "ui_key": (-11, lambda: mix(tone(988, 0.14, decay=16), tone(1319, 0.2, 0.8, at=0.06, decay=14))),
    "ui_ask": (-9, lambda: mix(tone(740, 0.16, decay=10), tone(587, 0.3, at=0.13, decay=8))),
    "ui_confirm": (-9, lambda: mix(tone(659, 0.18, decay=8), tone(988, 0.4, at=0.12, decay=6))),
    "ui_error": (-11, lambda: mix(tone(220, 0.16, decay=5, shape="square"), tone(165, 0.32, at=0.17, decay=5, shape="square"))),
}


def loudness(x):
    n = int(0.04 * RATE)
    y = sosfilt(butter(2, 200, "high", fs=RATE, output="sos"), x)
    return np.sqrt(np.convolve(y**2, np.ones(n) / n, "same")).max()


def save(name, level, x):
    x = x * 10 ** (level / 20) / loudness(x)
    # Pico alto demais amassa de leve em vez de estourar.
    over = np.abs(x) > 0.7
    x[over] = np.sign(x[over]) * (0.7 + 0.28 * np.tanh((np.abs(x[over]) - 0.7) / 0.28))
    pcm = x.astype(np.float32).tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-b:a", "80k", str(OUT / f"{name}.mp3")], input=pcm, check=True)
    print(f"{name:14} {len(x) / RATE:5.2f}s  pico {np.abs(x).max():.2f}")


for name, (level, recipe) in SOUNDS.items():
    if len(sys.argv) < 3 or name in sys.argv[2:]:
        save(name, level, recipe())
