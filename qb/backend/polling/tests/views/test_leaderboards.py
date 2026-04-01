from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from polling.models.game import Game
from polling.models.participant import Participant
from polling.models.quiz import Quiz
from polling.models.user import User
from polling.services.leaderboard_service import (
    DEFAULT_PAGE,
    DEFAULT_PAGE_SIZE,
    add_rank_field,
    build_paginated_response,
)


class LeaderboardServiceTests(TestCase):
    def test_add_rank_field_adds_rank_from_start_index(self):
        rows = [
            {"display_name": "Alice", "score": 50},
            {"display_name": "Bob", "score": 40},
        ]

        ranked_rows = add_rank_field(rows, start_index=2)

        self.assertEqual(ranked_rows[0]["rank"], 3)
        self.assertEqual(ranked_rows[1]["rank"], 4)
        self.assertEqual(ranked_rows[0]["display_name"], "Alice")
        self.assertEqual(ranked_rows[1]["display_name"], "Bob")

    def test_build_paginated_response_returns_expected_shape(self):
        results = [{"rank": 1, "display_name": "Alice", "score": 100}]

        response_data = build_paginated_response(
            results=results,
            total_count=1,
            page=1,
            page_size=10,
        )

        self.assertEqual(response_data["count"], 1)
        self.assertEqual(response_data["page"], 1)
        self.assertEqual(response_data["page_size"], 10)
        self.assertEqual(response_data["results"], results)


class LeaderboardAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.teacher = User.objects.create_user(
            username="teacher1",
            email="teacher1@example.com",
            password="Password123!",
            role=User.Role.TEACHER,
            display_name="Teacher One",
        )

        self.student_1 = User.objects.create_user(
            username="student1",
            email="student1@example.com",
            password="Password123!",
            role=User.Role.STUDENT,
            display_name="Student One",
        )

        self.student_2 = User.objects.create_user(
            username="student2",
            email="student2@example.com",
            password="Password123!",
            role=User.Role.STUDENT,
            display_name="Student Two",
        )

        self.student_3 = User.objects.create_user(
            username="student3",
            email="student3@example.com",
            password="Password123!",
            role=User.Role.STUDENT,
            display_name="Student Three",
        )

        self.quiz_1 = Quiz.objects.create(
            title="Quiz One",
            description="First quiz",
            creator=self.teacher,
            is_public=True,
            time_limit_per_question=20,
        )

        self.quiz_2 = Quiz.objects.create(
            title="Quiz Two",
            description="Second quiz",
            creator=self.teacher,
            is_public=True,
            time_limit_per_question=20,
        )

        self.game_1 = Game.objects.create(
            pin="111111",
            quiz=self.quiz_1,
            host=self.teacher,
            status="finished",
        )

        self.game_2 = Game.objects.create(
            pin="222222",
            quiz=self.quiz_1,
            host=self.teacher,
            status="finished",
        )

        self.game_3 = Game.objects.create(
            pin="333333",
            quiz=self.quiz_2,
            host=self.teacher,
            status="finished",
        )

    def authenticate_teacher(self):
        self.client.force_authenticate(user=self.teacher)

    def create_participant(self, game, user=None, display_name="", score=0, joined_at=None):
        participant = Participant.objects.create(
            game=game,
            user=user,
            display_name=display_name or (user.display_name if user else "Guest Player"),
            score=score,
        )

        if joined_at is not None:
            Participant.objects.filter(pk=participant.pk).update(joined_at=joined_at)
            participant.refresh_from_db()

        return participant

    def test_global_leaderboard_requires_authentication(self):
        url = reverse("global_leaderboard")

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_quiz_leaderboard_requires_authentication(self):
        url = reverse("quiz_leaderboard", kwargs={"quiz_id": self.quiz_1.id})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_game_leaderboard_allows_unauthenticated_access(self):
        self.create_participant(
            game=self.game_1,
            user=self.student_1,
            display_name="Student One",
            score=80,
        )

        url = reverse("game_leaderboard", kwargs={"pin": self.game_1.pin})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["display_name"], "Student One")

    def test_game_leaderboard_returns_only_participants_for_that_game(self):
        self.create_participant(self.game_1, self.student_1, "Student One", 90)
        self.create_participant(self.game_1, self.student_2, "Student Two", 75)
        self.create_participant(self.game_2, self.student_3, "Student Three", 100)

        url = reverse("game_leaderboard", kwargs={"pin": self.game_1.pin})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)
        returned_names = [row["display_name"] for row in response.data["results"]]

        self.assertEqual(returned_names, ["Student One", "Student Two"])

    def test_game_leaderboard_orders_by_score_desc_then_joined_at(self):
        now = timezone.now()

        self.create_participant(
            game=self.game_1,
            user=self.student_1,
            display_name="Student One",
            score=80,
            joined_at=now - timedelta(minutes=5),
        )
        self.create_participant(
            game=self.game_1,
            user=self.student_2,
            display_name="Student Two",
            score=80,
            joined_at=now - timedelta(minutes=1),
        )
        self.create_participant(
            game=self.game_1,
            user=self.student_3,
            display_name="Student Three",
            score=70,
            joined_at=now - timedelta(minutes=2),
        )

        url = reverse("game_leaderboard", kwargs={"pin": self.game_1.pin})

        response = self.client.get(url)

        result_names = [row["display_name"] for row in response.data["results"]]
        result_ranks = [row["rank"] for row in response.data["results"]]

        self.assertEqual(result_names, ["Student One", "Student Two", "Student Three"])
        self.assertEqual(result_ranks, [1, 2, 3])

    def test_game_leaderboard_includes_guest_player(self):
        self.create_participant(
            game=self.game_1,
            user=None,
            display_name="Guest Player",
            score=55,
        )

        url = reverse("game_leaderboard", kwargs={"pin": self.game_1.pin})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["display_name"], "Guest Player")
        self.assertTrue(response.data["results"][0]["is_guest"])
        self.assertIsNone(response.data["results"][0]["username"])

    def test_game_leaderboard_pagination_works(self):
        self.create_participant(self.game_1, self.student_1, "Student One", 90)
        self.create_participant(self.game_1, self.student_2, "Student Two", 80)
        self.create_participant(self.game_1, self.student_3, "Student Three", 70)

        guest_user = self.create_participant(self.game_1, None, "Guest Player", 60)

        url = reverse("game_leaderboard", kwargs={"pin": self.game_1.pin})

        response = self.client.get(url, {"page": 2, "page_size": 2})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 4)
        self.assertEqual(response.data["page"], 2)
        self.assertEqual(response.data["page_size"], 2)
        self.assertEqual(len(response.data["results"]), 2)
        self.assertEqual(response.data["results"][0]["rank"], 3)
        self.assertEqual(response.data["results"][1]["rank"], 4)

    def test_game_leaderboard_invalid_pagination_falls_back_to_defaults(self):
        self.create_participant(self.game_1, self.student_1, "Student One", 90)

        url = reverse("game_leaderboard", kwargs={"pin": self.game_1.pin})

        response = self.client.get(url, {"page": "abc", "page_size": "-5"})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["page"], DEFAULT_PAGE)
        self.assertEqual(response.data["page_size"], DEFAULT_PAGE_SIZE)

    def test_game_leaderboard_invalid_pin_returns_empty_results(self):
        url = reverse("game_leaderboard", kwargs={"pin": "999999"})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_quiz_leaderboard_returns_only_participants_for_that_quiz(self):
        self.authenticate_teacher()

        self.create_participant(self.game_1, self.student_1, "Student One", 95)
        self.create_participant(self.game_2, self.student_2, "Student Two", 85)
        self.create_participant(self.game_3, self.student_3, "Student Three", 100)

        url = reverse("quiz_leaderboard", kwargs={"quiz_id": self.quiz_1.id})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)

        returned_names = [row["display_name"] for row in response.data["results"]]
        self.assertEqual(returned_names, ["Student One", "Student Two"])

    def test_quiz_leaderboard_orders_by_score_desc_then_joined_at(self):
        self.authenticate_teacher()
        now = timezone.now()

        self.create_participant(
            game=self.game_1,
            user=self.student_1,
            display_name="Student One",
            score=80,
            joined_at=now - timedelta(minutes=6),
        )
        self.create_participant(
            game=self.game_2,
            user=self.student_2,
            display_name="Student Two",
            score=80,
            joined_at=now - timedelta(minutes=2),
        )
        self.create_participant(
            game=self.game_1,
            user=self.student_3,
            display_name="Student Three",
            score=70,
            joined_at=now - timedelta(minutes=1),
        )

        url = reverse("quiz_leaderboard", kwargs={"quiz_id": self.quiz_1.id})

        response = self.client.get(url)

        result_names = [row["display_name"] for row in response.data["results"]]
        result_ranks = [row["rank"] for row in response.data["results"]]

        self.assertEqual(result_names, ["Student One", "Student Two", "Student Three"])
        self.assertEqual(result_ranks, [1, 2, 3])

    def test_quiz_leaderboard_pagination_works(self):
        self.authenticate_teacher()

        self.create_participant(self.game_1, self.student_1, "Student One", 90)
        self.create_participant(self.game_1, self.student_2, "Student Two", 80)
        self.create_participant(self.game_2, self.student_3, "Student Three", 70)

        url = reverse("quiz_leaderboard", kwargs={"quiz_id": self.quiz_1.id})

        response = self.client.get(url, {"page": 2, "page_size": 2})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 3)
        self.assertEqual(response.data["page"], 2)
        self.assertEqual(response.data["page_size"], 2)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["rank"], 3)

    def test_quiz_leaderboard_invalid_pagination_falls_back_to_defaults(self):
        self.authenticate_teacher()

        self.create_participant(self.game_1, self.student_1, "Student One", 90)

        url = reverse("quiz_leaderboard", kwargs={"quiz_id": self.quiz_1.id})

        response = self.client.get(url, {"page": "abc", "page_size": "bad"})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["page"], DEFAULT_PAGE)
        self.assertEqual(response.data["page_size"], DEFAULT_PAGE_SIZE)

    def test_quiz_leaderboard_empty_state(self):
        self.authenticate_teacher()

        url = reverse("quiz_leaderboard", kwargs={"quiz_id": self.quiz_1.id})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

    def test_global_leaderboard_aggregates_scores_by_display_name(self):
        self.authenticate_teacher()

        self.create_participant(self.game_1, self.student_1, "Merged Name", 60)
        self.create_participant(self.game_2, self.student_2, "Merged Name", 40)
        self.create_participant(self.game_3, self.student_3, "Other Name", 70)

        url = reverse("global_leaderboard")

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)

        self.assertEqual(response.data["results"][0]["display_name"], "Merged Name")
        self.assertEqual(response.data["results"][0]["score"], 100)
        self.assertEqual(response.data["results"][0]["rank"], 1)

        self.assertEqual(response.data["results"][1]["display_name"], "Other Name")
        self.assertEqual(response.data["results"][1]["score"], 70)
        self.assertEqual(response.data["results"][1]["rank"], 2)

    def test_global_leaderboard_orders_by_score_desc_then_display_name(self):
        self.authenticate_teacher()

        self.create_participant(self.game_1, self.student_1, "Bravo", 80)
        self.create_participant(self.game_2, self.student_2, "Alpha", 80)
        self.create_participant(self.game_3, self.student_3, "Charlie", 70)

        url = reverse("global_leaderboard")

        response = self.client.get(url)

        result_names = [row["display_name"] for row in response.data["results"]]

        self.assertEqual(result_names, ["Alpha", "Bravo", "Charlie"])

    def test_global_leaderboard_pagination_works(self):
        self.authenticate_teacher()

        self.create_participant(self.game_1, self.student_1, "Player A", 100)
        self.create_participant(self.game_2, self.student_2, "Player B", 90)
        self.create_participant(self.game_3, self.student_3, "Player C", 80)

        url = reverse("global_leaderboard")

        response = self.client.get(url, {"page": 2, "page_size": 2})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 3)
        self.assertEqual(response.data["page"], 2)
        self.assertEqual(response.data["page_size"], 2)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["rank"], 3)

    def test_global_leaderboard_invalid_pagination_falls_back_to_defaults(self):
        self.authenticate_teacher()

        self.create_participant(self.game_1, self.student_1, "Player A", 100)

        url = reverse("global_leaderboard")

        response = self.client.get(url, {"page": "abc", "page_size": "bad"})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["page"], DEFAULT_PAGE)
        self.assertEqual(response.data["page_size"], DEFAULT_PAGE_SIZE)

    def test_global_leaderboard_empty_state(self):
        self.authenticate_teacher()

        url = reverse("global_leaderboard")

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])
        
    def test_friends_leaderboard_only_shows_friends(self):
        from polling.models import FriendRequest

        self.client.force_authenticate(user=self.student_1)

        FriendRequest.objects.create(
            sender=self.student_1,
            recipient=self.student_2,
            status=FriendRequest.Status.ACCEPTED,
        )

        self.create_participant(self.game_1, self.student_1, "Student One", 90)
        self.create_participant(self.game_2, self.student_2, "Student Two", 80)
        self.create_participant(self.game_3, self.student_3, "Student Three", 100)

        url = reverse("friends_leaderboard")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        returned_names = [row["display_name"] for row in response.data["results"]]

        self.assertIn("Student One", returned_names)
        self.assertIn("Student Two", returned_names)
        self.assertNotIn("Student Three", returned_names)
    def test_friends_leaderboard_requires_student_role(self):
        self.client.force_authenticate(user=self.teacher)

        url = reverse("friends_leaderboard")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
    
    def test_friends_leaderboard_marks_current_user(self):
        from polling.models import FriendRequest

        self.client.force_authenticate(user=self.student_1)

        FriendRequest.objects.create(
            sender=self.student_1,
            recipient=self.student_2,
            status=FriendRequest.Status.ACCEPTED,
        )

        self.create_participant(self.game_1, self.student_1, "Student One", 90)
        self.create_participant(self.game_2, self.student_2, "Student Two", 80)

        url = reverse("friends_leaderboard")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        rows_by_name = {row["display_name"]: row for row in response.data["results"]}

        self.assertTrue(rows_by_name["Student One"]["is_me"])
        self.assertFalse(rows_by_name["Student Two"]["is_me"])
    
    def test_game_leaderboard_invalid_pin_returns_empty_results(self):
        url = reverse("game_leaderboard", kwargs={"pin": "999999"})
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])
    
    def test_quiz_leaderboard_invalid_pagination_falls_back_to_defaults(self):
        self.authenticate_teacher()
        self.create_participant(self.game_1, self.student_1, score=80)

        url = reverse("quiz_leaderboard", kwargs={"quiz_id": self.quiz_1.id})
        response = self.client.get(url, {"page": "bad", "page_size": "bad"})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["page"], DEFAULT_PAGE)
        self.assertEqual(response.data["page_size"], DEFAULT_PAGE_SIZE)


    def test_global_leaderboard_tied_scores_sorted_by_display_name(self):
        self.authenticate_teacher()
        self.create_participant(self.game_1, None, display_name="Zed", score=100)
        self.create_participant(self.game_2, None, display_name="Amy", score=100)

        url = reverse("global_leaderboard")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["results"][0]["display_name"], "Amy")
        self.assertEqual(response.data["results"][1]["display_name"], "Zed")


    def test_game_leaderboard_negative_pagination_clamps_to_minimum_values(self):
        self.create_participant(self.game_1, self.student_1, score=60)

        url = reverse("game_leaderboard", kwargs={"pin": self.game_1.pin})
        response = self.client.get(url, {"page": -5, "page_size": -10})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["page"], 1)
        self.assertEqual(response.data["page_size"], 1)


    def test_friends_leaderboard_includes_current_user(self):
        self.client.force_authenticate(user=self.student_1)
        self.create_participant(self.game_1, self.student_1, score=70)

        url = reverse("friends_leaderboard")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        names = [entry["display_name"] for entry in response.data["results"]]
        self.assertIn(self.student_1.display_name or self.student_1.username, names)