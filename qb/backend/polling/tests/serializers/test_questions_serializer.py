from django.test import TestCase

from polling.models import Answer, CodeAnalysisQuestion, CodeDragDropQuestion, PollAnswer, PollQuestion, Quiz, User
from polling.serializers.questions_serializer import (
    CodeAnalysisQuestionSerializer,
    CodeDragDropQuestionSerializer,
    MultipleChoiceQuestionSerializer,
    PollQuestionSerializer,
    QuestionPolySerializer,
    TypeAnswerQuestionSerializer,
)



def build_choice_answers():
    return [
        {"answer_text": "Paris", "is_correct": True, "order": 1},
        {"answer_text": "Berlin", "is_correct": False, "order": 2},
    ]


class QuestionSerializerTests(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username="question_serializer_teacher",
            email="question_serializer_teacher@example.com",
            password="password123",
            role="TEACHER",
        )
        self.quiz = Quiz.objects.create(title="Question Serializer Quiz", creator=self.teacher, is_public=True)

    def test_multiple_choice_serializer_rejects_invalid_min_max(self):
        serializer = MultipleChoiceQuestionSerializer(
            data={
                "question_text": "Bad range",
                "points": 10,
                "min_answers": 3,
                "max_answers": 2,
                "allow_multiple_correct": False,
                "answers": build_choice_answers(),
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("max_answers must be >= min_answers.", str(serializer.errors))

    def test_multiple_choice_serializer_rejects_without_correct_answer(self):
        serializer = MultipleChoiceQuestionSerializer(
            data={
                "question_text": "No correct",
                "points": 10,
                "min_answers": 2,
                "max_answers": 2,
                "allow_multiple_correct": False,
                "answers": [
                    {"answer_text": "A", "is_correct": False, "order": 1},
                    {"answer_text": "B", "is_correct": False, "order": 2},
                ],
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("Multiple choice question must have at least one correct answer", str(serializer.errors))

    def test_multiple_choice_serializer_create_persists_answers(self):
        serializer = MultipleChoiceQuestionSerializer(
            data={
                "question_text": "Capital of France?",
                "points": 100,
                "min_answers": 2,
                "max_answers": 4,
                "allow_multiple_correct": False,
                "answers": build_choice_answers(),
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)

        question = serializer.save(quiz=self.quiz)
        self.assertEqual(Answer.objects.filter(question=question).count(), 2)

    def test_poll_serializer_sets_points_to_zero(self):
        serializer = PollQuestionSerializer(
            data={
                "question_text": "Favorite season?",
                "points": 500,
                "show_results_after": True,
                "allow_anonymous": True,
                "answers": [{"answer_text": "Summer", "order": 1}, {"answer_text": "Winter", "order": 2}],
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        question = serializer.save(quiz=self.quiz)

        self.assertEqual(question.points, 0)
        self.assertEqual(PollAnswer.objects.filter(question=question).count(), 2)

    def test_type_answer_serializer_rejects_negative_points(self):
        serializer = TypeAnswerQuestionSerializer(
            data={
                "question_text": "Type answer",
                "points": -1,
                "correct_answers": ["x"],
                "case_sensitive": False,
                "allow_partial_match": False,
                "max_length": 100,
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("points", serializer.errors)

    def test_code_drag_drop_serializer_rejects_mismatched_lengths(self):
        serializer = CodeDragDropQuestionSerializer(
            data={
                "question_text": "Arrange",
                "points": 50,
                "language": "python",
                "code_blocks": ["a", "b"],
                "correct_order": ["a"],
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("same length", str(serializer.errors))

    def test_code_drag_drop_serializer_rejects_different_items(self):
        serializer = CodeDragDropQuestionSerializer(
            data={
                "question_text": "Arrange",
                "points": 50,
                "language": "python",
                "code_blocks": ["a", "b"],
                "correct_order": ["a", "c"],
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("must contain the same blocks", str(serializer.errors))

    def test_code_analysis_serializer_rejects_without_correct_answer(self):
        serializer = CodeAnalysisQuestionSerializer(
            data={
                "question_text": "Find bug line",
                "points": 60,
                "difficulty": "medium",
                "language": "python",
                "analysis_type": "bug",
                "code_snippet": "print('x')",
                "answers": [
                    {"answer_text": "Line 1", "is_correct": False, "order": 1},
                    {"answer_text": "Line 2", "is_correct": False, "order": 2},
                ],
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("Multiple choice question must have at least one correct answer", str(serializer.errors))

    def test_code_analysis_serializer_create_persists_answers(self):
        serializer = CodeAnalysisQuestionSerializer(
            data={
                "question_text": "Find output",
                "points": 60,
                "difficulty": "medium",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "print(1 + 1)",
                "answers": [
                    {"answer_text": "2", "is_correct": True, "order": 1},
                    {"answer_text": "3", "is_correct": False, "order": 2},
                ],
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)

        question = serializer.save(quiz=self.quiz)
        self.assertEqual(Answer.objects.filter(question=question).count(), 2)

    def test_question_poly_serializer_dispatches_by_instance_type(self):
        question = CodeDragDropQuestion.objects.create(
            quiz=self.quiz,
            question_text="Arrange blocks",
            points=80,
            language="python",
            code_blocks=["return x", "def f(x):"],
            correct_order=["def f(x):", "return x"],
        )
        data = QuestionPolySerializer(question).data

        self.assertEqual(data["question_type"], "code_drag_drop")
        self.assertEqual(data["question_text"], "Arrange blocks")
