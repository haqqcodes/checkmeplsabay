from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from polling.models import Quiz, User



class TeacherStatsTestCase(APITestCase):

    def setUp(self):
        """Centralized setup to keep test functions short and DRY."""
        self.teacher = User.objects.create_user(
            username='teacher1',
            email='teacher1@example.com',
            password='password123',
            role=User.Role.TEACHER,
            display_name='Teacher One'
        )
        self.empty_teacher = User.objects.create_user(
            username='teacher2',
            email='teacher2@example.com',
            password='password123',
            role=User.Role.TEACHER
        )
        self.student = User.objects.create_user(
            username='student1',
            email='student1@example.com',
            password='password123',
            role=User.Role.STUDENT
        )

        self.teacher_url = reverse('teacher_stats', args=[self.teacher.id])
        self.empty_teacher_url = reverse('teacher_stats', args=[self.empty_teacher.id])
        self.student_url = reverse('teacher_stats', args=[self.student.id])

        Quiz.objects.create(title='Quiz 1', creator=self.teacher, is_public=True)
        Quiz.objects.create(title='Quiz 2', creator=self.teacher, is_public=False)
        Quiz.objects.create(title='Quiz 3', creator=self.teacher, is_public=True)

    def test_get_teacher_stats_success(self):

        response = self.client.get(self.teacher_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['teacher_id'], self.teacher.id)
        self.assertEqual(response.data['username'], 'teacher1')
        self.assertEqual(response.data['display_name'], 'Teacher One')
        self.assertEqual(response.data['total_quizzes'], 3)
        self.assertEqual(response.data['public_quizzes'], 2)
        self.assertEqual(response.data['private_quizzes'], 1)

    def test_teacher_with_no_quizzes_returns_zeros(self):

        response = self.client.get(self.empty_teacher_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_quizzes'], 0)
        self.assertEqual(response.data['public_quizzes'], 0)
        self.assertEqual(response.data['private_quizzes'], 0)

    def test_non_teacher_returns_404(self):

        response = self.client.get(self.student_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)