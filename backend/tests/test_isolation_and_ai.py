from unittest.mock import patch

from app.core.config import get_settings
from app.core.exceptions import AIRateLimitError
from tests.test_quizzes import make_sample_questions, register_and_get_headers


def test_user_data_isolation(client):
    user1_headers = register_and_get_headers(client, email="user1@example.com", name="User One")
    user2_headers = register_and_get_headers(client, email="user2@example.com", name="User Two")

    with patch("app.services.groq_service.GroqService.generate_quiz_questions", return_value=make_sample_questions(5)):
        res = client.post(
            "/api/quizzes/generate",
            json={"subject": "SQL", "num_questions": 5, "difficulty": "Easy"},
            headers=user1_headers,
        )
        assert res.status_code == 201
        quiz_id = res.json()["id"]

    # User 2 must NOT be able to view User 1's quiz, check answers, or submit it
    assert client.get(f"/api/quizzes/{quiz_id}", headers=user2_headers).status_code == 404
    assert client.post(
        f"/api/quizzes/{quiz_id}/submit",
        json={"answers": {}},
        headers=user2_headers,
    ).status_code == 404
    assert client.get("/api/quizzes", headers=user2_headers).json() == []
    assert client.get("/api/history", headers=user2_headers).json()["total"] == 0


def test_missing_groq_key_and_rate_limit_errors(client, monkeypatch):
    headers = register_and_get_headers(client, email="ai@example.com", name="AI Tester")

    # Missing Groq API key returns 503 with clear setup message (no fake AI data!)
    monkeypatch.setenv("GROQ_API_KEY", "")
    get_settings.cache_clear()
    try:
        res = client.post(
            "/api/quizzes/generate",
            json={"subject": "Java", "num_questions": 5, "difficulty": "Hard"},
            headers=headers,
        )
        assert res.status_code == 503
        assert res.json()["code"] == "AI_NOT_CONFIGURED"
        assert "GROQ_API_KEY" in res.json()["detail"]
    finally:
        monkeypatch.setenv("GROQ_API_KEY", "test-groq-key")
        get_settings.cache_clear()

    # Rate limit returns 429 cleanly
    with patch("app.services.groq_service.GroqService.generate_quiz_questions", side_effect=AIRateLimitError()):
        rate_res = client.post(
            "/api/quizzes/generate",
            json={"subject": "Java", "num_questions": 5, "difficulty": "Hard"},
            headers=headers,
        )
        assert rate_res.status_code == 429
        assert rate_res.json()["code"] == "AI_RATE_LIMIT"
