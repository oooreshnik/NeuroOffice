"""Process the two local Tembr stems only. No network, TTS or music."""
import json
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, resample_poly

BASE = Path(__file__).resolve().parent
SR = 48000
CUES = {
    "open": [
        ("Ну", .03, .20), ("всё.", .20, .75), ("В", .95, 1.08),
        ("этом", 1.08, 1.43), ("году", 1.43, 1.82), ("точно!", 1.92, 2.48),
    ],
    "friend": [
        ("Друг", .02, .35), ("мой,", .35, .89), ("давай", 1.21, 1.55),
        ("в", 1.55, 1.61), ("этот", 1.61, 1.77), ("раз", 1.77, 2.12),
        ("не", 2.13, 2.31), ("только", 2.34, 2.63), ("цифру", 2.64, 3.06),
        ("поменяем.", 3.08, 3.70),
    ],
}

def highpass(x, f):
    return sosfilt(butter(2, f, fs=SR, btype="high", output="sos"), x)

def rms(x):
    return np.sqrt(np.mean(x ** 2))

def process(stem, name):
    rate, x = read(stem)
    assert x.dtype == np.int16 and x.ndim == 1
    x = highpass(resample_poly(x.astype(float) / 32768, SR, rate), 85)
    # Same focus as studio/stars4/score.py: clear, direct Will and mild de-essing.
    # Preserve syllables and timing; no ring modulation, harsh clipping or doubling.
    high = highpass(x, 5400)
    env = np.sqrt(np.convolve(high ** 2, np.ones(640) / 640, "same"))
    x -= high * np.clip((env - .01) * 6, 0, .39)
    x[:150] *= np.linspace(0, 1, 150)
    x[-350:] *= np.linspace(1, 0, 350)
    x *= min(.108 / rms(x), .83 / np.max(np.abs(x)))
    write(BASE / f"{name}.wav", SR, np.rint(x * 32767).astype("int16"))
    levels = np.sqrt(np.mean(x.reshape(-1, SR // 100) ** 2, axis=1))
    normalized = np.clip((levels - .004) / np.percentile(levels, 94), 0, 1) ** .68
    envelope = np.convolve(normalized, [0.12,0.22,0.32,0.22,0.12], "same")
    print(name, len(x)/SR, "RMS", round(20*np.log10(rms(x)), 2), "peak", round(20*np.log10(np.max(np.abs(x))), 2))
    return {
        "duration": len(x) / SR, "words": CUES[name],
        "mouth_100hz": np.round(envelope, 3).tolist(),
    }

if __name__ == "__main__":
    result = {
        "timing": "Relative seconds per stem. Word boundaries estimated locally from phonetics and spectrum. Mouth envelope measured every 10 ms.",
        "sample_rate": SR,
        **{name: process(BASE / f"{i:03d}-stem.wav", name)
           for i, name in enumerate(CUES, 1)},
    }
    (BASE / "voice-cues.json").write_text(json.dumps(result, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")
