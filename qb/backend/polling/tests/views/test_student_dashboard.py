from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from polling.models import (
    Answer,
    Game,
    MultipleChoiceQuestion,
    Participant,
    Quiz,
    QuizAttempt,
)

User = get_user_model()


class DashboardTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            username="student_user",
            email="student@example.com",
            password="password123",
            role="STUDENT",
        )
        self.teacher = User.objects.create_user(
            username="teacher_user",
            email="teacher@example.com",
            password="password123",
            role="TEACHER",
        )

        self.quiz_played = Quiz.objects.create(
            title="Played Quiz",
            is_public=True,
            creator=self.teacher,
        )
        self.quiz_unplayed = Quiz.objects.create(
            title="Fresh Quiz",
            is_public=True,
            creator=self.teacher,
        )

        played_q = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz_played,
            question_text="2 + 2?",
            points=100,
            min_answers=2,
            max_answers=4,
        )
        Answer.objects.create(question=played_q, answer_text="4", is_correct=True, order=1)
        Answer.objects.create(question=played_q, answer_text="5", is_correct=False, order=2)

        unplayed_q = MultipleChoiceQuestion.objects.create(
            quiz=self.quiz_unplayed,
            question_text="3 + 3?",
            points=100,
            min_answers=2,
            max_answers=4,
        )
        Answer.objects.create(question=unplayed_q, answer_text="6", is_correct=True, order=1)
        Answer.objects.create(question=unplayed_q, answer_text="7", is_correct=False, order=2)

        finished_game = Game.objects.create(
            pin="111111",
            quiz=self.quiz_played,
            host=self.teacher,
            status="finished",
        )
        Participant.objects.create(
            game=finished_game,
            user=self.student,
            display_name="student_user",
            score=50,  # 50/100 => 50%
            is_active=True,
        )
        QuizAttempt.objects.create(
            user=self.student,
            quiz=self.quiz_played,
            score=80.0,
            earned_points=80,
            max_points=100,
        )

        self.url = reverse("dashboard")

    def test_student_can_access_own_dashboard(self):
        self.client.login(username="student_user", password="password123")
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["stats"]["total_attempts"], 1)
        self.assertEqual(float(response.data["stats"]["average_score"]), 65.0) # average of 50 and 80

    def test_total_attempts_counts_unique_quizzes(self):
        QuizAttempt.objects.create(
            user=self.student,
            quiz=self.quiz_played,
            score=60.0,
            earned_points=60,
            max_points=100,
        )

        self.client.login(username="student_user", password="password123")
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["stats"]["total_attempts"], 1)

    def test_recommendation_filtering(self):
        self.client.login(username="student_user", password="password123")
        response = self.client.get(self.url)

        recommended_titles = [q["title"] for q in response.data["recommended"]["rec_quizzes"]]

        self.assertNotIn("Played Quiz", recommended_titles)
        self.assertIn("Fresh Quiz", recommended_titles)

    def test_teacher_access_denied(self):
        self.client.login(username="teacher_user", password="password123")
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["detail"], "Students only")

    def test_unauthenticated_access_denied(self):
        self.client.logout()
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_new_student_zero_state(self):
        new_student = User.objects.create_user(
            username="new_student",
            email="new_student@example.com",
            password="password123",
            role="STUDENT",
        )
        self.client.login(username="new_student", password="password123")

        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["stats"]["total_attempts"], 0)
        self.assertEqual(response.data["stats"]["average_score"], 0)

    def test_private_hosted_quiz_attempt_still_shows_in_dashboard(self):
        private_quiz = Quiz.objects.create(
            title="Private Hosted Quiz",
            is_public=False,
            creator=self.teacher,
        )
        private_q = MultipleChoiceQuestion.objects.create(
            quiz=private_quiz,
            question_text="1 + 1?",
            points=100,
            min_answers=2,
            max_answers=4,
        )
        Answer.objects.create(question=private_q, answer_text="2", is_correct=True, order=1)
        Answer.objects.create(question=private_q, answer_text="3", is_correct=False, order=2)
        private_game = Game.objects.create(
            pin="333333",
            quiz=private_quiz,
            host=self.teacher,
            status="finished",
        )
        Participant.objects.create(
            game=private_game,
            user=self.student,
            display_name="student_user",
            score=70,
            is_active=True,
        )

        self.client.login(username="student_user", password="password123")
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        attempted_titles = [row["quiz_title"] for row in response.data["attempted_quizzes"]]
        self.assertIn("Private Hosted Quiz", attempted_titles)
