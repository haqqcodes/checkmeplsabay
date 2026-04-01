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
    User
)
from polling.services.non_live_quiz.scoring import (
    build_question_maps,
    build_review_payload,
    score_quiz_attempt,
    validate_question_references,
)




class NonLiveQuizScoringServiceTests(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username="scoring_teacher",
            email="scoring_teacher@example.com",
            password="password123",
            role="TEACHER",
        )
        self.quiz = Quiz.objects.create(title="Scoring Quiz", creator=self.teacher, is_public=True)

        self.mc_question = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz,
            question_text="Capital of France?",
            points=100,
            min_answers=2,
            max_answers=4,
        )
        self.mc_correct = Answer.objects.create(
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
            points=40,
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
            points=80,
            correct_answers=["water"],
            case_sensitive=False,
            allow_partial_match=False,
            max_length=100,
        )

        self.code_question = CodeDragDropQuestion.objects.create(
            quiz=self.quiz,
            question_text="Arrange function blocks",
            points=60,
            language="python",
            code_blocks=["return a + b", "def add(a, b):"],
            correct_order=["def add(a, b):", "return a + b"],
        )

    def test_validate_question_references_rejects_invalid_types_and_ids(self):
        question_maps = build_question_maps(self.quiz)

        unsupported = validate_question_references(
            {("essay", self.mc_question.id): "answer"},
            question_maps,
        )
        invalid_id = validate_question_references(
            {("multiple_choice", 999999): "answer"},
            question_maps,
        )

        self.assertEqual(unsupported, "Unsupported question_type: essay")
        self.assertEqual(invalid_id, "Invalid multiple_choice question_id: 999999")

    def test_score_quiz_attempt_returns_expected_totals_and_normalized_responses(self):
        answer_lookup = {
            ("multiple_choice", self.mc_question.id): self.mc_correct.id,
            ("poll", self.poll_question.id): [self.poll_answer.id],
            ("type_answer", self.type_question.id): " wrong ",
            ("code_drag_drop", self.code_question.id): ["def add(a, b):", "return a + b"],
        }

        result = score_quiz_attempt(self.quiz, answer_lookup)

        self.assertEqual(result["earned_points"], 200)
        self.assertEqual(result["max_points"], 280)
        self.assertEqual(result["score"], 71.43)
        self.assertEqual(result["answered_count"], 4)
        self.assertEqual(len(result["question_results"]), 4)
        self.assertEqual(len(result["normalized_responses"]), 4)

        type_response = next(
            row for row in result["normalized_responses"] if row["question_type"] == "type_answer"
        )
        self.assertEqual(type_response["answer"], "wrong")

    def test_build_review_payload_handles_malformed_submitted_answers(self):
        answer_lookup = {
            ("multiple_choice", self.mc_question.id): "not-a-number",
            ("poll", self.poll_question.id): None,
            ("type_answer", self.type_question.id): None,
            ("code_drag_drop", self.code_question.id): "wrong-shape",
        }

        review = build_review_payload(self.quiz, answer_lookup)

        self.assertEqual(len(review["question_results"]), 4)
        self.assertEqual(review["answered_count"], 0)
        self.assertTrue(all(not item["correct"] for item in review["question_results"]))

    def test_score_quiz_attempt_includes_code_analysis_results(self):
        analysis_question = CodeAnalysisQuestion.objects.create(
            quiz=self.quiz,
            question_text="Find output",
            points=70,
            min_answers=2,
            max_answers=4,
            language="python",
            analysis_type="output",
            code_snippet="print(1 + 1)",
        )
        correct = Answer.objects.create(
            question=analysis_question,
            answer_text="2",
            is_correct=True,
            order=1,
        )
        Answer.objects.create(
            question=analysis_question,
            answer_text="3",
            is_correct=False,
            order=2,
        )

        answer_lookup = {
            ("multiple_choice", self.mc_question.id): self.mc_correct.id,
            ("poll", self.poll_question.id): [self.poll_answer.id],
            ("type_answer", self.type_question.id): "water",
            ("code_drag_drop", self.code_question.id): ["def add(a, b):", "return a + b"],
            ("code_analysis", analysis_question.id): [correct.id],
        }

        result = score_quiz_attempt(self.quiz, answer_lookup)

        self.assertEqual(result["max_points"], 350)
        self.assertEqual(result["earned_points"], 350)
        self.assertEqual(result["score"], 100.0)
        self.assertEqual(result["answered_count"], 5)
        analysis_result = next(
            row for row in result["question_results"] if row["question_type"] == "code_analysis"
        )
        self.assertTrue(analysis_result["correct"])
