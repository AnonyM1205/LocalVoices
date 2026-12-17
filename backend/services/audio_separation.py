"""Demucs two-stem vocal separation for audio clips."""

from __future__ import annotations

import asyncio
import importlib.util
import logging
import os
import sys

logger = logging.getLogger("omnivoice.audio_separation")


def separation_available() -> bool:
    """Whether the Demucs separation model package is installed."""
    return importlib.util.find_spec("demucs") is not None


async def separate_vocals(track: str, workdir: str, *, offline: bool = False) -> "tuple[str, str] | None":
    """Demucs two-stem split of ``track`` into ``(vocals, background)`` WAVs.

    Returns ``None`` when Demucs is missing or fails. ``offline`` keeps
    Demucs' Hugging Face loader on its local cache.
    """
    if not separation_available():
        return None
    from services.ffmpeg_utils import run_ffmpeg
    from services.model_manager import get_best_device

    try:
        rc, _out, _err = await run_ffmpeg(
            [
                sys.executable, "-m", "demucs.separate", "--two-stems", "vocals", "-n", "htdemucs",
                "-d", get_best_device(), track, "-o", workdir,
            ],
            timeout=1800.0,
            **({"env": {**os.environ, "HF_HUB_OFFLINE": "1"}} if offline else {}),
        )
    except asyncio.TimeoutError:
        logger.warning("Demucs timed out during vocal separation")
        return None
    stem_dir = os.path.join(workdir, "htdemucs", os.path.splitext(os.path.basename(track))[0])
    vocals = os.path.join(stem_dir, "vocals.wav")
    background = os.path.join(stem_dir, "no_vocals.wav")
    if rc != 0 or not (os.path.isfile(vocals) and os.path.isfile(background)):
        logger.warning("Demucs failed during vocal separation (rc=%s)", rc)
        return None
    return vocals, background
