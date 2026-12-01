def test_health_endpoint(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["privacy"] == "no_password_storage_or_logging"
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"


def test_generate_endpoint_and_no_store_header(client):
    res = client.post(
        "/api/v1/password/generate",
        json={
            "length": 24,
            "include_uppercase": True,
            "include_lowercase": True,
            "include_numbers": True,
            "include_special": True,
            "exclude_ambiguous": True,
            "mode": "csprng",
        },
    )
    assert res.status_code == 200
    assert "no-store" in res.headers.get("cache-control", "")
    body = res.json()
    assert body["length"] == 24
    assert len(body["password"]) == 24
    assert body["entropy_metadata"]["is_genuine_quantum"] is False


def test_analyze_endpoint_redacts_password_on_validation_error(client):
    oversized = "SuperSecretToken!" * 30  # > 256 chars triggers 422
    res = client.post("/api/v1/password/analyze", json={"password": oversized})
    assert res.status_code == 422
    assert "SuperSecretToken!" not in res.text


def test_quantum_status_and_simulate_endpoints(client):
    status_res = client.get("/api/v1/quantum/status")
    assert status_res.status_code == 200
    status_body = status_res.json()
    assert status_body["genuine_qrng_configured"] is False
    assert len(status_body["providers"]) >= 3

    sim_res = client.post(
        "/api/v1/quantum/simulate",
        json={"qubits": 4, "bit_count": 256},
    )
    assert sim_res.status_code == 200
    sim_body = sim_res.json()
    assert sim_body["is_genuine_quantum"] is False
    assert sim_body["diagnostics"]["bit_count"] == 256


def test_rate_limit_returns_429_when_exceeded(client):
    limiter = client.app.state.rate_limiter
    original_max = limiter.max_requests
    limiter.max_requests = 3
    limiter.reset()
    try:
        for _ in range(3):
            assert client.get("/api/v1/quantum/status").status_code == 200
        blocked = client.get("/api/v1/quantum/status")
        assert blocked.status_code == 429
    finally:
        limiter.max_requests = original_max
        limiter.reset()
