from django.test import TestCase
from django.utils import timezone
from polling.models.game import Game
from polling.models.quiz import Quiz
from polling.models.user import User

class TestGameModel(TestCase):

    def setUp(self):
        self.host = User.objects.create(
            username="teacher",
            display_name="teacher"
        )
        self.quiz = Quiz.objects.create(
            title="Quiz",
            creator=self.host
        )

    def test_game_creation_and_defaults(self):
        game = Game.objects.create(
            pin="123456",
            quiz=self.quiz,
            host=self.host
        )
        self.assertEqual(game.pin, "123456")
        self.assertEqual(game.status, 'waiting')
        self.assertEqual(game.current_question_index, 0)
        self.assertEqual(game.score, 0)
        self.assertIsNotNone(game.created_at)

    def test_game_str_method(self):
        game = Game.objects.create(
            pin="654321",
            quiz=self.quiz,
            host=self.host
        )
        expected_str = f"Game 654321 - Quiz"
        self.assertEqual(str(game), expected_str)

    def test_game_status_transitions(self):
        game = Game.objects.create(
            pin="111222",
            quiz=self.quiz,
            host=self.host
        )
        game.status = 'active'
        game.started_at = timezone.now()
        game.save()
        
        updated_game = Game.objects.get(pin="111222")
        self.assertEqual(updated_game.status, 'active')
        self.assertIsNotNone(updated_game.started_at)

    def test_cascade_delete_user(self):
        Game.objects.create(pin="999888", quiz=self.quiz, host=self.host)
        self.host.delete()
        self.assertEqual(Game.objects.count(), 0)

    def test_cascade_delete_quiz(self):
        Game.objects.create(pin="777666", quiz=self.quiz, host=self.host)
        self.quiz.delete()
        self.assertEqual(Game.objects.count(), 0)

    def test_ordering(self):
        Game.objects.create(pin="000001", quiz=self.quiz, host=self.host)
        Game.objects.create(pin="000002", quiz=self.quiz, host=self.host)
        
        games = Game.objects.all()
        self.assertEqual(games[0].pin, "000002")