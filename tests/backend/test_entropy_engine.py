import pytest

from app.core.config import Settings
from app.providers.qrng_provider import (
    ANUQRNGProvider,
    GenericHTTPQRNGProvider,
    QRNGProviderError,
)
from app.services.entropy_engine import entropy_engine


def test_diagnostics_pass_on_csprng_sample():
    acq = entropy_engine.acquire_raw_sample("csprng", 1024)
    bits = entropy_engine.bytes_to_bits(acq.raw_bytes, limit=1024)
    diag = entropy_engine.run_diagnostics(bits)
    assert diag.bit_count == 1024
    assert diag.ones_count + diag.zeros_count == 1024
    assert 0.35 <= diag.ones_ratio <= 0.65
    assert diag.shannon_entropy_per_bit > 0.9
    assert len(diag.byte_histogram) == 16


def test_diagnostics_detects_biased_constant_stream():
    diag = entropy_engine.run_diagnostics("1" * 512)
    assert diag.ones_ratio == 1.0
    assert diag.bias_magnitude == 0.5
    assert diag.shannon_entropy_per_bit == 0.0
    assert diag.monobit_passed is False
    assert diag.runs_passed is False
    assert diag.quality_verdict == "warning"


def test_anu_qrng_unconfigured_by_default():
    cfg = Settings(qrng_provider="none", anu_qrng_api_key="")
    provider = ANUQRNGProvider(cfg)
    assert provider.is_configured() is False
    health = provider.check_health()
    assert health.status == "unconfigured"
    assert health.is_genuine_quantum is True
    with pytest.raises(QRNGProviderError):
        provider.get_random_bytes(16)


def test_custom_http_qrng_unconfigured_by_default():
    cfg = Settings(qrng_provider="none", qrng_api_url="")
    provider = GenericHTTPQRNGProvider(cfg)
    assert provider.is_configured() is False
    with pytest.raises(QRNGProviderError):
        provider.get_random_bytes(16)
