#!/usr/bin/env python3
"""Generate an original, consistent elderly Santa voice and publish only complete tracks."""
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HTML = ROOT / "index.html"
OUT = ROOT / "voice"
REF = ROOT / "voice-reference"
VOICE_REVISION = "grandfather-v3-mandarin"
SPEAKER = "Uncle_Fu"
DESIGN = (
    "请使用标准普通话（国语），不要使用粤语、广东话或任何方言。"
    "像一位七十岁左右的老爷爷，男性嗓音，低沉浑厚，略带自然的岁月感，"
    "亲切、慈祥、温暖地给四岁小朋友讲故事。语速从容，每个字清楚，语调自然有起伏，"
    "不要像播音员、导航或机器人。遇到哈哈时自然轻笑，不要逐字朗读。"
)
SAMPLE_RATE = 24000

def run(*args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)

def get_story():
    html = HTML.read_text(encoding="utf-8")
    start = html.index("const name=")
    end = html.index("let state=", start)
    js = html[start:end] + "\nprocess.stdout.write(JSON.stringify(data));"
    return json.loads(subprocess.check_output(["node", "-e", js], text=True))

def digest(chapter):
    return hashlib.sha256(json.dumps(chapter, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()

def model(kind):
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(int(os.environ.get("OMP_NUM_THREADS", "4")))
    torch.manual_seed(20261225)
    ident = "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice"
    print("Loading", ident, flush=True)
    return Qwen3TTSModel.from_pretrained(ident, device_map="cpu", dtype=torch.float32, attn_implementation="sdpa")

def clean_audio(wave, sr, *, minimum=.35, maximum=40):
    import numpy as np
    w = np.asarray(wave, dtype=np.float32).squeeze()
    if w.ndim != 1 or not np.isfinite(w).all() or len(w)/sr < minimum or len(w)/sr > maximum:
        raise ValueError("Invalid generated waveform")
    peak = float(np.max(np.abs(w)))
    if peak < .008:
        raise ValueError("Generated voice is silent")
    # Remove only long model-added silence; preserve natural breathing and inflection.
    active = np.flatnonzero(np.abs(w) > max(peak*.015, .002))
    if len(active):
        start = max(0, active[0]-int(sr*.045))
        end = min(len(w), active[-1]+int(sr*.075))
        w = w[start:end]
    rms = float(np.sqrt(np.mean(w*w)))
    w = w * min(.13/max(rms, .001), .90/max(float(np.max(np.abs(w))), .001), 3.0)
    fade = min(int(sr*.008), len(w)//2)
    if fade:
        w[:fade] *= np.linspace(0, 1, fade)
        w[-fade:] *= np.linspace(1, 0, fade)
    return w

def pitch_summary(w, sr):
    """Estimate modal voiced F0; prefer genuinely low male-register references."""
    import numpy as np
    from scipy.signal import correlate, find_peaks, resample_poly
    g = math.gcd(sr, 8000)
    y = resample_poly(w, 8000//g, sr//g)
    n = 400
    pitches = []
    for start in range(0, len(y)-n, 160):
        frame = y[start:start+n]
        if np.sqrt(np.mean(frame**2)) < .015:
            continue
        frame = (frame-frame.mean())*np.hanning(n)
        ac = correlate(frame, frame, mode="full", method="fft")[n-1:]
        if ac[0] <= 1e-8:
            continue
        ac /= ac[0]
        low, high = 32, 114
        peaks, _ = find_peaks(ac[low:high+1])
        if not len(peaks):
            continue
        best = max(ac[low+peaks])
        valid = [int(low+p) for p in peaks if ac[low+p] >= max(.35, best*.88)]
        if valid:
            pitches.append(8000/min(valid))
    if len(pitches) < 10:
        return None
    return float(np.median(pitches))

def mandarin_text(line):
    from opencc import OpenCC
    return OpenCC("t2s").convert(line.replace("霍霍霍！", "哈哈！"))

def pronunciation(text):
    from pypinyin import lazy_pinyin, Style
    from opencc import OpenCC
    text = OpenCC("t2s").convert(text)
    text = re.sub(r"[^\u3400-\u9fff]", "", text).replace("哈", "")
    return lazy_pinyin(text, style=Style.NORMAL)

def edit_distance(a,b):
    row = list(range(len(b)+1))
    for i,x in enumerate(a,1):
        nxt=[i]
        for j,y in enumerate(b,1):
            nxt.append(min(nxt[-1]+1,row[j]+1,row[j-1]+(x!=y)))
        row=nxt
    return row[-1]

def mandarin_recognizer():
    from transformers import pipeline
    return pipeline("automatic-speech-recognition", model="jonatasgrosman/wav2vec2-large-xlsr-53-chinese-zh-cn", device=-1)

def mandarin_check(asr,w,spoken):
    from scipy.signal import resample_poly
    expected = pronunciation(spoken)
    result = asr({"array":resample_poly(w,2,3), "sampling_rate":16000})["text"]
    actual = pronunciation(result)
    errors = edit_distance(expected, actual)
    rate = errors / max(1,len(expected))
    print("Mandarin pronunciation check:", repr(spoken), "=>", repr(result), "error rate", round(rate,3),flush=True)
    # Mandarin-trained acoustic recognition is a screening test, not conclusive dialect or age identification.
    if not actual or errors > max(2, int(len(expected)*.42)):
        raise ValueError(f"Mandarin ASR mismatch {errors}/{len(expected)}")
    return {"expectedSyllables":len(expected), "errors":errors, "recognized":result}

def reference():
    raise RuntimeError("Reference cloning disabled; fixed Mandarin male preset required.")

def slow_naturally(w, spoken):
    import numpy as np
    # Tempo adjustment preserves the original pitch/formants instead of artificially deepening the voice.
    chars = len(re.findall(r"[\u3400-\u9fff]", spoken))
    current_rate = chars / max(len(w)/SAMPLE_RATE, .1)
    tempo = min(1.0, max(.80, 3.65/max(current_rate,.1)))
    proc = subprocess.run(
        ["ffmpeg","-hide_banner","-loglevel","error","-f","f32le","-ar",str(SAMPLE_RATE),"-ac","1",
         "-i","pipe:0","-af",f"atempo={tempo:.5f}","-f","f32le","pipe:1"],
        input=w.astype("<f4",copy=False).tobytes(), stdout=subprocess.PIPE, check=True)
    out = np.frombuffer(proc.stdout,dtype="<f4").copy()
    if not len(out) or not np.isfinite(out).all():
        raise ValueError("Tempo adjustment produced invalid audio")
    return out

def chapter(p):
    import numpy as np
    import soundfile as sf
    import torch
    story = get_story()[p]
    OUT.mkdir(parents=True, exist_ok=True)
    m = model("custom")
    asr = mandarin_recognizer()
    checks = []
    parts = []
    shots = []
    pos = 0
    for i, (secs, line, scene, pose) in enumerate(story):
        lead = .07 if line else 0
        speech_start = pos/SAMPLE_RATE + lead
        speech_end = speech_start
        if line:
            # More natural punctuation for actual spoken laughter; caption remains unchanged.
            spoken = mandarin_text(line)
            for attempt in range(4):
                try:
                    torch.manual_seed(20261225+p*100+i+attempt*1000)
                    wavs, sr = m.generate_custom_voice(text=spoken, language="Chinese", speaker=SPEAKER, instruct=DESIGN, max_new_tokens=min(768,max(240,len(spoken)*12+96)))
                    w = clean_audio(wavs[0], sr)
                    if sr != SAMPLE_RATE:
                        from scipy.signal import resample_poly
                        g = math.gcd(sr, SAMPLE_RATE)
                        w = resample_poly(w, SAMPLE_RATE//g, sr//g).astype(np.float32)
                    w = slow_naturally(w, spoken)
                    # Gross truncation check only, not a substitute for listening/ASR.
                    if len(w)/SAMPLE_RATE < max(.4, len(spoken)*.07):
                        raise ValueError("Suspiciously short narration")
                    check = mandarin_check(asr,w,spoken)
                    check["shot"] = i
                    check["medianF0"] = pitch_summary(w,SAMPLE_RATE)
                    checks.append(check)
                    break
                except Exception as e:
                    print("Retry", p, i, attempt, str(e), flush=True)
                    if attempt == 3:
                        raise
            speech_end = speech_start + len(w)/SAMPLE_RATE
            # Let the recording drive every narrated shot. No padding to old storyboard durations.
            tail = .32
            if line.endswith(("？","?")):
                tail = .68
            if scene in ("letterOpen",):
                tail = max(tail, .4)
            clip = np.concatenate([np.zeros(round(lead*SAMPLE_RATE), np.float32), w, np.zeros(round(tail*SAMPLE_RATE),np.float32)])
        else:
            # Keep visual-only transitions, but shorten dead air between spoken lines.
            silent_seconds = {"letterFly":2.7, "letterPaper":1.5, "clue":1.6}.get(scene, 1.4)
            clip = np.zeros(round(silent_seconds*SAMPLE_RATE), np.float32)
        shots.append({"start": round(pos/SAMPLE_RATE,4), "speechStart": round(speech_start,4), "speechEnd": round(speech_end,4)})
        pos += len(clip)
        parts.append(clip)
        print(f"Chapter {p}, shot {i+1}/{len(story)}, track {pos/SAMPLE_RATE:.1f}s", flush=True)
    with tempfile.TemporaryDirectory() as td:
        wav = Path(td)/"track.wav"
        sf.write(wav, np.concatenate(parts), SAMPLE_RATE, subtype="PCM_16")
        run("ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav), "-codec:a", "libmp3lame", "-b:a", "96k", str(OUT/f"chapter-{p}.mp3"))
    meta = {"file": f"chapter-{p}.mp3", "duration": round(pos/SAMPLE_RATE,4), "storyHash": digest(story), "voiceRevision": VOICE_REVISION, "speaker": SPEAKER, "mandarinChecks":checks, "shots": shots}
    (OUT/f"chapter-{p}.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")

def validate():
    story = get_story()
    chapters = []
    for p, s in enumerate(story):
        meta = json.loads((OUT/f"chapter-{p}.json").read_text(encoding="utf-8"))
        assert meta["storyHash"] == digest(s), "Story changed while narration generated"
        assert meta.get("voiceRevision") == VOICE_REVISION, "Stale narration artifact"
        assert meta["speaker"] == SPEAKER
        assert len(meta["mandarinChecks"]) == sum(bool(row[1]) for row in s)
        assert all(c["errors"] <= max(2,int(c["expectedSyllables"]*.42)) for c in meta["mandarinChecks"])
        assert sum(c["errors"] for c in meta["mandarinChecks"]) / max(1,sum(c["expectedSyllables"] for c in meta["mandarinChecks"])) <= .32, "Chapter Mandarin recognition error rate too high"
        assert len(meta["shots"]) == len(s)
        assert meta["shots"][0]["start"] == 0
        f = OUT/meta["file"]
        assert f.stat().st_size > 10000
        duration = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(f)], text=True))
        assert abs(duration-meta["duration"]) < .3
        run("ffmpeg", "-v", "error", "-i", str(f), "-f", "null", "-")
        for i, (shot, row) in enumerate(zip(meta["shots"],s)):
            end = meta["shots"][i+1]["start"] if i+1<len(s) else meta["duration"]
            assert shot["start"] <= shot["speechStart"] <= shot["speechEnd"] <= end+.001
            assert end > shot["start"]
            if row[1]:
                assert shot["speechEnd"]-shot["speechStart"] >= .35
                if i+1<len(s) and s[i+1][1]:
                    gap=meta["shots"][i+1]["speechStart"]-shot["speechEnd"]
                    assert .20 <= gap <= .85, f"Excessive narration pause: {p}/{i}: {gap}"
        chapters.append(meta)
    version=hashlib.sha256(b"".join((OUT/c["file"]).read_bytes() for c in chapters)).hexdigest()[:16]
    manifest={"version":version,"chapters":chapters,"voice":"Qwen3-TTS Uncle_Fu Mandarin mature male", "voiceRevision":VOICE_REVISION, "language":"cmn", "speaker":SPEAKER}
    (OUT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print("All five narration tracks decode and match the story; version",version,flush=True)

def activate():
    manifest = (OUT/"manifest.json").read_text(encoding="utf-8")
    html = HTML.read_text(encoding="utf-8")
    # JS can change without re-recording the narration. Cache these assets independently.
    player_version = hashlib.sha256((ROOT/"voice-player.js").read_bytes()).hexdigest()[:16]
    # Remove browser TTS implementation. Keep initial cover() safe before recorded player initializes.
    if 'id="santa-voice-manifest"' not in html:
        a,b=html.index("function stop(){"),html.index("function ding(){")
        html=html[:a]+"function stop(){run++;clearTimeout(timer);clearTimeout(watchdog);paused=false;document.body.classList.remove('paused')}\n"+html[b:]
        a,b=html.index("function play(n){"),html.index("function finish(){")
        html=html[:a]+"function play(n){console.warn('Recorded audio player is loading')}\nfunction togglePause(){}\n"+html[b:]
        html=html.replace("</script></body></html>","</script>\n<script type=\"application/json\" id=\"santa-voice-manifest\">"+manifest+"</script>\n<script src=\"voice-player.js?v="+player_version+"\"></script></body></html>")
    else:
        html=re.sub(r'(<script type="application/json" id="santa-voice-manifest">).*?(</script>)',lambda x:x.group(1)+manifest+x.group(2),html,flags=re.S)
        html=re.sub(r'voice-player\.js\?v=[a-f0-9]+',"voice-player.js?v="+player_version,html)
    assert "speechSynthesis" not in html
    assert 'id="santa-voice-manifest"' in html
    script=html.split("<script>",1)[1].split("</script>",1)[0]
    with tempfile.TemporaryDirectory() as td:
        f=Path(td)/"check.js"
        f.write_text(script, encoding="utf-8")
        run("node","--check",str(f))
    run("node","--check",str(ROOT/"voice-player.js"))
    HTML.write_text(html,encoding="utf-8")
    print("Recorded voice player activated; browser synthesis removed.",flush=True)

if __name__ == "__main__":
    cmd=sys.argv[1]
    if cmd=="reference": reference()
    elif cmd=="chapter": chapter(int(sys.argv[2]))
    elif cmd=="validate": validate()
    elif cmd=="activate": activate()
    else: raise SystemExit("Unknown command")
