from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from polling.models import (
    Answer,
    CodeAnalysisQuestion,
    CodeDragDropQuestion,
    MultipleChoiceQuestion,
    PollAnswer,
    PollQuestion,
    Quiz,
    TypeAnswerQuestion,
)


class QuizCrudApiTests(APITestCase):
    def setUp(self):
        self.user_model = get_user_model()
        self.teacher_1 = self.user_model.objects.create_user(
            username="teacher1",
            email="teacher1@example.com",
            password="pass1234",
        )
        self.teacher_2 = self.user_model.objects.create_user(
            username="teacher2",
            email="teacher2@example.com",
            password="pass1234",
        )

        self.list_url = "/api/quizzes/"

    def auth_as(self, user):
        self.client.force_authenticate(user=user)

    def build_questions_payload(self):
        return [
            {
                "question_type": "multiple_choice",
                "question_text": "What is 2 + 2?",
                "points": 1000,
                "min_answers": 2,
                "max_answers": 4,
                "allow_multiple_correct": False,
                "answers": [
                    {"answer_text": "4", "is_correct": True, "order": 1},
                    {"answer_text": "3", "is_correct": False, "order": 2},
                    {"answer_text": "5", "is_correct": False, "order": 3},
                    {"answer_text": "22", "is_correct": False, "order": 4},
                ],
            },
            {
                "question_type": "poll",
                "question_text": "Best language?",
                "points": 1000,
                "show_results_after": True,
                "allow_anonymous": True,
                "answers": [
                    {"answer_text": "Python", "order": 1},
                    {"answer_text": "JavaScript", "order": 2},
                ],
            },
            {
                "question_type": "type_answer",
                "question_text": "Capital of France?",
                "points": 1000,
                "correct_answers": ["Paris"],
                "case_sensitive": False,
                "allow_partial_match": False,
                "max_length": 200,
            },
        ]

    def create_quiz(self, creator, **extra_fields):
        return Quiz.objects.create(
            title=extra_fields.pop("title", "Sample Quiz"),
            description=extra_fields.pop("description", "desc"),
            creator=creator,
            **extra_fields,
        )

    def test_unauthenticated_access_is_rejected(self):
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_create_is_rejected(self):
        response = self.client.post(self.list_url, {"title": "No auth"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_list_only_returns_authenticated_users_quizzes(self):
        own_quiz = self.create_quiz(self.teacher_1, title="Mine")
        self.create_quiz(self.teacher_2, title="Not mine")
        self.auth_as(self.teacher_1)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], own_quiz.id)

    def test_list_orders_quizzes_newest_first(self):
        older = self.create_quiz(self.teacher_1, title="Older")
        newer = self.create_quiz(self.teacher_1, title="Newer")
        self.auth_as(self.teacher_1)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data[0]["id"], newer.id)
        self.assertEqual(response.data[1]["id"], older.id)

    def test_create_quiz_with_nested_questions(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Math Quiz",
            "description": "A short mixed quiz",
            "time_limit_per_question": 30,
            "is_public": True,
            "questions_payload": self.build_questions_payload(),
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created_id = response.data["id"]
        quiz = Quiz.objects.get(id=created_id)

        self.assertEqual(quiz.creator_id, self.teacher_1.id)
        self.assertEqual(response.data["question_count"], 3)
        self.assertEqual(MultipleChoiceQuestion.objects.filter(quiz=quiz).count(), 1)
        self.assertEqual(PollQuestion.objects.filter(quiz=quiz).count(), 1)
        self.assertEqual(TypeAnswerQuestion.objects.filter(quiz=quiz).count(), 1)
        self.assertEqual(PollQuestion.objects.get(quiz=quiz).points, 0)
        self.assertEqual(Answer.objects.filter(question__quiz=quiz).count(), 4)
        self.assertEqual(PollAnswer.objects.filter(question__quiz=quiz).count(), 2)

    def test_create_ignores_spoofed_creator(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Creator Test",
            "description": "Should still belong to teacher_1",
            "creator": self.teacher_2.id,
            "questions_payload": [
                {
                    "question_type": "type_answer",
                    "question_text": "Simple check",
                    "points": 100,
                    "correct_answers": ["ok"],
                    "case_sensitive": False,
                    "allow_partial_match": False,
                    "max_length": 200,
                }
            ],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["creator"], self.teacher_1.id)

    def test_create_quiz_with_code_drag_drop_question(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Code Order Quiz",
            "description": "Order code blocks correctly",
            "questions_payload": [
                {
                    "question_type": "code_drag_drop",
                    "question_text": "Arrange function definition",
                    "points": 800,
                    "language": "python",
                    "code_blocks": ["return a + b", "def add(a, b):"],
                    "correct_order": ["def add(a, b):", "return a + b"],
                }
            ],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        quiz = Quiz.objects.get(id=response.data["id"])
        self.assertEqual(CodeDragDropQuestion.objects.filter(quiz=quiz).count(), 1)

    def test_create_quiz_with_code_analysis_question(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Code Analysis Quiz",
            "description": "Detect bug location",
            "questions_payload": [
                {
                    "question_type": "code_analysis",
                    "question_text": "Find the bug line",
                    "points": 900,
                    "difficulty": "hard",
                    "language": "python",
                    "analysis_type": "bug",
                    "code_snippet": "print('x')",
                    "answers": [
                        {"answer_text": "Line 1", "is_correct": True, "order": 1},
                        {"answer_text": "Line 2", "is_correct": False, "order": 2},
                    ],
                }
            ],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        quiz = Quiz.objects.get(id=response.data["id"])
        self.assertEqual(CodeAnalysisQuestion.objects.filter(quiz=quiz).count(), 1)
        self.assertEqual(response.data["question_count"], 1)
        self.assertEqual(response.data["questions"][0]["question_type"], "code_analysis")

    def test_retrieve_other_users_quiz_returns_404(self):
        other_quiz = self.create_quiz(self.teacher_2, title="Private")
        self.auth_as(self.teacher_1)

        response = self.client.get(f"/api/quizzes/{other_quiz.id}/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_retrieve_own_quiz_returns_200(self):
        own_quiz = self.create_quiz(self.teacher_1, title="Visible")
        self.auth_as(self.teacher_1)

        response = self.client.get(f"/api/quizzes/{own_quiz.id}/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], own_quiz.id)
        self.assertEqual(response.data["title"], "Visible")

    def test_patch_updates_quiz_and_replaces_questions_when_payload_provided(self):
        self.auth_as(self.teacher_1)
        quiz = self.create_quiz(self.teacher_1, title="Before update")
        mcq = MultipleChoiceQuestion.objects.create(
            quiz=quiz,
            question_text="Old question?",
            points=1000,
        )
        Answer.objects.create(question=mcq, answer_text="Old", is_correct=True, order=1)

        patch_payload = {
            "title": "After update",
            "questions_payload": [
                {
                    "question_type": "type_answer",
                    "question_text": "New question?",
                    "points": 1200,
                    "correct_answers": ["new"],
                    "case_sensitive": False,
                    "allow_partial_match": False,
                    "max_length": 200,
                }
            ],
        }
        response = self.client.patch(
            f"/api/quizzes/{quiz.id}/",
            patch_payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        quiz.refresh_from_db()
        self.assertEqual(quiz.title, "After update")
        self.assertEqual(MultipleChoiceQuestion.objects.filter(quiz=quiz).count(), 0)
        self.assertEqual(TypeAnswerQuestion.objects.filter(quiz=quiz).count(), 1)

    def test_patch_without_questions_payload_keeps_existing_questions(self):
        self.auth_as(self.teacher_1)
        quiz = self.create_quiz(self.teacher_1, title="Keep questions")
        MultipleChoiceQuestion.objects.create(
            quiz=quiz,
            question_text="Stay",
            points=1000,
        )

        response = self.client.patch(
            f"/api/quizzes/{quiz.id}/",
            {"description": "updated only"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(MultipleChoiceQuestion.objects.filter(quiz=quiz).count(), 1)

    def test_patch_other_users_quiz_returns_404(self):
        quiz = self.create_quiz(self.teacher_2, title="Not editable")
        self.auth_as(self.teacher_1)

        response = self.client.patch(
            f"/api/quizzes/{quiz.id}/",
            {"title": "Hacked"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_patch_with_empty_questions_payload_is_rejected(self):
        self.auth_as(self.teacher_1)
        quiz = self.create_quiz(self.teacher_1, title="Patch empty list")
        MultipleChoiceQuestion.objects.create(quiz=quiz, question_text="Stay", points=1000)

        response = self.client.patch(
            f"/api/quizzes/{quiz.id}/",
            {"questions_payload": []},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(MultipleChoiceQuestion.objects.filter(quiz=quiz).count(), 1)

    def test_patch_invalid_question_payload_rolls_back_deleted_questions(self):
        self.auth_as(self.teacher_1)
        quiz = self.create_quiz(self.teacher_1, title="Rollback target")
        original = TypeAnswerQuestion.objects.create(
            quiz=quiz,
            question_text="Original question",
            points=100,
            correct_answers=["ok"],
            case_sensitive=False,
            allow_partial_match=False,
            max_length=200,
        )

        response = self.client.patch(
            f"/api/quizzes/{quiz.id}/",
            {
                "questions_payload": [
                    {
                        "question_type": "code_drag_drop",
                        "question_text": "Broken",
                        "points": 50,
                        "language": "python",
                        "code_blocks": ["a", "b"],
                        "correct_order": ["a"],
                    }
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(TypeAnswerQuestion.objects.filter(id=original.id).exists())
        self.assertEqual(CodeDragDropQuestion.objects.filter(quiz=quiz).count(), 0)

    def test_delete_quiz_removes_it(self):
        self.auth_as(self.teacher_1)
        quiz = self.create_quiz(self.teacher_1, title="Delete me")

        response = self.client.delete(f"/api/quizzes/{quiz.id}/")

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Quiz.objects.filter(id=quiz.id).exists())

    def test_delete_other_users_quiz_returns_404(self):
        quiz = self.create_quiz(self.teacher_2, title="Not yours")
        self.auth_as(self.teacher_1)

        response = self.client.delete(f"/api/quizzes/{quiz.id}/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_create_fails_for_unsupported_question_type_and_rolls_back(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Invalid question type",
            "questions_payload": [
                {
                    "question_type": "unsupported",
                    "question_text": "Bad q",
                    "points": 1000,
                }
            ],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Quiz.objects.count(), 0)

    def test_create_fails_when_question_type_missing(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Missing question_type",
            "questions_payload": [{"question_text": "Bad q", "points": 1000}],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Quiz.objects.count(), 0)

    def test_create_fails_with_invalid_time_limit(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Invalid limit",
            "description": "time limit too low",
            "time_limit_per_question": 1,
            "questions_payload": [
                {
                    "question_type": "type_answer",
                    "question_text": "Simple check",
                    "points": 100,
                    "correct_answers": ["ok"],
                    "case_sensitive": False,
                    "allow_partial_match": False,
                    "max_length": 200,
                }
            ],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_fails_without_questions(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "No Questions",
            "description": "Should fail",
            "questions_payload": [],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Quiz.objects.count(), 0)

    def test_create_fails_when_question_points_are_negative(self):
        self.auth_as(self.teacher_1)
        payload = {
            "title": "Negative Points",
            "questions_payload": [
                {
                    "question_type": "multiple_choice",
                    "question_text": "Bad points",
                    "points": -5,
                    "min_answers": 2,
                    "max_answers": 2,
                    "allow_multiple_correct": False,
                    "answers": [
                        {"answer_text": "A", "is_correct": True, "order": 1},
                        {"answer_text": "B", "is_correct": False, "order": 2},
                    ],
                }
            ],
        }

        response = self.client.post(self.list_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Quiz.objects.count(), 0)

    def test_patch_returns_validation_error_when_mc_has_no_correct_answer(self):
        self.auth_as(self.teacher_1)
        quiz = self.create_quiz(self.teacher_1, title="Patch invalid MCQ")

        patch_payload = {
            "questions_payload": [
                {
                    "question_type": "multiple_choice",
                    "question_text": "Select one",
                    "points": 100,
                    "min_answers": 2,
                    "max_answers": 2,
                    "allow_multiple_correct": False,
                    "answers": [
                        {"answer_text": "A", "is_correct": False, "order": 1},
                        {"answer_text": "B", "is_correct": False, "order": 2},
                    ],
                }
            ],
        }

        response = self.client.patch(
            f"/api/quizzes/{quiz.id}/",
            patch_payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn(
            "Multiple choice question must have at least one correct answer",
            str(response.data),
        )
