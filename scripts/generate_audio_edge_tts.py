#!/usr/bin/env python3
from __future__ import annotations

"""
Studio-quality Israeli Hebrew batch audio generator for Sound Garden (גן הצלילים)
using Microsoft Neural Hebrew voices (he-IL-HilaNeural / he-IL-AvriNeural) via edge-tts.

Generates crisp local MP3 files into public/audio/{words,syllables,phrases,letters}/
so the app runs 100% locally and offline after generation.
"""

import argparse
import asyncio
import json
import pathlib
import re
import sys
import time

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORD_BANK_PATH = ROOT / "src" / "data" / "wordBank.ts"
PUBLIC_AUDIO = ROOT / "public" / "audio"
STATE_FILE = pathlib.Path("/tmp/sound_garden_edge_tts_done.json")

VOICES = {
    "hila": "he-IL-HilaNeural",
    "avri": "he-IL-AvriNeural",
}


def strip_nikud(s: str) -> str:
    return re.sub(r"[\u0591-\u05C7]", "", s)


def build_jobs() -> list[tuple[str, str, str, str, pathlib.Path]]:
    text = WORD_BANK_PATH.read_text(encoding="utf-8")

    # 1. All 85 vetted words — try exact Nikud first, fallback to Ktiv Male plainWord if needed
    word_matches = re.findall(
        r"makeWord\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'",
        text,
    )
    words = [(wid, nikud_word, plain_word) for wid, _l, _lid, nikud_word, plain_word, _e in word_matches]

    # 2. All 21 Hebrew letters
    letters: list[tuple[str, str, str]] = [
        ("alef", "הָאוֹת אָלֶף", "האות אלף"),
        ("bet", "הָאוֹת בֵּית דְּגוּשָׁה", "האות בית דגושה"),
        ("gimel", "הָאוֹת גִּימֶל", "האות גימל"),
        ("dalet", "הָאוֹת דָּלֶת", "האות דלת"),
        ("he", "הָאוֹת הֵא", "האות הא"),
        ("zayin", "הָאוֹת זַיִן", "האות זין"),
        ("chet", "הָאוֹת חֵית", "האות חית"),
        ("tet", "הָאוֹת טֵית", "האות טית"),
        ("yod", "הָאוֹת יוֹד", "האות יוד"),
        ("kaf", "הָאוֹת כַּף דְּגוּשָׁה", "האות כף דגושה"),
        ("lamed", "הָאוֹת לָמֶד", "האות למד"),
        ("mem", "הָאוֹת מֵם", "האות מם"),
        ("nun", "הָאוֹת נוּן", "האות נון"),
        ("samekh", "הָאוֹת סָמֶךְ", "האות סמך"),
        ("ayin", "הָאוֹת עַיִן", "האות עין"),
        ("pe", "הָאוֹת פֵּא דְּגוּשָׁה", "האות פא דגושה"),
        ("tsadi", "הָאוֹת צָדִי", "האות צדי"),
        ("qof", "הָאוֹת קוֹף", "האות קוף"),
        ("resh", "הָאוֹת רֵישׁ", "האות ריש"),
        ("shin", "הָאוֹת שִׁין", "האות שין"),
        ("tav", "הָאוֹת תָּו", "האות תו"),
    ]

    # 3. All 30 Syllable Rocket CV syllables
    syllables: list[tuple[str, str, str]] = [
        ("ב_a", "בָּא", "בא"),
        ("ב_o", "בּוֹ", "בו"),
        ("ב_i", "בִּי", "בי"),
        ("ג_a", "גָּה", "גה"),
        ("ג_o", "גוֹ", "גו"),
        ("ג_i", "גִּי", "גי"),
        ("ד_a", "דָּה", "דה"),
        ("ד_o", "דּוֹ", "דו"),
        ("ד_i", "דִּי", "די"),
        ("ל_a", "לָה", "לה"),
        ("ל_o", "לֹא", "לא"),
        ("ל_i", "לִי", "לי"),
        ("מ_a", "מָה", "מה"),
        ("מ_o", "מוֹ", "מו"),
        ("מ_i", "מִי", "מי"),
        ("נ_a", "נָה", "נה"),
        ("נ_o", "נוֹ", "נו"),
        ("נ_i", "נִי", "ני"),
        ("ס_a", "סָה", "סה"),
        ("ס_o", "סוֹ", "סו"),
        ("ס_i", "סִי", "סי"),
        ("פ_a", "פָּה", "פה"),
        ("פ_o", "פֹּה", "פו"),
        ("פ_i", "פִּי", "פי"),
        ("ר_a", "רָה", "רה"),
        ("ר_o", "רוֹ", "רו"),
        ("ר_i", "רִי", "רי"),
        ("ת_a", "תָּה", "תה"),
        ("ת_o", "תוֹ", "תו"),
        ("ת_i", "תִּי", "תי"),
    ]

    # 4. All 6 encouragement & prompt phrases
    phrases: list[tuple[str, str, str]] = [
        ("prompt_intro", "תְּבִיאִי לִי מַשֶּׁהוּ שֶׁמַּתְחִיל בַּצְּלִיל שֶׁל", "תביאי לי משהו שמתחיל בצליל של"),
        ("correct_1", "כָּל הַכָּבוֹד! אֵיזֶה יֹפִי!", "כל הכבוד! איזה יופי!"),
        ("correct_2", "מְעֻלֶּה! הִצְלַחְתְּ!", "מעולה! הצלחת!"),
        ("correct_3", "וָואוּ! אֵיזוֹ חֲכָמָה!", "וואו! איזו חכמה!"),
        ("wrong_1", "אוּפְּס, בּוֹאִי נַקְשִׁיב שׁוּב וּנְנַסֶּה!", "אופס, בואי נקשיב שוב וננסה!"),
        ("victory", "יֵשׁ! כָּל הַכָּבוֹד! הִצְלַחְתְּ אֶת הַכֹּל!", "יש! כל הכבוד! הצלחת את הכל!"),
    ]

    jobs: list[tuple[str, str, str, str, pathlib.Path]] = []
    for pid, p1, p2 in phrases:
        jobs.append(("phrases", pid, p1, p2, PUBLIC_AUDIO / "phrases" / f"{pid}.mp3"))
    for lid, l1, l2 in letters:
        jobs.append(("letters", lid, l1, l2, PUBLIC_AUDIO / "letters" / f"{lid}.mp3"))
    for wid, w1, w2 in words:
        jobs.append(("words", wid, w1, w2, PUBLIC_AUDIO / "words" / f"{wid}.mp3"))
    for sid, s1, s2 in syllables:
        jobs.append(("syllables", sid, s1, s2, PUBLIC_AUDIO / "syllables" / f"{sid}.mp3"))

    return jobs


