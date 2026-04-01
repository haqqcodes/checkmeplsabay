from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate
from unittest.mock import patch, MagicMock
from polling.models import Quiz, User
from polling.views.upvote_downvote_views import QuizUpvoteAPIView, QuizDownvoteAPIView

class TestUpvoteDownvoteViews(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.student = User.objects.create_user(username="student", password="pw", role=User.Role.STUDENT)
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.student, rating=0)

    @patch('polling.models.Quiz.upvote')
    def test_upvote_quiz(self, mock_upvote):
        request = self.factory.post(f'/quiz/{self.quiz.pk}/upvote/')
        force_authenticate(request, user=self.student)
        view = QuizUpvoteAPIView.as_view()
        
        response = view(request, pk=self.quiz.pk)
        
        self.assertEqual(response.status_code, 200)
        self.assertIn('rating', response.data)
        mock_upvote.assert_called_once_with(self.student)

    @patch('polling.models.Quiz.downvote')
    def test_downvote_quiz(self, mock_downvote):
        request = self.factory.post(f'/quiz/{self.quiz.pk}/downvote/')
        force_authenticate(request, user=self.student)
        view = QuizDownvoteAPIView.as_view()
        
        response = view(request, pk=self.quiz.pk)
        
        self.assertEqual(response.status_code, 200)
        self.assertIn('rating', response.data)
        mock_downvote.assert_called_once_with(self.student)