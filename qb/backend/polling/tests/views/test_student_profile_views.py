from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from polling.models import User


class TestMyStudentProfileView(APITestCase):
    def setUp(self):
        """Replaces Pytest fixtures by setting up the database before each test."""
        self.student_user = User.objects.create_user(
            username="student1", 
            password="pwd", 
            role="STUDENT"
        )

    def test_get_own_profile_success(self):
        self.client.force_authenticate(user=self.student_user)
        url = reverse('auth_me')
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], "student1")

    def test_get_own_profile_unauthenticated(self):
        url = reverse('auth_me')
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class TestStudentProfileView(APITestCase):
    def setUp(self):
        """Set up the requesting user."""
        self.student_user = User.objects.create_user(
            username="student1", 
            password="pwd", 
            role="STUDENT"
        )

    def test_retrieve_specific_student_profile(self):
        target_user = User.objects.create_user(
            username="target", 
            email="unique_target_email@test.com",
            password="pwd", 
            role="STUDENT"
        )
        self.client.force_authenticate(user=self.student_user)
        
        url = f"/api/students/{target_user.id}/" 
        
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], "target")