def load_done(voice: str, force: bool) -> set[str]:
    if force or not STATE_FILE.exists():
        return set()
    try:
        data = json.loads(STATE_FILE.read_text(encoding="utf-8"))
        if data.get("voice") == voice and isinstance(data.get("done"), list):
            return set(data["done"])
    except Exception:
        pass
    return set()


def save_done(voice: str, done: set[str]) -> None:
    STATE_FILE.write_text(
        json.dumps({"voice": voice, "done": sorted(done)}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


async def generate_all(
    voice: str,
    rate: str,
    pitch: str,
    concurrency: int,
    force: bool,
) -> None:
    jobs = build_jobs()
    total = len(jobs)
    done_set = load_done(voice, force)
    sem = asyncio.Semaphore(concurrency)
    failed: list[str] = []
    t0 = time.time()

    async def worker(
        cat: str,
        item_id: str,
        primary_text: str,
        fallback_text: str,
        out_path: pathlib.Path,
    ) -> None:
        key = f"{cat}/{item_id}"
        if key in done_set and out_path.exists() and out_path.stat().st_size > 256:
            return

        out_path.parent.mkdir(parents=True, exist_ok=True)
        async with sem:
            last_err = ""
            # Attempts 0-1 use exact Nikud; attempts 2-4 fall back to Ktiv Male plain Hebrew
            candidates = [primary_text, primary_text, fallback_text, fallback_text, strip_nikud(primary_text)]
            for attempt, spoken in enumerate(candidates):
                try:
                    comm = edge_tts.Communicate(
                        spoken,
                        voice=voice,
                        rate=rate,
                        pitch=pitch,
                    )
                    tmp_path = out_path.with_suffix(".tmp.mp3")
                    await comm.save(str(tmp_path))
                    if tmp_path.exists() and tmp_path.stat().st_size > 256:
                        tmp_path.replace(out_path)
                        done_set.add(key)
                        save_done(voice, done_set)
                        print(f"[{len(done_set)}/{total}] OK {key}.mp3 <- {spoken}", flush=True)
                        await asyncio.sleep(0.15)
                        return
                    last_err = "Empty audio file"
                except Exception as exc:
                    last_err = str(exc)
                await asyncio.sleep(1.0 * (attempt + 1))

            failed.append(f"{key}: {last_err}")
            print(f"FAIL {key}: {last_err}", flush=True)

    await asyncio.gather(*(worker(*job) for job in jobs))

    elapsed = time.time() - t0
    print(
        f"\nFinished in {elapsed:.1f}s — completed: {len(done_set)}/{total}, failed: {len(failed)}",
        flush=True,
    )
    if failed:
        print("Failures:\n" + "\n".join(failed), flush=True)
        sys.exit(1)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Israeli Hebrew Neural MP3s for Sound Garden")
    parser.add_argument(
        "--voice",
        choices=["hila", "avri"],
        default="hila",
        help="Israeli Hebrew neural voice: hila (female, warm & bright) or avri (male, warm)",
    )
    parser.add_argument("--rate", default="-8%", help="Speech rate (default -8%% for clear toddler pace)")
    parser.add_argument("--pitch", default="+2Hz", help="Subtle warm pitch adjustment")
    parser.add_argument("--concurrency", type=int, default=2, help="Parallel synthesis requests")
    parser.add_argument("--force", action="store_true", help="Regenerate all files from scratch")
    args = parser.parse_args()

    voice_id = VOICES[args.voice]
    print(
        f"Generating Israeli Hebrew MP3s with {voice_id} (rate={args.rate}, pitch={args.pitch}, concurrency={args.concurrency})...",
        flush=True,
    )
    asyncio.run(generate_all(voice_id, args.rate, args.pitch, args.concurrency, args.force))


if __name__ == "__main__":
    main()
