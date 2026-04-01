from django.test import TestCase
from django.utils.timezone import now
from datetime import timedelta
from polling.models import Quiz, User

class TestQuizModelAndScores(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username="teacher",
            email="teacher@test.com",
            password="pass123",
            role=User.Role.TEACHER,
        )
        self.student = User.objects.create_user(
            username="student",
            email="student@test.com",
            password="pass123",
            role=User.Role.STUDENT,
        )
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.teacher, rating=0)

    def test_brand_new_quiz_score_near_max(self):
        self.assertAlmostEqual(self.quiz.recommended_score, 16.8, delta=0.1)

    def test_score_decreases_over_time(self):
        Quiz.objects.filter(pk=self.quiz.pk).update(created_at=now() - timedelta(hours=100))
        self.quiz.refresh_from_db()
        self.assertAlmostEqual(self.quiz.recommended_score, 6.8, delta=0.1)

    def test_score_never_goes_negative(self):
        Quiz.objects.filter(pk=self.quiz.pk).update(created_at=now() - timedelta(hours=200))
        self.quiz.refresh_from_db()
        self.assertEqual(self.quiz.recommended_score, 0)
        
    def test_upvote_and_retract(self):
        self.quiz.upvote(self.student)
        self.assertTrue(self.quiz.has_been_upvoted(self.student))
        self.assertEqual(self.quiz.rating, 1)

        self.quiz.upvote(self.student)
        self.assertFalse(self.quiz.has_been_upvoted(self.student))
        self.assertEqual(self.quiz.rating, 0)

    def test_downvote_and_retract(self):
        self.quiz.downvote(self.student)
        self.assertTrue(self.quiz.has_been_downvoted(self.student))
        self.assertEqual(self.quiz.rating, -1)

        self.quiz.downvote(self.student)
        self.assertFalse(self.quiz.has_been_downvoted(self.student))
        self.assertEqual(self.quiz.rating, 0)

    def test_switch_votes(self):
        self.quiz.upvote(self.student)
        self.assertEqual(self.quiz.rating, 1)
        
        self.quiz.downvote(self.student)
        self.assertEqual(self.quiz.rating, -1)
        self.assertFalse(self.quiz.has_been_upvoted(self.student))
        self.assertTrue(self.quiz.has_been_downvoted(self.student))

        self.quiz.upvote(self.student)
        self.assertEqual(self.quiz.rating, 1)
        self.assertTrue(self.quiz.has_been_upvoted(self.student))
        self.assertFalse(self.quiz.has_been_downvoted(self.student))

    def test_str_representation(self):
        self.assertEqual(str(self.quiz), "Test Quiz")