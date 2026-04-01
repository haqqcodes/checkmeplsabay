from django.core.management import call_command
from django.test import TestCase

from polling.models import (
    Quiz,
    MultipleChoiceQuestion,
    PollQuestion,
    TypeAnswerQuestion,
)


class SeedCommandTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed")

    def test_quiz_created(self):
        self.assertGreaterEqual(Quiz.objects.count(), 1)
        quiz = Quiz.objects.first()
        self.assertIsNotNone(quiz.creator)

    def test_mcq_integrity(self):
        self.assertGreater(MultipleChoiceQuestion.objects.count(), 0)
        for mcq in MultipleChoiceQuestion.objects.all():
            answers = mcq.answers.all()
            self.assertEqual(answers.count(), 4)
            self.assertEqual(answers.filter(is_correct=True).count(), 1)
            self.assertEqual(
                set(a.order for a in answers),
                {1, 2, 3, 4},
            )

    def test_poll_integrity(self):
        self.assertGreater(PollQuestion.objects.count(), 0)
        for poll in PollQuestion.objects.all():
            answers = poll.answers.all()
            self.assertGreaterEqual(answers.count(), 2)
            self.assertTrue(all(a.response_count >= 0 for a in answers))

    def test_type_answer_integrity(self):
        self.assertGreater(TypeAnswerQuestion.objects.count(), 0)
        for tq in TypeAnswerQuestion.objects.all():
            self.assertIsInstance(tq.correct_answers, list)
            self.assertGreater(len(tq.correct_answers), 0)
            self.assertTrue(tq.check_answer(tq.correct_answers[0]))