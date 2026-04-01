from polling.models import User
from django.test import TestCase
from rest_framework import serializers as drf_serializers

from polling.models import Answer, CodeAnalysisQuestion, MultipleChoiceQuestion, Quiz, TypeAnswerQuestion
from polling.serializers.quiz_serializer import QuizSerializer



def build_type_answer_payload():
    return {
        "question_type": "type_answer",
        "question_text": "Spell water",
        "points": 100,
        "correct_answers": ["water"],
        "case_sensitive": False,
        "allow_partial_match": False,
        "max_length": 200,
    }


def build_mcq_payload():
    return {
        "question_type": "multiple_choice",
        "question_text": "Capital of France?",
        "points": 100,
        "min_answers": 2,
        "max_answers": 4,
        "allow_multiple_correct": False,
        "answers": [
            {"answer_text": "Paris", "is_correct": True, "order": 1},
            {"answer_text": "Berlin", "is_correct": False, "order": 2},
        ],
    }


class QuizSerializerTests(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username="serializer_teacher",
            email="serializer_teacher@example.com",
            password="password123",
            role="TEACHER",
        )

    def test_create_requires_non_empty_questions_payload(self):
        serializer = QuizSerializer(data={"title": "No Questions", "description": "x"})

        self.assertFalse(serializer.is_valid())
        self.assertIn("questions_payload", serializer.errors)

    def test_update_rejects_explicit_empty_questions_payload(self):
        quiz = Quiz.objects.create(title="Update Me", creator=self.teacher, is_public=True)
        serializer = QuizSerializer(instance=quiz, data={"questions_payload": []}, partial=True)

        self.assertFalse(serializer.is_valid())
        self.assertIn("questions_payload", serializer.errors)

    def test_create_persists_normalized_tags_and_questions(self):
        serializer = QuizSerializer(
            data={
                "title": "Tagged Quiz",
                "description": "x",
                "tags": [" Algorithms ", "python", "python"],
                "questions_payload": [build_type_answer_payload()],
            }
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        quiz = serializer.save(creator=self.teacher)

        self.assertEqual(quiz.creator_id, self.teacher.id)
        self.assertEqual(sorted(quiz.tags.values_list("name", flat=True)), ["algorithms", "python"])
        self.assertEqual(TypeAnswerQuestion.objects.filter(quiz=quiz).count(), 1)

    def test_create_raises_for_unsupported_question_type(self):
        serializer = QuizSerializer(
            data={
                "title": "Bad Type",
                "questions_payload": [{"question_type": "unsupported", "question_text": "x", "points": 100}],
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)

        with self.assertRaisesMessage(drf_serializers.ValidationError, "Unsupported question_type"):
            serializer.save(creator=self.teacher)

    def test_representation_counts_plain_mcq_and_code_analysis_without_duplicates(self):
        quiz = Quiz.objects.create(title="Mixed Quiz", creator=self.teacher, is_public=True)
        mcq = MultipleChoiceQuestion.objects.create(quiz=quiz, question_text="MCQ", points=100, min_answers=2, max_answers=4)
        Answer.objects.create(question=mcq, answer_text="A", is_correct=True, order=1)
        Answer.objects.create(question=mcq, answer_text="B", is_correct=False, order=2)
        analysis = CodeAnalysisQuestion.objects.create(
            quiz=quiz,
            question_text="Find bug",
            points=120,
            min_answers=2,
            max_answers=4,
            language="python",
            analysis_type="bug",
            code_snippet="print('x')",
        )
        Answer.objects.create(question=analysis, answer_text="Line 1", is_correct=True, order=1)
        Answer.objects.create(question=analysis, answer_text="Line 2", is_correct=False, order=2)

        data = QuizSerializer(instance=quiz).data

        self.assertEqual(data["question_count"], 2)
        self.assertEqual(sorted([row["question_type"] for row in data["questions"]]), ["code_analysis", "multiple_choice"])

    def test_update_with_questions_payload_replaces_existing_questions(self):
        quiz = Quiz.objects.create(title="Replace Questions", creator=self.teacher, is_public=True)
        TypeAnswerQuestion.objects.create(
            quiz=quiz,
            question_text="Old",
            points=100,
            correct_answers=["old"],
            case_sensitive=False,
            allow_partial_match=False,
            max_length=200,
        )
        serializer = QuizSerializer(instance=quiz, data={"questions_payload": [build_mcq_payload()]}, partial=True)

        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        self.assertEqual(TypeAnswerQuestion.objects.filter(quiz=quiz).count(), 0)
        self.assertEqual(MultipleChoiceQuestion.objects.filter(quiz=quiz).count(), 1)

    def test_update_without_questions_payload_keeps_existing_questions(self):
        quiz = Quiz.objects.create(title="Keep Questions", creator=self.teacher, is_public=True)
        TypeAnswerQuestion.objects.create(
            quiz=quiz,
            question_text="Keep me",
            points=100,
            correct_answers=["keep"],
            case_sensitive=False,
            allow_partial_match=False,
            max_length=200,
        )
        serializer = QuizSerializer(instance=quiz, data={"title": "Updated Title"}, partial=True)

        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        self.assertEqual(TypeAnswerQuestion.objects.filter(quiz=quiz).count(), 1)
        self.assertEqual(Quiz.objects.get(id=quiz.id).title, "Updated Title")
