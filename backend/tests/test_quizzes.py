from unittest.mock import patch


def make_sample_questions(count=5):
    topics = ["Variables", "Loops", "Functions", "OOP", "OOP"]
    questions = []
    for idx in range(count):
        topic = topics[idx % len(topics)]
        questions.append(
            {
                "question_text": f"Sample Python question #{idx + 1} on {topic}?",
                "options": [f"Correct {idx + 1}", f"Wrong A {idx + 1}", f"Wrong B {idx + 1}", f"Wrong C {idx + 1}"],
                "correct_answer": f"Correct {idx + 1}",
                "topic": topic,
                "explanation": f"Because Correct {idx + 1} accurately demonstrates {topic}.",
            }
        )
    return questions


def register_and_get_headers(client, email="student@example.com", name="Student One"):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": "Password123",
            "confirm_password": "Password123",
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_full_quiz_lifecycle_and_weakness_detection(client):
    headers = register_and_get_headers(client)

    # Question count validation
    invalid_count = client.post(
        "/api/quizzes/generate",
        json={"subject": "Python", "num_questions": 7, "difficulty": "Medium"},
        headers=headers,
    )
    assert invalid_count.status_code == 422

    sample_questions = make_sample_questions(5)
    sample_rec = {
        "summary": "You mastered Variables and Loops, while OOP needs focused practice.",
        "action_items": [
            {
                "weak_area": "OOP",
                "current_accuracy": 0.0,
                "recommendations": [
                    "Revise classes, objects, and __init__ constructors.",
                    "Practice inheritance and method overriding exercises.",
                ],
                "practice_tip": "Build a small class hierarchy before taking another OOP quiz.",
            }
        ],
        "ai_generated": True,
        "error_message": None,
    }

    with patch("app.services.groq_service.GroqService.generate_quiz_questions", return_value=sample_questions), \
         patch("app.services.groq_service.GroqService.generate_recommendations", return_value=sample_rec):

        gen_res = client.post(
            "/api/quizzes/generate",
            json={"subject": "Python", "num_questions": 5, "difficulty": "Medium"},
            headers=headers,
        )
        assert gen_res.status_code == 201, gen_res.text
        quiz = gen_res.json()
        quiz_id = quiz["id"]
        assert len(quiz["questions"]) == 5

        # Correct answers must NOT be exposed before checking!
        for q in quiz["questions"]:
            assert q["correct_answer"] is None
            assert q["explanation"] is None
            assert q["checked"] is False

        q1, q2, q3, q4, q5 = quiz["questions"]

        # Check answer 1 -> correct (Variables)
        c1 = client.post(
            f"/api/quizzes/{quiz_id}/check-answer",
            json={"question_id": q1["id"], "selected_answer": q1["options"][0]},
            headers=headers,
        )
        assert c1.status_code == 200
        assert c1.json()["is_correct"] is True
        assert c1.json()["locked"] is True

        # Re-checking locked question cannot change answer!
        c1_retry = client.post(
            f"/api/quizzes/{quiz_id}/check-answer",
            json={"question_id": q1["id"], "selected_answer": q1["options"][1]},
            headers=headers,
        )
        assert c1_retry.status_code == 200
        assert c1_retry.json()["selected_answer"] == q1["options"][0]
        assert c1_retry.json()["is_correct"] is True

        # Check answer 4 (OOP) -> incorrect
        c4 = client.post(
            f"/api/quizzes/{quiz_id}/check-answer",
            json={"question_id": q4["id"], "selected_answer": q4["options"][1]},
            headers=headers,
        )
        assert c4.status_code == 200
        assert c4.json()["is_correct"] is False
        assert c4.json()["correct_answer"] == q4["options"][0]

        # Submit remaining answers: q2 correct, q3 correct, q5 unanswered
        submit_res = client.post(
            f"/api/quizzes/{quiz_id}/submit",
            json={
                "answers": {
                    str(q2["id"]): q2["options"][0],
                    str(q3["id"]): q3["options"][0],
                    # Attempt to tamper locked q4 should be ignored!
                    str(q4["id"]): q4["options"][0],
                }
            },
            headers=headers,
        )
        assert submit_res.status_code == 200, submit_res.text
        results = submit_res.json()
        assert results["total_questions"] == 5
        assert results["correct_answers"] == 3  # q1, q2, q3
        assert results["incorrect_answers"] == 1  # q4 stayed locked wrong
        assert results["unanswered_questions"] == 1  # q5
        assert results["score"] == 3
        assert results["percentage"] == 60.0

        weak_names = [t["topic"] for t in results["weak_topics"]]
        assert "OOP" in weak_names
        assert results["recommendation"]["ai_generated"] is True
        assert len(results["recommendation"]["action_items"]) == 1

    # Verify dashboard, history, recommendations endpoints reflect real DB data
    summary = client.get("/api/dashboard/summary", headers=headers).json()
    assert summary["total_quizzes_attempted"] == 1
    assert summary["average_score"] == 60.0
    assert summary["highest_score"] == 60.0
    assert summary["total_questions_answered"] == 4

    history = client.get("/api/history?search=Python&performance=medium", headers=headers).json()
    assert history["total"] == 1
    assert history["items"][0]["quiz_id"] == quiz_id

    recs = client.get("/api/recommendations", headers=headers).json()
    assert recs["total"] == 1
    assert recs["items"][0]["quiz_id"] == quiz_id
