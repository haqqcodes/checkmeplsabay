from django.test import TestCase
from polling.auth.utils import normalize_email, verify_user_password
from polling.models import User


class AuthUtilsTest(TestCase):

    def test_normalize_email(self):
        result = normalize_email("  TEST@Example.COM ")
        self.assertEqual(result, "test@example.com")

    def test_verify_user_password_correct(self):
        user = User.objects.create(email="test@test.com", username="u1")
        user.set_password("Password1")
        user.save()

        self.assertTrue(verify_user_password(user, "Password1"))

    def test_verify_user_password_wrong(self):
        user = User.objects.create(email="test2@test.com", username="u2")
        user.set_password("Password1")
        user.save()

        self.assertFalse(verify_user_password(user, "WrongPass1"))