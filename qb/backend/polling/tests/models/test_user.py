from django.test import TestCase
from polling.models import User, Quiz, Game

class TestUserModel(TestCase):
    def setUp(self):
        """Set up test users to keep test functions short and DRY."""
        self.student = User.objects.create_user(
            username="student1", 
            email="s1@ex.com", 
            display_name="Student Hanad"
        )
        self.teacher = User.objects.create_user(
            username="teacher1", 
            email="t1@ex.com", 
            role=User.Role.TEACHER
        )

    def test_user_creation_and_role_defaults(self):
        
        self.assertEqual(self.student.role, User.Role.STUDENT)
        self.assertEqual(self.teacher.role, User.Role.TEACHER)
        self.assertTrue(self.student.check_password(None) is False)

    def test_user_string_representation(self):
        student_str = str(self.student)
        teacher_str = str(self.teacher)

        self.assertEqual(student_str, "Student Hanad")
        self.assertEqual(teacher_str, "teacher1")

    def test_friend_properties_empty_by_default(self):
        friends = self.student.friends
        incoming = self.student.incoming_requests
        outgoing = self.student.outgoing_requests

        self.assertFalse(friends.exists())
        self.assertFalse(incoming.exists())
        self.assertFalse(outgoing.exists())

    def test_get_friends_quizzes_empty_by_default(self):
        quizzes = self.student.get_friends_quizzes()

        self.assertFalse(quizzes.exists())