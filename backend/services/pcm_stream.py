"""Native PCM speech streaming helper for WebSocket TTS (/ws/tts)."""

from __future__ import annotations

import asyncio
import logging
import threading
from concurrent.futures import ThreadPoolExecutor, wait
from contextvars import copy_context
from time import perf_counter

from fastapi import HTTPException

logger = logging.getLogger("omnivoice.pcm_stream")

PCM_SAMPLE_RATE = 24000
_NATIVE_PCM_CLEANUP_TIMEOUT_S = 10.0
_native_pcm_lock = threading.Lock()
_native_pcm_worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="native-pcm")


def _cpu_float(wav_tensor):
    import torch

    t = wav_tensor.detach() if isinstance(wav_tensor, torch.Tensor) else torch.as_tensor(wav_tensor)
    if t.device.type != "cpu":
        t = t.cpu()
    if t.dtype != torch.float32:
        t = t.to(torch.float32)
    return t


def _pcm24k(wav_tensor, sample_rate: int) -> bytes:
    """Raw mono 24 kHz int16 LE PCM, resampled from the engine sample rate."""
    import torch

    t = _cpu_float(wav_tensor)
    if t.ndim == 2:
        t = t.mean(dim=0)
    elif t.ndim != 1:
        t = t.reshape(-1)
    if sample_rate != PCM_SAMPLE_RATE:
        import torchaudio.functional as AF

        t = AF.resample(t, sample_rate, PCM_SAMPLE_RATE)
    t = t.clamp(-1.0, 1.0).contiguous()
    pcm = (t * 32767).round().clamp(-32768, 32767).to(torch.int16)
    return pcm.numpy().astype("<i2", copy=False).tobytes()


def _native_pcm_busy() -> HTTPException:
    return HTTPException(
        status_code=429,
        detail="Native speech streaming is busy.",
        headers={"Retry-After": "1", "X-OmniVoice-Retryable": "true"},
    )


async def native_pcm_stream(backend, text, kw, *, timed: bool = False):
    from core import diagnostic_reports
    from services.inference_cancellation import current_cancellation
    from services.model_manager import generate_timeout_s, run_on_gpu_pool_guarded
    from services.tts_backend import EngineBusyError, MLXAudioBackend, engine_in_use
    from services.watermark import mark_synthetic

    diagnostic_epoch = diagnostic_reports.inherited_grant()
    closed = False

    def encode_next():
        if closed:
            return None
        started = perf_counter()
        wav = next(iterator, None)
        if wav is None:
            return None
        rate = backend.sample_rate
        pcm = _pcm24k(mark_synthetic(wav, rate, context="tts_stream.native"), rate)
        return (pcm, perf_counter() - started) if timed else pcm

    def encode_mlx_next():
        step = _native_pcm_worker.submit(copy_context().run, encode_next)
        cancellation = current_cancellation()
        while not wait((step,), timeout=0.05).done:
            if cancellation is not None and cancellation.cancelled.is_set():
                step.cancel()
                return None
        return step.result()

    mlx = isinstance(backend, MLXAudioBackend)
    if not _native_pcm_lock.acquire(blocking=False):
        raise _native_pcm_busy()
    iterator = None
    lease = None
    entered = False

    def close_on_worker():
        nonlocal closed
        closed = True
        try:
            if iterator is not None:
                iterator.close()
        except Exception:
            logger.exception("Native speech stream cleanup failed")
        finally:
            try:
                if entered:
                    lease.__exit__(None, None, None)
            finally:
                _native_pcm_lock.release()

    emitted = False
    cleanup = None
    try:
        lease = engine_in_use(backend, native=True)
        try:
            lease.__enter__()
        except EngineBusyError:
            raise _native_pcm_busy() from None
        entered = True
        iterator = backend.stream_audio(text, **kw)
        while True:
            chunk = await diagnostic_reports.await_owned(
                run_on_gpu_pool_guarded(
                    encode_mlx_next if mlx else encode_next,
                    what="Native TTS generate",
                    executor=None if mlx else _native_pcm_worker,
                    timeout=generate_timeout_s(text, engine=backend),
                ),
                diagnostic_epoch,
            )
            if chunk is None:
                break
            emitted = True
            yield chunk
        if not emitted:
            raise RuntimeError("Native speech generation produced no audio.")
    except Exception as exc:
        if diagnostic_epoch is not None:
            diagnostic_reports.capture_failure(
                "generation", error=exc, engine_id=backend.id, expected_epoch=diagnostic_epoch,
            )
        raise
    finally:
        cleanup = _native_pcm_worker.submit(close_on_worker)
    try:
        await asyncio.wait_for(
            asyncio.shield(asyncio.wrap_future(cleanup)),
            timeout=_NATIVE_PCM_CLEANUP_TIMEOUT_S,
        )
    except asyncio.TimeoutError as exc:
        if timed:
            raise RuntimeError(
                "Native speech cleanup is still pending. Retry once the engine is free."
            ) from exc
        logger.warning("Native speech stream cleanup is still pending; continuing")
