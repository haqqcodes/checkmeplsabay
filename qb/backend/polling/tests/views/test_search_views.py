from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model

from polling.models.quiz import Quiz
from polling.models.tag import Tag

User = get_user_model()

class SearchQuizzesTestCase(TestCase):

    def setUp(self):
        self.url = reverse('quiz_search')
        self.tags_url = reverse('get_tags')

        self.student = User.objects.create_user(
            username='student1',
            email='student1@example.com',
            password='password123',
            role=User.Role.STUDENT
        )

        self.teacher = User.objects.create_user(
            username='teacher1',
            email='teacher1@example.com',
            password='password123',
            role=User.Role.TEACHER
        )

        self.tag1 = Tag.objects.create(name='Math')
        self.tag2 = Tag.objects.create(name='Science')

        self.quiz1 = Quiz.objects.create(
            title='Algebra Basics',
            description='Learn algebra',
            creator=self.student,
            is_public=True,
            rating=4,
            total_plays=10
        )
        self.quiz1.tags.add(self.tag1)

        self.quiz2 = Quiz.objects.create(
            title='Physics Intro',
            description='Learn physics',
            creator=self.student,
            is_public=True,
            rating=5,
            total_plays=20
        )
        self.quiz2.tags.add(self.tag2)
        
        self.quiz3 = Quiz.objects.create(
            title='Hidden Quiz',
            description='Should not appear',
            creator=self.student,
            is_public=False,
            total_plays=100
        )

    def test_search_quizzes_url(self):
        self.assertEqual(self.url, '/api/search/')

    def test_get_tags_url(self):
        self.assertEqual(self.tags_url, '/api/tags/')

    def test_get_tags(self):
        response = self.client.get(self.tags_url)
        self.assertEqual(response.status_code, 200)
        self.assertIn('Math', response.data)
        self.assertIn('Science', response.data)

    def test_search_requires_authentication(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 401)

    def test_teacher_can_access(self):
        self.client.force_login(self.teacher)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)

    def test_student_can_search(self):
        self.client.force_login(self.student)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)

    def test_search_by_query(self):
        self.client.force_login(self.student)
        response = self.client.get(self.url, {'q': 'Algebra'})
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['title'], 'Algebra Basics')

    def test_search_by_tags(self):
        self.client.force_login(self.student)
        response = self.client.get(self.url, {'tags': ['Math']})
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['title'], 'Algebra Basics')

    def test_search_by_creator(self):
        self.client.force_login(self.student)
        response = self.client.get(self.url, {'creator': 'student1'})
        self.assertEqual(len(response.data), 2)

    def test_sort_by_popular(self):
        self.client.force_login(self.student)
        response = self.client.get(self.url, {'sort': 'popular'})
        self.assertEqual(response.data[0]['title'], 'Physics Intro')

    def test_sort_by_newest(self):
        self.client.force_login(self.student)
        response = self.client.get(self.url, {'sort': 'newest'})
        self.assertEqual(response.status_code, 200)

    def test_sort_by_recommended(self):
        self.client.force_login(self.student)

        # Make quiz1 clearly worse than quiz2
        self.quiz1.rating = 1
        self.quiz1.save()

        self.quiz2.rating = 10
        self.quiz2.save()

        response = self.client.get(self.url, {'sort': 'recommended'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]['title'], 'Physics Intro')

    def test_sort_default(self):
        self.client.force_login(self.student)
        response = self.client.get(self.url, {'sort': 'invalid'})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)