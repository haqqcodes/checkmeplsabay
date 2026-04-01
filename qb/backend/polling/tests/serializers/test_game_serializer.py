from django.test import TestCase
from polling.models import Game, Quiz, User, Participant
from polling.serializers import GameSerializer


class TestGameSerializer(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="teacher",
            email="teacher@test.com",
            password="pass123",
            role=User.Role.TEACHER,
        )
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.user)
        self.game = Game.objects.create(
            pin="123456", host=self.user, quiz=self.quiz, status="waiting"
        )

    def test_participant_count_is_zero_with_no_participants(self):
        output = GameSerializer(self.game).data
        self.assertEqual(output["participant_count"], 0)

    def test_participant_count_reflects_actual_participants(self):
        Participant.objects.create(game=self.game, display_name="Player 1", guest_token="token1")
        Participant.objects.create(game=self.game, display_name="Player 2", guest_token="token2")
        output = GameSerializer(self.game).data
        self.assertEqual(output["participant_count"], 2)