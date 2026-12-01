from app.services.password_analyzer import analyze_password
from app.services.password_engine import generate_password
from app.schemas.password import PasswordGenerateRequest


def test_detects_common_password_and_never_echoes_it():
    secret = "Password123!"
    res = analyze_password("password123")
    assert res.strength_score < 30
    categories = {f.category for f in res.findings}
    assert "common_password" in categories
    assert "password123" not in res.model_dump_json().lower()

    res_leet = analyze_password("p@ssw0rd")
    assert any(f.category == "common_password" for f in res_leet.findings)
    assert "p@ssw0rd" not in res_leet.model_dump_json().lower()
    assert secret not in res_leet.model_dump_json()


def test_detects_sequences_keyboard_walks_and_repetitions():
    res = analyze_password("aaa1234qwerty2025")
    categories = {f.category for f in res.findings}
    assert "repetition" in categories
    assert "sequence" in categories
    assert "keyboard_walk" in categories
    assert "date_pattern" in categories
    # Ensure raw substrings are never leaked
    assert "qwerty" not in res.model_dump_json().lower()


def test_strong_generated_password_scores_high():
    gen = generate_password(PasswordGenerateRequest(length=28))
    res = analyze_password(gen.password)
    assert res.strength_score >= 85
    assert res.strength_label in {"Strong", "Very Strong"}
    assert any("alone do not prove" in w for w in res.warnings)
