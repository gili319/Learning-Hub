#!/usr/bin/env python3
from __future__ import annotations

"""
Batch audio generator for Sound Garden (גן הצלילים) using the local VoiceStudio API
(http://localhost:3900).

Generates crisp local MP3 files into:
  - public/audio/words/{wordId}.mp3
  - public/audio/syllables/{consonant}_{vowel}.mp3
  - public/audio/phrases/{phraseId}.mp3
  - public/audio/letters/{letterId}.mp3

Existing files are skipped automatically unless --force is passed.
"""

import argparse
import json
import mimetypes
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORD_BANK_PATH = ROOT / "src" / "data" / "wordBank.ts"
PUBLIC_AUDIO = ROOT / "public" / "audio"
DEFAULT_BASE_URL = "http://localhost:3900"


def encode_multipart_formdata(fields: dict[str, str]) -> tuple[bytes, str]:
    boundary = f"----VoiceStudioBoundary{uuid.uuid4().hex}"
    lines: list[bytes] = []
    for name, value in fields.items():
        lines.append(f"--{boundary}".encode("utf-8"))
        lines.append(f'Content-Disposition: form-data; name="{name}"'.encode("utf-8"))
        lines.append(b"")
        lines.append(value.encode("utf-8"))
    lines.append(f"--{boundary}--".encode("utf-8"))
    lines.append(b"")
    body = b"\r\n".join(lines)
    content_type = f"multipart/form-data; boundary={boundary}"
    return body, content_type


def pick_profile_id(base_url: str, requested_id: str | None) -> tuple[str, str]:
    with urllib.request.urlopen(f"{base_url}/profiles", timeout=15) as resp:
        profiles = json.loads(resp.read().decode("utf-8"))

    if requested_id:
        for p in profiles:
            if p.get("id") == requested_id or p.get("name") == requested_id:
                return p["id"], p["name"]
        raise SystemExit(f"Profile '{requested_id}' not found in VoiceStudio.")

    # Prefer the user's own cloned voice (is_demo == 0)
    for p in profiles:
        if not p.get("is_demo"):
            return p["id"], p["name"]

    if not profiles:
        raise SystemExit("No voice profiles found in VoiceStudio.")
    return profiles[0]["id"], profiles[0]["name"]


def parse_word_bank() -> tuple[list[tuple[str, str]], list[tuple[str, str]], list[tuple[str, str]], list[tuple[str, str]]]:
    text = WORD_BANK_PATH.read_text(encoding="utf-8")

    # 1. Words: makeWord('id', 'letter', 'letterId', 'word', 'plainWord', 'emoji', ...)
    word_matches = re.findall(
        r"makeWord\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'",
        text,
    )
    words = [(wid, plain_word) for wid, _l, _lid, _w, plain_word, _e in word_matches]

    # 2. Letters: extract letterId & natural spoken Hebrew prompt
    # Keep concise and natural so it works both standalone (Trucks/Detective) and after prompt_intro
    letter_prompts: list[tuple[str, str]] = [
        ("alef", "האות אלף, אה"),
        ("bet", "האות בית דגושה, בְּ"),
        ("gimel", "האות גימל, גְּ"),
        ("dalet", "האות דלת, דְּ"),
        ("he", "האות הא, הַ"),
        ("zayin", "האות זין, זְ"),
        ("chet", "האות חית, חְ"),
        ("tet", "האות טית, טְ"),
        ("yod", "האות יוד, יְ"),
        ("kaf", "האות כף דגושה, קְ"),
        ("lamed", "האות למד, לְ"),
        ("mem", "האות מם, מְ"),
        ("nun", "האות נון, נְ"),
        ("samekh", "האות סמך, סְ"),
        ("ayin", "האות עין, אה"),
        ("pe", "האות פא דגושה, פְּ"),
        ("tsadi", "האות צדי, צְ"),
        ("qof", "האות קוף, קְ"),
        ("resh", "האות ריש, רְ"),
        ("shin", "האות שין, שְׁ"),
        ("tav", "האות תו, תְּ"),
    ]

    # 3. Syllables for Syllable Rocket (10 starter consonants x 3 vowels)
    syllables: list[tuple[str, str]] = [
        ("ב_a", "בא"),
        ("ב_o", "בו"),
        ("ב_i", "בי"),
        ("ג_a", "גה"),
        ("ג_o", "גו"),
        ("ג_i", "גי"),
        ("ד_a", "דה"),
        ("ד_o", "דו"),
        ("ד_i", "די"),
        ("ל_a", "לה"),
        ("ל_o", "לא"),
        ("ל_i", "לי"),
        ("מ_a", "מה"),
        ("מ_o", "מו"),
        ("מ_i", "מי"),
        ("נ_a", "נה"),
        ("נ_o", "נו"),
        ("נ_i", "ני"),
        ("ס_a", "סה"),
        ("ס_o", "סו"),
        ("ס_i", "סי"),
        ("פ_a", "פה"),
        ("פ_o", "פו"),
        ("פ_i", "פי"),
        ("ר_a", "רה"),
        ("ר_o", "רו"),
        ("ר_i", "רי"),
        ("ת_a", "תה"),
        ("ת_o", "תו"),
        ("ת_i", "תי"),
    ]

    # 4. Encouragement phrases
    phrases: list[tuple[str, str]] = [
        ("prompt_intro", "תביאי לי משהו שמתחיל בצליל של"),
        ("correct_1", "כל הכבוד! איזה יופי!"),
        ("correct_2", "מעולה! הצלחת!"),
        ("correct_3", "וואו! איזו חכמה!"),
        ("wrong_1", "אופס, בואי נקשיב שוב וננסה!"),
        ("victory", "יש! כל הכבוד! הצלחת את הכל!"),
    ]

    return words, syllables, phrases, letter_prompts


