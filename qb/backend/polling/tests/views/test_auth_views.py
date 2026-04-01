from django.test import TestCase
from rest_framework.test import APIClient
from polling.models import User


class AuthAPITest(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.signup_url = "/api/auth/signup/"
        self.login_url = "/api/auth/login/"
        self.me_url = "/api/auth/me/"

    def test_signup_success(self):
        response = self.client.post(self.signup_url, {
            "email": "test@test.com",
            "username": "user1",
            "password": "StrongPass1",
            "password2": "StrongPass1",
            "role": "STUDENT",
        }, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.filter(email="test@test.com").exists())

    def test_signup_password_mismatch(self):
        response = self.client.post(self.signup_url, {
            "email": "test@test.com",
            "username": "user1",
            "password": "StrongPass1",
            "password2": "DifferentPass1",
            "role": "STUDENT",
        }, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_login_success(self):
        User.objects.create_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1",
        )

        response = self.client.post(self.login_url, {
            "username": "user1",
            "password": "StrongPass1",
        }, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_invalid_credentials(self):
        User.objects.create_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1",
        )

        response = self.client.post(self.login_url, {
            "username": "user1",
            "password": "WrongPass1",
        }, format="json")

        self.assertEqual(response.status_code, 401)

    def test_me_requires_auth(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, 401)

    def test_me_returns_user(self):
        User.objects.create_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1",
            display_name="User One",
            role="STUDENT",
        )

        login = self.client.post(self.login_url, {
            "username": "user1",
            "password": "StrongPass1",
        }, format="json")

        self.assertEqual(login.status_code, 200)

        token = login.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        response = self.client.get(self.me_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "test@test.com")
        self.assertEqual(response.data["username"], "user1")

    def test_signup_duplicate_email_fails(self):
        User.objects.create_user(
            email="test@test.com",
            username="existinguser",
            password="StrongPass1",
        )

        response = self.client.post(self.signup_url, {
            "email": "test@test.com",
            "username": "newuser",
            "password": "StrongPass1",
            "password2": "StrongPass1",
            "role": "STUDENT",
        }, format="json")

        self.assertEqual(response.status_code, 400)

    def test_signup_weak_password_fails(self):
        response = self.client.post(self.signup_url, {
            "email": "test@test.com",
            "username": "user1",
            "password": "weak",
            "password2": "weak",
            "role": "STUDENT",
        }, format="json")

        self.assertEqual(response.status_code, 400)


    def test_login_missing_password_fails(self):
        User.objects.create_user(
            email="test@test.com",
            username="user1",
            password="StrongPass1",
        )

        response = self.client.post(self.login_url, {
            "username": "user1",
        }, format="json")

        self.assertEqual(response.status_code, 400)

    
    def test_login_missing_username_fails(self):
        response = self.client.post(self.login_url, {
            "password": "StrongPass1",
        }, format="json")
    
    def test_me_rejects_invalid_token(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer invalidtoken")
        response = self.client.get(self.me_url)

    

