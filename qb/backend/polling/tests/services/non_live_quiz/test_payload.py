from polling.models import User
from django.test import TestCase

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
from polling.services.non_live_quiz.payload import (
    build_answer_lookup,
    build_question_payload,
    parse_answer_ids,
    parse_attempt_response_lookup,
)



class NonLiveQuizPayloadServiceTests(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username="payload_teacher",
            email="payload_teacher@example.com",
            password="password123",
            role="TEACHER",
        )
        self.quiz = Quiz.objects.create(title="Payload Quiz", creator=self.teacher, is_public=True)

        self.mc_question = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz,
            question_text="Capital of France?",
            points=100,
            min_answers=2,
            max_answers=4,
        )
        self.correct_answer = Answer.objects.create(
            question=self.mc_question,
            answer_text="Paris",
            is_correct=True,
            order=1,
        )
        Answer.objects.create(
            question=self.mc_question,
            answer_text="Berlin",
            is_correct=False,
            order=2,
        )

        self.poll_question = PollQuestion.objects.create(
            quiz=self.quiz,
            question_text="Favorite season?",
            points=0,
            show_results_after=True,
        )
        self.poll_answer = PollAnswer.objects.create(
            question=self.poll_question,
            answer_text="Summer",
            order=1,
        )
        PollAnswer.objects.create(question=self.poll_question, answer_text="Winter", order=2)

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
        self.analysis_question = CodeAnalysisQuestion.objects.create(
            quiz=self.quiz,
            question_text="What is the output?",
            points=120,
            min_answers=2,
            max_answers=4,
            language="python",
            analysis_type="output",
            code_snippet="print(1 + 1)",
        )
        Answer.objects.create(
            question=self.analysis_question,
            answer_text="2",
            is_correct=True,
            order=1,
        )
        Answer.objects.create(
            question=self.analysis_question,
            answer_text="3",
            is_correct=False,
            order=2,
        )

    def test_build_question_payload_hides_solution_fields(self):
        payload = build_question_payload(self.quiz)

        self.assertEqual(len(payload), 5)
        mc_payload = next(row for row in payload if row["question_type"] == "multiple_choice")
        type_payload = next(row for row in payload if row["question_type"] == "type_answer")
        code_payload = next(row for row in payload if row["question_type"] == "code_drag_drop")
        analysis_payload = next(row for row in payload if row["question_type"] == "code_analysis")

        self.assertEqual(mc_payload["correct_answer_count"], 1)
        self.assertNotIn("is_correct", mc_payload["answers"][0])
        self.assertNotIn("correct_answers", type_payload)
        self.assertNotIn("correct_order", code_payload)
        self.assertEqual(analysis_payload["analysis_type"], "output")
        self.assertEqual(analysis_payload["language"], "python")
        self.assertEqual(analysis_payload["correct_answer_count"], 1)
        self.assertNotIn("is_correct", analysis_payload["answers"][0])

    def test_parse_answer_ids_normalizes_single_and_list_values(self):
        self.assertEqual(parse_answer_ids(self.correct_answer.id), {self.correct_answer.id})
        self.assertEqual(parse_answer_ids([None, "", str(self.correct_answer.id)]), {self.correct_answer.id})

    def test_parse_attempt_response_lookup_ignores_invalid_items(self):
        responses = [
            {
                "question_type": "multiple_choice",
                "question_id": str(self.mc_question.id),
                "answer": self.correct_answer.id,
            },
            {"question_type": "poll", "question_id": "oops", "answer": self.poll_answer.id},
            {"question_type": "", "question_id": self.type_question.id, "answer": "water"},
            "not-a-dict",
        ]

        lookup = parse_attempt_response_lookup(responses)

        self.assertEqual(
            lookup,
            {
                ("multiple_choice", self.mc_question.id): self.correct_answer.id,
            },
        )

    def test_build_answer_lookup_deduplicates_by_question_key(self):
        lookup = build_answer_lookup(
            [
                {
                    "question_type": "type_answer",
                    "question_id": self.type_question.id,
                    "answer": "first",
                },
                {
                    "question_type": "type_answer",
                    "question_id": self.type_question.id,
                    "answer": "second",
                },
            ]
        )

        self.assertEqual(
            lookup,
            {
                ("type_answer", self.type_question.id): "second",
            },
        )
