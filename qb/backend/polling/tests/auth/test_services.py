from django.test import TestCase
from polling.auth.services import AuthService
from polling.auth.exceptions import InvalidCredentialsError, UserAlreadyExistsError
from polling.models import User


class AuthServiceTest(TestCase):

    def test_register_user_success(self):
        user = AuthService.register_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1"
        )

        self.assertEqual(user.email, "test@test.com")
        self.assertTrue(user.check_password("StrongPass1"))

    def test_register_duplicate_email_fails(self):
        AuthService.register_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1"
        )

        with self.assertRaises(UserAlreadyExistsError):
            AuthService.register_user(
                email="test@test.com",
                username="user2",
                password="StrongPass1"
            )

    def test_authenticate_user_success(self):
        user = AuthService.register_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1"
        )

        result = AuthService.authenticate_user("test@test.com", "StrongPass1")
        self.assertEqual(result.id, user.id)

    def test_authenticate_user_wrong_password(self):
        AuthService.register_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1"
        )

        with self.assertRaises(InvalidCredentialsError):
            AuthService.authenticate_user("test@test.com", "WrongPass1")

    def test_authenticate_user_not_found(self):
        with self.assertRaises(InvalidCredentialsError):
            AuthService.authenticate_user("missing@test.com", "Password1")

    def test_register_user_normalizes_email(self):
        user = AuthService.register_user(
            email="  TEST@Example.COM ",
            username="user1",
            password="StrongPass1",
        )

        self.assertEqual(user.email, "test@example.com")



    def test_authenticate_user_normalizes_email_before_lookup(self):
        user = AuthService.register_user(
            email="test@example.com",
            username="user1",
            password="StrongPass1",
        )

        result = AuthService.authenticate_user("  TEST@EXAMPLE.COM ", "StrongPass1")
        self.assertEqual(result.id, user.id)