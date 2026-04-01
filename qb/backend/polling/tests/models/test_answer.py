from django.test import TestCase
from polling.models.answers import Answer, PollAnswer
from polling.models.question import MultipleChoiceQuestion, PollQuestion
from polling.models.quiz import Quiz
from polling.models.user import User

class TestAnswerModels(TestCase):

    def setUp(self):
        self.user = User.objects.create(
            username="test_host", 
            display_name="Host"
        )
        
        self.quiz = Quiz.objects.create(
            title="General Knowledge", 
             creator=self.user
        )

        self.mc_question = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz,
            question_text="2+2?",
            points=10
        )
        self.poll_question = PollQuestion.objects.create(
            quiz=self.quiz,
            question_text="Favorite colour?"
        )

    def test_answer_creation_and_defaults(self):
        answer = Answer.objects.create(
            question=self.mc_question,
            answer_text="4"
        )
        self.assertEqual(answer.answer_text, "4")
        self.assertFalse(answer.is_correct)
        self.assertEqual(answer.order, 0)

    def test_answer_str_method(self):
        correct = Answer.objects.create(
            question=self.mc_question,
            answer_text="Correct",
            is_correct=True
        )
        incorrect = Answer.objects.create(
            question=self.mc_question,
            answer_text="Wrong",
            is_correct=False
        )
        self.assertEqual(str(correct), "Correct")
        self.assertEqual(str(incorrect), "Wrong")

    def test_poll_answer_creation_and_votes(self):
        poll_ans = PollAnswer.objects.create(
            question=self.poll_question,
            answer_text="Blue",
            response_count=10
        )
        self.assertEqual(poll_ans.answer_text, "Blue")
        self.assertEqual(poll_ans.response_count, 10)
        self.assertEqual(poll_ans.order, 0)

    def test_poll_answer_str_method(self):
        poll_ans = PollAnswer.objects.create(
            question=self.poll_question,
            answer_text="Red",
            response_count=5
        )
        self.assertEqual(str(poll_ans), "Red (5 votes)")

    def test_cascade_deletion(self):
        Answer.objects.create(question=self.mc_question, answer_text="Option A")
        self.mc_question.delete()
        self.assertEqual(Answer.objects.count(), 0)