from datetime import timedelta
from django.test import TestCase
from django.utils import timezone

from polling.models import User, Quiz, Game
from polling.models.participant import Participant
from polling.models.quiz_attempt import QuizAttempt
from polling.serializers.user_serializer import UserSerializer
from polling.serializers.simple_user_serializer import SimpleUserSerializer

class UserSerializerTest(TestCase):
    
    def setUp(self):
        """Extracts database creation to keep tests well under 25 lines."""
        self.now = timezone.now()
        
        self.mixed_user = User.objects.create(email="student@ex.com", username="mixed", role="STUDENT")
        self.empty_user = User.objects.create(email="empty@ex.com", username="empty", role="STUDENT")
        self.nonlive_user = User.objects.create(email="nonlive@ex.com", username="nonlive", role="STUDENT")
        self.live_user = User.objects.create(email="live@ex.com", username="live", role="STUDENT")
        
        self.q1 = Quiz.objects.create(title="Quiz 1", creator=self.mixed_user)
        self.q2 = Quiz.objects.create(title="Quiz 2", creator=self.mixed_user)
        self.q3 = Quiz.objects.create(title="Quiz 3", creator=self.mixed_user)
        self.q4 = Quiz.objects.create(title="Quiz 4", creator=self.mixed_user)

    def _setup_mixed_data(self):
        """Helper to create mixed live/non-live data for the mixed user."""
        g1 = Game.objects.create(quiz=self.q1, host=self.mixed_user, pin="111")
        g2 = Game.objects.create(quiz=self.q2, host=self.mixed_user, pin="222")
        Game.objects.filter(id=g1.id).update(created_at=self.now - timedelta(days=4))
        Game.objects.filter(id=g2.id).update(created_at=self.now - timedelta(days=3))

        Participant.objects.create(user=self.mixed_user, game=g1, score=8, is_active=False, joined_at=self.now - timedelta(days=4))
        Participant.objects.create(user=self.mixed_user, game=g2, score=10, is_active=True, joined_at=self.now - timedelta(days=3))

        a1 = QuizAttempt.objects.create(user=self.mixed_user, quiz=self.q3, score=80, earned_points=80, max_points=100)
        a2 = QuizAttempt.objects.create(user=self.mixed_user, quiz=self.q4, score=60, earned_points=60, max_points=100)
        QuizAttempt.objects.filter(id=a1.id).update(completed_at=self.now)
        QuizAttempt.objects.filter(id=a2.id).update(completed_at=self.now - timedelta(hours=1))

    def _setup_nonlive_data(self):
        """Helper to create non-live attempts."""
        a1 = QuizAttempt.objects.create(user=self.nonlive_user, quiz=self.q1, score=90, earned_points=90, max_points=100)
        a2 = QuizAttempt.objects.create(user=self.nonlive_user, quiz=self.q2, score=70, earned_points=70, max_points=100)
        a3 = QuizAttempt.objects.create(user=self.nonlive_user, quiz=self.q3, score=50, earned_points=50, max_points=100)
        
        QuizAttempt.objects.filter(id=a1.id).update(completed_at=self.now - timedelta(hours=2))
        QuizAttempt.objects.filter(id=a2.id).update(completed_at=self.now - timedelta(hours=1))
        QuizAttempt.objects.filter(id=a3.id).update(completed_at=self.now)

    def _setup_live_data(self):
        """Helper to create live game participant data."""
        g1 = Game.objects.create(quiz=self.q1, host=self.live_user, pin="333")
        g2 = Game.objects.create(quiz=self.q2, host=self.live_user, pin="444")
        g3 = Game.objects.create(quiz=self.q3, host=self.live_user, pin="555")

        Participant.objects.create(user=self.live_user, game=g1, score=4, is_active=False, joined_at=self.now - timedelta(days=3))
        Participant.objects.create(user=self.live_user, game=g2, score=7, is_active=True, joined_at=self.now - timedelta(days=2))
        Participant.objects.create(user=self.live_user, game=g3, score=9, is_active=True, joined_at=self.now - timedelta(days=1))

    def test_user_serializer_with_mixed_live_and_non_live_data(self):
        self._setup_mixed_data()
        data = UserSerializer(self.mixed_user).data

        self.assertEqual(data["quizzes_attempted"], 4)
        self.assertEqual(data["quizzes_completed"], 3)
        self.assertEqual(data["average_score"], 70.0)
        self.assertEqual(len(data["joined_quizzes"]), 2)
        
        self.assertEqual(data["joined_quizzes"][0]["title"], "Quiz 2") 
        self.assertEqual(data["joined_quizzes"][1]["title"], "Quiz 1")

    def test_user_serializer_with_no_quizzes(self):
        data = UserSerializer(self.empty_user).data

        self.assertEqual(data["quizzes_attempted"], 0)
        self.assertEqual(data["quizzes_completed"], 0)
        self.assertEqual(data["average_score"], 0)
        self.assertEqual(data["joined_quizzes"], [])

    def test_user_serializer_with_only_non_live_quizzes(self):
        self._setup_nonlive_data()
        data = UserSerializer(self.nonlive_user).data

        self.assertEqual(data["quizzes_attempted"], 3)
        self.assertEqual(data["quizzes_completed"], 3)
        self.assertEqual(data["average_score"], 70.0)
        self.assertEqual(data["joined_quizzes"][0]["title"], "Quiz 3") # Most recent

    def test_user_serializer_with_only_live_quizzes(self):
        self._setup_live_data()
        data = UserSerializer(self.live_user).data

        self.assertEqual(data["quizzes_attempted"], 3)
        self.assertEqual(data["quizzes_completed"], 2) # Only 2 active
        self.assertEqual(data["average_score"], 0) 
        self.assertEqual(data["joined_quizzes"][0]["title"], "Quiz 3") # Most recent

class SimpleUserSerializerTest(TestCase):
    def test_simple_user_serializer_output(self):
        user = User.objects.create(username="simple", role="TEACHER", display_name="Simple")
        data = SimpleUserSerializer(user).data
        
        self.assertEqual(data["username"], "simple")
        self.assertEqual(data["role"], "TEACHER")
        self.assertNotIn("quizzes_completed", data)