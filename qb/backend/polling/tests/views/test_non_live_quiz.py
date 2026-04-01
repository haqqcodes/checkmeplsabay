from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from polling.models import (
    CodeDragDropQuestion,
    CodeAnalysisQuestion,
    Answer,
    MultipleChoiceQuestion,
    Quiz,
    QuizAttempt,
    TypeAnswerQuestion,
)

User = get_user_model()


class NonLiveQuizTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            username="student_user",
            email="student@example.com",
            password="password123",
            role="STUDENT",
        )
        self.teacher = User.objects.create_user(
            username="teacher_user",
            email="teacher@example.com",
            password="password123",
            role="TEACHER",
        )
        self.other_student = User.objects.create_user(
            username="other_student",
            email="other_student@example.com",
            password="password123",
            role="STUDENT",
        )
        self.quiz = Quiz.objects.create(
            title="Async Quiz",
            is_public=True,
            creator=self.teacher,
        )
        self.private_quiz = Quiz.objects.create(
            title="Private Quiz",
            is_public=False,
            creator=self.teacher,
        )
        mc_question = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz,
            question_text="Capital of France?",
            points=100,
            min_answers=2,
            max_answers=4,
        )
        self.correct_answer = Answer.objects.create(
            question=mc_question,
            answer_text="Paris",
            is_correct=True,
            order=1,
        )
        Answer.objects.create(
            question=mc_question,
            answer_text="Berlin",
            is_correct=False,
            order=2,
        )

        self.type_question = TypeAnswerQuestion.objects.create(
            quiz=self.quiz,
            question_text="Spell water",
            points=100,
            correct_answers=["water"],
            case_sensitive=False,
            allow_partial_match=False,
            max_length=100,
        )
        self.code_question = CodeDragDropQuestion.objects.create(
            quiz=self.quiz,
            question_text="Arrange function blocks",
            points=100,
            language="python",
            code_blocks=["return a + b", "def add(a, b):"],
            correct_order=["def add(a, b):", "return a + b"],
        )

        self.list_url = reverse("public-quiz-list")
        self.detail_url = reverse("public-quiz-detail", kwargs={"pk": self.quiz.id})
        self.submit_url = reverse("public-quiz-submit", kwargs={"pk": self.quiz.id})
        self.private_detail_url = reverse("public-quiz-detail", kwargs={"pk": self.private_quiz.id})
        self.private_submit_url = reverse("public-quiz-submit", kwargs={"pk": self.private_quiz.id})

    def _create_attempt(self, user, score):
        return QuizAttempt.objects.create(
            user=user,
            quiz=self.quiz,
            score=score,
            earned_points=int(score),
            max_points=100,
            responses=[],
        )

    def _submission_payload(self):
        return {
            "answers": [
                {
                    "question_type": "multiple_choice",
                    "question_id": self.correct_answer.question_id,
                    "answer": self.correct_answer.id,
                },
                {
                    "question_type": "type_answer",
                    "question_id": self.type_question.id,
                    "answer": "water",
                },
                {
                    "question_type": "code_drag_drop",
                    "question_id": self.code_question.id,
                    "answer": ["def add(a, b):", "return a + b"],
                },
            ]
        }

    def _create_code_analysis_question(self):
        question = CodeAnalysisQuestion.objects.create(
            quiz=self.quiz,
            question_text="Find the bug line",
            points=120,
            min_answers=2,
            max_answers=4,
            language="python",
            analysis_type="bug",
            code_snippet="print('x')",
        )
        correct = Answer.objects.create(
            question=question,
            answer_text="Line 1",
            is_correct=True,
            order=1,
        )
        wrong = Answer.objects.create(
            question=question,
            answer_text="Line 2",
            is_correct=False,
            order=2,
        )
        return question, correct, wrong

    def test_student_can_list_public_quizzes(self):
        self.client.login(username="student_user", password="password123")

        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(any(row["id"] == self.quiz.id for row in response.data))
        self.assertFalse(any(row["id"] == self.private_quiz.id for row in response.data))

    def test_private_quiz_is_not_attemptable_non_live(self):
        self.client.login(username="student_user", password="password123")

        detail_response = self.client.get(self.private_detail_url)
        self.assertEqual(detail_response.status_code, status.HTTP_404_NOT_FOUND)

        submit_response = self.client.post(self.private_submit_url, {"answers": []}, format="json")
        self.assertEqual(submit_response.status_code, status.HTTP_404_NOT_FOUND)

    def test_take_endpoint_hides_correct_answers(self):
        self.client.login(username="student_user", password="password123")

        response = self.client.get(self.detail_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        questions = response.data["questions"]
        self.assertEqual(len(questions), 3)
        mc_payload = next(q for q in questions if q["question_type"] == "multiple_choice")
        self.assertNotIn("is_correct", mc_payload["answers"][0])
        type_payload = next(q for q in questions if q["question_type"] == "type_answer")
        self.assertNotIn("correct_answers", type_payload)
        code_payload = next(q for q in questions if q["question_type"] == "code_drag_drop")
        self.assertNotIn("correct_order", code_payload)

    def test_submit_creates_attempt_and_scores(self):
        self.client.login(username="student_user", password="password123")

        payload = self._submission_payload()
        response = self.client.post(self.submit_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(float(response.data["score"]), 100.0)
        self.assertEqual(response.data["earned_points"], 300)
        self.assertEqual(len(response.data["review"]), 3)
        self.assertEqual(response.data["total_questions"], 3)
        self.assertIn("Paris", response.data["review"][0]["correct_answer"])

        attempt = QuizAttempt.objects.get(id=response.data["attempt_id"])
        self.assertEqual(attempt.user_id, self.student.id)
        self.assertEqual(attempt.quiz_id, self.quiz.id)
        self.quiz.refresh_from_db()
        self.assertEqual(self.quiz.total_plays, 1)

    def test_teacher_cannot_submit_non_live_attempt(self):
        self.client.login(username="teacher_user", password="password123")
        response = self.client.post(self.submit_url, {"answers": []}, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_can_fetch_previous_attempt_result(self):
        self.client.login(username="student_user", password="password123")
        submit_response = self.client.post(self.submit_url, self._submission_payload(), format="json")
        self.assertEqual(submit_response.status_code, status.HTTP_201_CREATED)

        attempt_url = reverse(
            "public-quiz-attempt-result",
            kwargs={"pk": self.quiz.id, "attempt_id": submit_response.data["attempt_id"]},
        )
        response = self.client.get(attempt_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["attempt_id"], submit_response.data["attempt_id"])
        self.assertEqual(response.data["quiz_id"], self.quiz.id)
        self.assertEqual(float(response.data["score"]), float(submit_response.data["score"]))
        self.assertEqual(len(response.data["review"]), 3)

    def test_student_can_fetch_attempt_history(self):
        self.client.login(username="student_user", password="password123")
        first_attempt = self._create_attempt(self.student, 100)
        second_attempt = self._create_attempt(self.student, 90)

        history_url = reverse("public-quiz-attempt-history", kwargs={"pk": self.quiz.id})
        response = self.client.get(history_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["quiz_id"], self.quiz.id)
        self.assertEqual(len(response.data["attempts"]), 2)

    def test_submit_and_fetch_result_include_code_analysis_review(self):
        self.client.login(username="student_user", password="password123")
        analysis_question, analysis_correct, _ = self._create_code_analysis_question()

        payload = self._submission_payload()
        payload["answers"].append(
            {
                "question_type": "code_analysis",
                "question_id": analysis_question.id,
                "answer": [analysis_correct.id],
            }
        )

        submit_response = self.client.post(self.submit_url, payload, format="json")
        self.assertEqual(submit_response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(submit_response.data["total_questions"], 4)
        analysis_review = next(
            row for row in submit_response.data["review"] if row["question_type"] == "code_analysis"
        )
        self.assertTrue(analysis_review["correct"])
        self.assertIn("Line 1", analysis_review["submitted_answer"])

        attempt_url = reverse(
            "public-quiz-attempt-result",
            kwargs={"pk": self.quiz.id, "attempt_id": submit_response.data["attempt_id"]},
        )
        result_response = self.client.get(attempt_url)
        self.assertEqual(result_response.status_code, status.HTTP_200_OK)
        self.assertTrue(any(row["question_type"] == "code_analysis" for row in result_response.data["review"]))

    def test_submit_rejects_invalid_code_analysis_question_reference(self):
        self.client.login(username="student_user", password="password123")
        payload = {
            "answers": [
                {
                    "question_type": "code_analysis",
                    "question_id": 999999,
                    "answer": [1],
                }
            ]
        }

        response = self.client.post(self.submit_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Invalid code_analysis question_id", response.data["detail"])

    def test_submit_rejects_invalid_code_drag_drop_answer_shape(self):
        self.client.login(username="student_user", password="password123")
        payload = {
            "answers": [
                {
                    "question_type": "code_drag_drop",
                    "question_id": self.code_question.id,
                    "answer": "not-a-list",
                }
            ]
        }

        response = self.client.post(self.submit_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Answer must be a list of code blocks.", str(response.data))

    def test_public_list_question_count_includes_code_analysis(self):
        self._create_code_analysis_question()
        self.client.login(username="student_user", password="password123")

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        quiz_row = next(row for row in response.data if row["id"] == self.quiz.id)
        self.assertEqual(quiz_row["question_count"], 4)

    def test_detail_reports_attempt_count_and_best_score(self):
        self._create_attempt(self.student, 40)
        self._create_attempt(self.student, 88.5)
        self.client.login(username="student_user", password="password123")

        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["attempt_count"], 2)
        self.assertEqual(float(response.data["best_score"]), 88.5)

    def test_attempt_result_returns_404_for_missing_attempt(self):
        self.client.login(username="student_user", password="password123")
        attempt_url = reverse(
            "public-quiz-attempt-result",
            kwargs={"pk": self.quiz.id, "attempt_id": 999999},
        )

        response = self.client.get(attempt_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_attempt_result_returns_404_for_other_students_attempt(self):
        attempt = self._create_attempt(self.other_student, 55)
        self.client.login(username="student_user", password="password123")
        attempt_url = reverse(
            "public-quiz-attempt-result",
            kwargs={"pk": self.quiz.id, "attempt_id": attempt.id},
        )

        response = self.client.get(attempt_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_attempt_history_private_quiz_returns_404(self):
        self.client.login(username="student_user", password="password123")
        history_url = reverse("public-quiz-attempt-history", kwargs={"pk": self.private_quiz.id})

        response = self.client.get(history_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_teacher_cannot_access_non_live_student_endpoints(self):
        self._create_attempt(self.student, 70)
        self.client.login(username="teacher_user", password="password123")
        history_url = reverse("public-quiz-attempt-history", kwargs={"pk": self.quiz.id})
        attempt_url = reverse(
            "public-quiz-attempt-result",
            kwargs={"pk": self.quiz.id, "attempt_id": QuizAttempt.objects.first().id},
        )

        self.assertEqual(self.client.get(self.list_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(self.detail_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(history_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(attempt_url).status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_requests_are_rejected(self):
        history_url = reverse("public-quiz-attempt-history", kwargs={"pk": self.quiz.id})
        attempt_url = reverse(
            "public-quiz-attempt-result",
            kwargs={"pk": self.quiz.id, "attempt_id": 1},
        )

        self.assertEqual(self.client.get(self.list_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(self.detail_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.post(self.submit_url, {"answers": []}, format="json").status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(history_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(attempt_url).status_code, status.HTTP_401_UNAUTHORIZED)