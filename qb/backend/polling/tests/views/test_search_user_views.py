from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model

User = get_user_model()

class SearchUsersTestCase(TestCase):

    def setUp(self):
        self.url = reverse('user_search')

        self.student1 = User.objects.create_user(
            username='student1',
            email='student1@example.com',
            password='password123',
            role=User.Role.STUDENT,
            display_name='Alpha Student'
        )

        self.student2 = User.objects.create_user(
            username='student2',
            email='student2@example.com',
            password='password123',
            role=User.Role.STUDENT,
            display_name='Beta Student'
        )

        self.teacher1 = User.objects.create_user(
            username='teacher1',
            email='teacher1@example.com',
            password='password123',
            role=User.Role.TEACHER,
            display_name='Alpha Teacher'
        )

        self.teacher2 = User.objects.create_user(
            username='teacher2',
            email='teacher2@example.com',
            password='password123',
            role=User.Role.TEACHER,
            display_name='Beta Teacher'
        )

    def test_search_users_url(self):
        self.assertEqual(self.url, '/api/search/users/')

    def test_requires_authentication(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 401)

    def test_student_sees_only_students(self):
        self.client.force_login(self.student1)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)
        for user in response.data:
            self.assertEqual(user['role'], 'STUDENT')

    def test_teacher_sees_only_teachers(self):
        self.client.force_login(self.teacher1)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)
        for user in response.data:
            self.assertEqual(user['role'], 'TEACHER')

    def test_search_by_username(self):
        self.client.force_login(self.student1)
        response = self.client.get(self.url, {'q': 'student2'})
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['username'], 'student2')

    def test_search_by_display_name(self):
        self.client.force_login(self.teacher1)
        response = self.client.get(self.url, {'q': 'Beta'})
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['display_name'], 'Beta Teacher')

    def test_search_by_email(self):
        self.client.force_login(self.student1)
        response = self.client.get(self.url, {'q': 'student2@example.com'})
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['username'], 'student2')

    def test_empty_query_returns_all_filtered_users(self):
        self.client.force_login(self.student1)
        response = self.client.get(self.url, {'q': ''})
        self.assertEqual(len(response.data), 2)