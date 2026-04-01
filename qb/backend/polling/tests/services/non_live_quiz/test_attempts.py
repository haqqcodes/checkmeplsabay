from polling.models import User
from django.test import TestCase

from polling.models import Quiz, QuizAttempt
from polling.services.non_live_quiz.attempts import (
    build_attempt_history_payload,
    build_attempt_result_payload,
    create_quiz_attempt,
)



class NonLiveQuizAttemptsServiceTests(TestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            username="attempt_student",
            email="attempt_student@example.com",
            password="password123",
            role="STUDENT",
        )
        self.teacher = User.objects.create_user(
            username="attempt_teacher",
            email="attempt_teacher@example.com",
            password="password123",
            role="TEACHER",
        )
        self.quiz = Quiz.objects.create(title="Attempts Quiz", creator=self.teacher, is_public=True)

    def test_create_quiz_attempt_persists_score_and_increments_total_plays(self):
        score_payload = {
            "score": 50.0,
            "earned_points": 50,
            "max_points": 100,
            "normalized_responses": [
                {
                    "question_type": "type_answer",
                    "question_id": 1,
                    "answer": "example",
                }
            ],
        }

        attempt = create_quiz_attempt(user=self.student, quiz=self.quiz, score_payload=score_payload)

        self.assertEqual(QuizAttempt.objects.count(), 1)
        self.assertEqual(attempt.user_id, self.student.id)
        self.assertEqual(attempt.quiz_id, self.quiz.id)
        self.assertEqual(float(attempt.score), 50.0)
        self.quiz.refresh_from_db()
        self.assertEqual(self.quiz.total_plays, 1)

    def test_build_attempt_result_payload_returns_expected_fields(self):
        attempt = QuizAttempt.objects.create(
            user=self.student,
            quiz=self.quiz,
            score=75.5,
            earned_points=151,
            max_points=200,
            responses=[],
        )

        question_results = [
            {
                "question_type": "multiple_choice",
                "question_id": 11,
                "correct": True,
                "points_awarded": 100,
            },
            {
                "question_type": "type_answer",
                "question_id": 12,
                "correct": False,
                "points_awarded": 0,
            },
        ]
        review_items = [
            {
                "question_type": "multiple_choice",
                "question_id": 11,
                "question_text": "Q1",
                "correct": True,
                "submitted_answer": ["Paris"],
                "correct_answer": ["Paris"],
            }
        ]

        payload = build_attempt_result_payload(
            attempt=attempt,
            question_results=question_results,
            review_items=review_items,
            answered_count=1,
        )

        self.assertEqual(payload["attempt_id"], attempt.id)
        self.assertEqual(payload["quiz_id"], self.quiz.id)
        self.assertEqual(payload["score"], 75.5)
        self.assertEqual(payload["correct_answers"], 1)
        self.assertEqual(payload["total_questions"], 2)
        self.assertEqual(payload["total_answered"], 1)

    def test_build_attempt_history_payload_serializes_attempt_rows(self):
        first_attempt = QuizAttempt.objects.create(
            user=self.student,
            quiz=self.quiz,
            score=60.0,
            earned_points=60,
            max_points=100,
            responses=[],
        )
        second_attempt = QuizAttempt.objects.create(
            user=self.student,
            quiz=self.quiz,
            score=90.0,
            earned_points=90,
            max_points=100,
            responses=[],
        )

        payload = build_attempt_history_payload(
            quiz=self.quiz,
            attempts=QuizAttempt.objects.filter(id__in=[first_attempt.id, second_attempt.id]).order_by("id"),
        )

        self.assertEqual(payload["quiz_id"], self.quiz.id)
        self.assertEqual(len(payload["attempts"]), 2)
        self.assertEqual(payload["attempts"][0]["attempt_id"], first_attempt.id)
        self.assertEqual(payload["attempts"][1]["attempt_id"], second_attempt.id)
