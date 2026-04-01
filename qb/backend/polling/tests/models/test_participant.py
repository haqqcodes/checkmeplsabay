from django.test import TestCase
from django.db.utils import IntegrityError
from polling.models import User, Quiz, Game
from polling.models.participant import Participant

class TestParticipantModel(TestCase):
    def setUp(self):
        """Set up base game architecture for participant testing."""
        self.user = User.objects.create_user(username="u1", email="u1@ex.com")
        self.quiz = Quiz.objects.create(title="Logic Quiz", creator=self.user)
        self.game = Game.objects.create(pin="123456", host=self.user, quiz=self.quiz)

    def test_guest_token_auto_generated_on_save(self):
        guest = Participant(game=self.game, display_name="Guest Player")
        
        guest.save()
        
        self.assertIsNotNone(guest.guest_token)
        self.assertTrue(len(guest.guest_token) > 20) # Ensures it generated a secure token
        self.assertTrue(guest.is_guest)

    def test_authenticated_user_has_no_token(self):
        auth_part = Participant.objects.create(
            game=self.game, 
            user=self.user, 
            display_name="Auth Player"
        )
        
        self.assertIsNone(auth_part.guest_token)
        self.assertFalse(auth_part.is_guest)

    def test_constraint_user_cannot_join_game_twice(self):
        Participant.objects.create(game=self.game, user=self.user, display_name="P1")
        
        with self.assertRaises(IntegrityError):
            Participant.objects.create(game=self.game, user=self.user, display_name="P2")

    def test_constraint_auth_user_cannot_have_guest_token(self):
        invalid_participant = Participant(
            game=self.game, 
            user=self.user, 
            display_name="Hacker", 
            guest_token="illegal-token-123"
        )
        
        with self.assertRaises(IntegrityError):
            invalid_participant.save()

    def test_string_representation(self):
        guest = Participant.objects.create(game=self.game, display_name="Hanad")
        
        self.assertEqual(str(guest), "Hanad in 123456")