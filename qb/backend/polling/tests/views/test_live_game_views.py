from django.test import TestCase
from rest_framework.test import APIClient
from unittest.mock import patch, AsyncMock
from polling.models import Quiz, Game, Participant, User


async def mock_init_game(*args, **kwargs):
    return {"status": "waiting", "current_question_index": 0}


class TestCreateLiveGameView(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="teacher1", email="teacher@test.com", password="pass123", role=User.Role.TEACHER
        )
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.user)
        self.client.force_authenticate(user=self.user)

    @patch("polling.services.redis_service.GameRedisService.initialize_game", side_effect=mock_init_game)
    def test_create_game_success(self, mock_redis):
        response = self.client.post("/api/games/create/", {"quiz_id": self.quiz.id})
        self.assertEqual(response.status_code, 201)
        self.assertIn("pin", response.data)
        self.assertIn("game", response.data)

    @patch("polling.services.redis_service.GameRedisService.initialize_game", side_effect=mock_init_game)
    def test_create_game_no_permission(self, mock_redis):
        other_user = User.objects.create_user(username="other", email="other@test.com", password="pass123")
        other_quiz = Quiz.objects.create(title="Other Quiz", creator=other_user, is_public=False)
        response = self.client.post("/api/games/create/", {"quiz_id": other_quiz.id})
        self.assertEqual(response.status_code, 403)

    def test_create_game_missing_quiz_id(self):
        response = self.client.post("/api/games/create/", {})
        self.assertEqual(response.status_code, 404)

    @patch("polling.services.redis_service.GameRedisService.initialize_game", side_effect=mock_init_game)
    def test_create_game_quiz_not_found(self, mock_redis):
        response = self.client.post("/api/games/create/", {"quiz_id": 99999})
        self.assertEqual(response.status_code, 404)

    @patch("polling.services.redis_service.GameRedisService.initialize_game", side_effect=mock_init_game)
    def test_create_game_duplicate_active_game(self, mock_redis):
        Game.objects.create(pin="111111", host=self.user, quiz=self.quiz, status="waiting")
        response = self.client.post("/api/games/create/", {"quiz_id": self.quiz.id})
        self.assertEqual(response.status_code, 400)
        self.assertIn("pin", response.data)


class TestJoinGameView(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.host = User.objects.create_user(username="host", email="host@test.com", password="pass123")
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.host)
        self.game = Game.objects.create(pin="123456", host=self.host, quiz=self.quiz, status="waiting")

    @patch("polling.services.redis_service.GameRedisService.add_participant", new_callable=AsyncMock)
    def test_join_as_guest(self, mock_redis):
        response = self.client.post("/api/games/join/", {"pin": "123456", "name": "GuestPlayer"})
        self.assertEqual(response.status_code, 201)
        self.assertIn("participant_id", response.data)
        self.assertIn("ws_url", response.data)

    @patch("polling.services.redis_service.GameRedisService.add_participant", new_callable=AsyncMock)
    def test_join_as_authenticated_user(self, mock_redis):
        player = User.objects.create_user(username="player1", password="pass123")
        self.client.force_authenticate(user=player)
        response = self.client.post("/api/games/join/", {"pin": "123456", "name": "Player One"})
        self.assertEqual(response.status_code, 201)

    def test_join_missing_pin(self):
        response = self.client.post("/api/games/join/", {"name": "Player"})
        self.assertEqual(response.status_code, 400)

    def test_join_missing_name(self):
        response = self.client.post("/api/games/join/", {"pin": "123456"})
        self.assertEqual(response.status_code, 400)

    def test_join_invalid_pin(self):
        response = self.client.post("/api/games/join/", {"pin": "999999", "name": "Player"})
        self.assertEqual(response.status_code, 404)

    @patch("polling.services.redis_service.GameRedisService.add_participant", new_callable=AsyncMock)
    def test_join_same_guest_token_updates_participant(self, mock_redis):
        self.client.post("/api/games/join/", {"pin": "123456", "name": "Guest", "guest_token": "abc123"})
        response = self.client.post("/api/games/join/", {"pin": "123456", "name": "Guest Updated", "guest_token": "abc123"})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Participant.objects.filter(guest_token="abc123").count(), 1)


class TestGameDetailView(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.host = User.objects.create_user(username="host", email="host@test.com", password="pass123")
        self.quiz = Quiz.objects.create(title="Test Quiz", creator=self.host)
        self.game = Game.objects.create(pin="123456", host=self.host, quiz=self.quiz, status="waiting")

    def test_get_game_success(self):
        response = self.client.get("/api/games/123456/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("game", response.data)
        self.assertIn("status", response.data)

    def test_get_game_not_found(self):
        response = self.client.get("/api/games/999999/")
        self.assertEqual(response.status_code, 404)