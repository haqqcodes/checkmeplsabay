from datetime import timedelta
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from polling.models import FriendRequest, Game, Quiz

class TeacherDashboardViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("teacher_dashboard")
        self.User = get_user_model()

    def create_user(self, username, email, role=None, display_name=""):
        role = role or "TEACHER"
        return self.User.objects.create_user(
            username=username,
            email=email,
            password="testpass123",
            role=role,
            display_name=display_name,
        )

    def create_quiz(self, creator, title, is_public=True, description=""):
        return Quiz.objects.create(
            title=title,
            description=description,
            creator=creator,
            is_public=is_public,
        )

    def create_game(self, quiz, host, pin, status="waiting", created_at=None):
        game = Game.objects.create(
            quiz=quiz,
            host=host,
            pin=pin,
            status=status,
        )
        if created_at is not None:
            Game.objects.filter(pk=game.pk).update(created_at=created_at)
            game.refresh_from_db()
        return game

    def befriend(self, sender, recipient):
        return FriendRequest.objects.create(
            sender=sender,
            recipient=recipient,
            status=FriendRequest.Status.ACCEPTED,
        )

    def test_requires_authentication(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 401)

    def test_returns_empty_dashboard_for_authenticated_user_with_no_data(self):
        user = self.create_user(
            username="teacher1",
            email="teacher1@example.com",
            display_name="Teacher One",
        )
        self.client.force_authenticate(user=user)

        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)

        data = response.json()
        self.assertIn("teacher", data)
        self.assertIn("quizzes", data)
        self.assertIn("stats", data)
        self.assertIn("recent_activity", data)

        self.assertEqual(data["teacher"]["username"], "teacher1")
        self.assertEqual(data["quizzes"], [])
        self.assertEqual(data["stats"]["total_quizzes"], 0)

    def test_returns_quizzes_stats_and_recent_activity_for_user_and_friends_only(self):
        user = self.create_user(
            username="teacher_main",
            email="main@example.com",
            display_name="Main Teacher",
        )
        friend = self.create_user(
            username="friend_user",
            email="friend@example.com",
            display_name="Friendly Teacher",
        )
        friend_no_display_name = self.create_user(
            username="fallback_friend",
            email="fallback@example.com",
            display_name="",
        )
        stranger = self.create_user(
            username="stranger_user",
            email="stranger@example.com",
            display_name="Stranger Teacher",
        )

        self.befriend(user, friend)
        self.befriend(friend_no_display_name, user)

        quiz_public_1 = self.create_quiz(creator=user, title="Public Quiz 1")
        quiz_private = self.create_quiz(creator=user, title="Private Quiz", is_public=False)
        quiz_public_2 = self.create_quiz(creator=user, title="Public Quiz 2")
        stranger_quiz = self.create_quiz(creator=stranger, title="Stranger Quiz")

        now = timezone.now()

        relevant_games = []
        for i in range(11):
            relevant_games.append(
                self.create_game(
                    quiz=quiz_public_1,
                    host=user if i % 2 == 0 else friend,
                    pin=f"1000{i:02d}",
                    created_at=now - timedelta(minutes=20 - i),
                )
            )

        self.create_game(quiz=stranger_quiz, host=stranger, pin="999999")

        self.client.force_authenticate(user=user)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        data = response.json()

        self.assertEqual(len(data["quizzes"]), 3)
        self.assertEqual(data["stats"]["total_quizzes"], 3)
        self.assertEqual(data["stats"]["public_quizzes"], 2)
        self.assertEqual(data["stats"]["private_quizzes"], 1)

        recent_activity = data["recent_activity"]
        self.assertEqual(len(recent_activity), 10)
        
        pins = [item["pin"] for item in recent_activity]
        self.assertNotIn("999999", pins)

        self_entry = next(item for item in recent_activity if item["host_id"] == user.id)
        self.assertTrue(self_entry["is_me"])
        self.assertEqual(self_entry["host_name"], "Main Teacher")