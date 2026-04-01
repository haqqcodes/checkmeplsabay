from django.test import TestCase

from polling.models import Answer, MultipleChoiceQuestion, PollAnswer, PollQuestion, Quiz, User
from polling.serializers.answer_serializer import AnswerSerializer, PollAnswerSerializer


class AnswerSerializerTests(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username="answer_serializer_teacher",
            email="answer_serializer_teacher@example.com",
            password="password123",
            role="TEACHER",
        )
        self.quiz = Quiz.objects.create(title="Answer Serializer Quiz", creator=self.teacher, is_public=True)
        self.mc_question = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz,
            question_text="Capital of France?",
            points=100,
            min_answers=2,
            max_answers=4,
        )
        self.poll_question = PollQuestion.objects.create(
            quiz=self.quiz,
            question_text="Favorite season?",
            points=0,
            show_results_after=True,
            allow_anonymous=True,
        )

    def test_answer_serializer_representation_contains_expected_fields(self):
        answer = Answer.objects.create(
            question=self.mc_question,
            answer_text="Paris",
            is_correct=True,
            order=1,
        )
        data = AnswerSerializer(answer).data

        self.assertEqual(set(data.keys()), {"id", "answer_text", "is_correct", "order"})
        self.assertEqual(data["answer_text"], "Paris")
        self.assertTrue(data["is_correct"])

    def test_poll_answer_serializer_representation_contains_expected_fields(self):
        answer = PollAnswer.objects.create(
            question=self.poll_question,
            answer_text="Summer",
            order=1,
            response_count=3,
        )
        data = PollAnswerSerializer(answer).data

        self.assertEqual(set(data.keys()), {"id", "answer_text", "order", "response_count"})
        self.assertEqual(data["answer_text"], "Summer")
        self.assertEqual(data["response_count"], 3)

    def test_answer_serializer_validates_required_answer_text(self):
        serializer = AnswerSerializer(data={"is_correct": True, "order": 1})

        self.assertFalse(serializer.is_valid())
        self.assertIn("answer_text", serializer.errors)

    def test_poll_answer_serializer_accepts_minimal_payload(self):
        serializer = PollAnswerSerializer(data={"answer_text": "Winter", "order": 2})

        self.assertTrue(serializer.is_valid(), serializer.errors)
