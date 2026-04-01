from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate
from unittest.mock import patch
from polling.models import User
from polling.views.student_recent_attempts_view import StudentRecentAttemptsAPIView

class TestStudentRecentAttemptsAPIView(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.student = User.objects.create_user(username="student1", password="pw", role=User.Role.STUDENT)

    @patch('polling.views.student_recent_attempts_view.build_attempt_data')
    def test_get_recent_attempts(self, mock_build_attempt_data):
        mock_build_attempt_data.return_value = (["quiz1", "quiz2", "quiz3"], None, None)
        
        request = self.factory.get('/recent-attempts/')
        force_authenticate(request, user=self.student)
        view = StudentRecentAttemptsAPIView.as_view()
        
        response = view(request)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["attempted_quizzes"], ["quiz1", "quiz2", "quiz3"])
        mock_build_attempt_data.assert_called_once_with(self.student)