def generate_one(
    base_url: str,
    profile_id: str,
    text: str,
    out_mp3: pathlib.Path,
    speed: str = "0.95",
) -> float:
    body, content_type = encode_multipart_formdata(
        {
            "text": text,
            "profile_id": profile_id,
            "language": "Hebrew",
            "trim_engine_silence": "true",
            "denoise": "true",
            "speed": speed,
        }
    )
    req = urllib.request.Request(
        f"{base_url}/generate",
        data=body,
        headers={"Content-Type": content_type},
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=90) as resp:
        wav_bytes = resp.read()
        audio_id = resp.headers.get("x-audio-id")
        duration = float(resp.headers.get("x-audio-duration", "0") or "0")

    out_mp3.parent.mkdir(parents=True, exist_ok=True)

    # Prefer lightweight MP3 from VoiceStudio's /audio/{id}.mp3 endpoint
    if audio_id:
        try:
            with urllib.request.urlopen(f"{base_url}/audio/{audio_id}.mp3", timeout=30) as mp3_resp:
                mp3_bytes = mp3_resp.read()
            if len(mp3_bytes) > 512:
                out_mp3.write_bytes(mp3_bytes)
                return duration
        except Exception:
            pass

    # Fallback: write WAV directly
    out_wav = out_mp3.with_suffix(".wav")
    out_wav.write_bytes(wav_bytes)
    return duration


def main() -> None:
    parser = argparse.ArgumentParser(description="Batch generate Sound Garden audio via VoiceStudio")
    parser.add_argument("--url", default=DEFAULT_BASE_URL, help="VoiceStudio base URL")
    parser.add_argument("--profile", default=None, help="VoiceStudio profile ID or name")
    parser.add_argument("--force", action="store_true", help="Overwrite existing audio files")
    parser.add_argument(
        "--only",
        choices=["all", "words", "syllables", "phrases", "letters"],
        default="all",
        help="Generate only one category",
    )
    args = parser.parse_args()

    profile_id, profile_name = pick_profile_id(args.url, args.profile)
    print(f"Using VoiceStudio profile: {profile_name} ({profile_id})", flush=True)

    words, syllables, phrases, letters = parse_word_bank()

    jobs: list[tuple[str, str, str, pathlib.Path]] = []
    if args.only in ("all", "phrases"):
        for pid, ptext in phrases:
            jobs.append(("phrases", pid, ptext, PUBLIC_AUDIO / "phrases" / f"{pid}.mp3"))
    if args.only in ("all", "letters"):
        for lid, ltext in letters:
            jobs.append(("letters", lid, ltext, PUBLIC_AUDIO / "letters" / f"{lid}.mp3"))
    if args.only in ("all", "words"):
        for wid, wtext in words:
            jobs.append(("words", wid, wtext, PUBLIC_AUDIO / "words" / f"{wid}.mp3"))
    if args.only in ("all", "syllables"):
        for sid, stext in syllables:
            jobs.append(("syllables", sid, stext, PUBLIC_AUDIO / "syllables" / f"{sid}.mp3"))

    total = len(jobs)
    generated = 0
    skipped = 0
    failed: list[str] = []
    t0 = time.time()

    for idx, (cat, item_id, spoken_text, out_path) in enumerate(jobs, start=1):
        if not args.force and (out_path.exists() or out_path.with_suffix(".wav").exists()):
            skipped += 1
            continue

        ok = False
        last_err = ""
        for attempt in range(1, 3):
            try:
                dur = generate_one(args.url, profile_id, spoken_text, out_path)
                generated += 1
                print(
                    f"[{idx}/{total}] OK {cat}/{item_id}.mp3 ({dur:.2f}s) <- {spoken_text}",
                    flush=True,
                )
                ok = True
                break
            except (urllib.error.URLError, TimeoutError, Exception) as exc:
                last_err = str(exc)
                time.sleep(1.0)

        if not ok:
            failed.append(f"{cat}/{item_id}: {last_err}")
            print(f"[{idx}/{total}] FAIL {cat}/{item_id}: {last_err}", flush=True)

    elapsed = time.time() - t0
    print(
        f"\nDone in {elapsed:.1f}s — generated: {generated}, skipped: {skipped}, failed: {len(failed)}",
        flush=True,
    )
    if failed:
        print("Failures:\n" + "\n".join(failed), flush=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
