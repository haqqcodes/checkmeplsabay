from django.test import TestCase
from polling.models import (
    TypeAnswerQuestion, 
    MultipleChoiceQuestion, 
    PollQuestion, 
    Quiz, 
    User
)


class TestTypeAnswerQuestion(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="teacher",
            email="teacher@test.com",
            password="pass123",
            role=User.Role.TEACHER
        )
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.user)
        self.question = TypeAnswerQuestion.objects.create(
            quiz=self.quiz,
            question_text="What is the capital of France?",
            correct_answers=["Paris"],
            case_sensitive=False
        )

    def test_correct_answer_case_insensitive(self):
        self.assertTrue(self.question.check_answer("paris"))
        self.assertTrue(self.question.check_answer("PARIS"))
        self.assertTrue(self.question.check_answer("Paris"))

    def test_wrong_answer(self):
        self.assertFalse(self.question.check_answer("London"))

    def test_case_sensitive_correct(self):
        self.question.case_sensitive = True
        self.assertTrue(self.question.check_answer("Paris"))

    def test_case_sensitive_wrong_case(self):
        self.question.case_sensitive = True
        self.assertFalse(self.question.check_answer("paris"))

    def test_partial_match_allowed(self):
        self.question.allow_partial_match = True
        self.assertTrue(self.question.check_answer("I think it is Paris actually"))

    def test_partial_match_not_allowed(self):
        self.question.allow_partial_match = False
        self.assertFalse(self.question.check_answer("I think it is Paris"))

    def test_empty_answer(self):
        self.assertFalse(self.question.check_answer(""))

    def test_multiple_correct_answers(self):
        self.question.correct_answers = ["Paris", "City of Light"]
        self.assertTrue(self.question.check_answer("city of light"))


class TestMultipleChoiceQuestion(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="teacher",
            email="teacher@test.com",
            password="pass123",
            role=User.Role.TEACHER
        )
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.user)
        self.question = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz,
            question_text="What color is the sky?",
        )

    def test_validate_answers_no_correct_answer_raises(self):
        with self.assertRaises(ValueError):
            self.question.validate_answers()

    def test_validate_answers_with_correct_answer(self):
        self.question.answers.create(answer_text="Blue", is_correct=True)
        self.assertTrue(self.question.validate_answers())

    def test_validate_answers_with_only_incorrect_answers(self):
        self.question.answers.create(answer_text="Blue", is_correct=False)
        self.question.answers.create(answer_text="Red", is_correct=False)
        with self.assertRaises(ValueError):
            self.question.validate_answers()

    def test_validate_answers_multiple_correct(self):
        self.question.allow_multiple_correct = True
        self.question.answers.create(answer_text="Blue", is_correct=True)
        self.question.answers.create(answer_text="Sky blue", is_correct=True)
        self.assertTrue(self.question.validate_answers())


class TestPollQuestion(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="teacher",
            email="teacher@test.com",
            password="pass123",
            role=User.Role.TEACHER
        )
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.user)
        self.question = PollQuestion.objects.create(
            quiz=self.quiz,
            question_text="Favourite colour?"
        )

    def test_get_results_correct_percentages(self):
        self.question.answers.create(answer_text="Blue", response_count=75)
        self.question.answers.create(answer_text="Red", response_count=25)

        results = self.question.get_results()
        blue = next(r for r in results if r['answer'] == 'Blue')
        red = next(r for r in results if r['answer'] == 'Red')

        self.assertEqual(blue['percentage'], 75.0)
        self.assertEqual(red['percentage'], 25.0)

    def test_get_results_counts_are_correct(self):
        self.question.answers.create(answer_text="Blue", response_count=75)
        self.question.answers.create(answer_text="Red", response_count=25)

        results = self.question.get_results()
        blue = next(r for r in results if r['answer'] == 'Blue')

        self.assertEqual(blue['count'], 75)

    def test_get_results_no_responses_returns_zero_percentage(self):
        self.question.answers.create(answer_text="Blue", response_count=0)
        results = self.question.get_results()
        self.assertEqual(results[0]['percentage'], 0)

    def test_get_results_no_answers_returns_empty_list(self):
        results = self.question.get_results()
        self.assertEqual(results, [])

    def test_get_results_percentages_sum_to_100(self):
        self.question.answers.create(answer_text="Blue", response_count=30)
        self.question.answers.create(answer_text="Red", response_count=50)
        self.question.answers.create(answer_text="Green", response_count=20)

        results = self.question.get_results()
        total = sum(r['percentage'] for r in results)
        self.assertAlmostEqual(total, 100.0)

    def test_get_results_rounding(self):
        self.question.answers.create(answer_text="A", response_count=1)
        self.question.answers.create(answer_text="B", response_count=1)
        self.question.answers.create(answer_text="C", response_count=1)

        results = self.question.get_results()
        for r in results:
            self.assertEqual(r['percentage'], 33.3)
