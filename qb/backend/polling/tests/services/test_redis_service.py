import json
from datetime import datetime
from unittest import IsolatedAsyncioTestCase
from unittest.mock import patch, AsyncMock, MagicMock

from polling.services import GameRedisService

class TestGame(IsolatedAsyncioTestCase):
    def setUp(self):
        self.pin = "123456"
        self.game = MagicMock()
        self.game.pin = self.pin
        self.game.quiz.id = 1
        self.game.host.id = 42
        self.game.quiz.time_limit_per_question = 30
        self.game.created_at = datetime.now()

    def _mock_empty_questions(self, mock_sync):
        async def empty(*args, **kwargs):
            return []
        mock_sync.return_value = empty

    @patch("polling.services.redis_service.CodeAnalysisQuestion")
    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    @patch("polling.services.redis_service.sync_to_async")
    async def test_game_lifecycle_flow(self, mock_sync, mock_redis, mock_caq):
        self._mock_empty_questions(mock_sync)
        mock_caq.objects.filter.return_value = []
        state_store = {}

        async def mock_setex(key, ttl, value):
            state_store[key] = value

        async def mock_get(key):
            return state_store.get(key)

        mock_redis.setex.side_effect = mock_setex
        mock_redis.get.side_effect = mock_get
        mock_redis.hgetall.return_value = {}

        state = await GameRedisService.initialize_game(self.game)
        self.assertEqual(state["status"], "waiting")

        state = await GameRedisService.start_game(self.pin)
        self.assertEqual(state["status"], "active")

        state = await GameRedisService.next_question(self.pin)
        self.assertEqual(state["current_question_index"], 0)

        with patch("polling.services.redis_service.GameRedisService.persist_scores", new_callable=AsyncMock) as mock_persist:
            state = await GameRedisService.end_game(self.pin)

        self.assertEqual(state["status"], "finished")
        mock_persist.assert_called_once()

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_update_game_state(self, mock_redis):
        mock_redis.get.return_value = json.dumps({"status": "waiting"})
        await GameRedisService.update_game_state(self.pin, {"status": "active"})
        mock_redis.setex.assert_called()

class TestParticipants(IsolatedAsyncioTestCase):
    def setUp(self):
        self.pin = "123456"
        self.participant = {"id": 99, "score": 100}

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_add_and_remove_participant(self, mock_redis):
        mock_redis.hget.return_value = None
        mock_redis.smembers.return_value = ["99"]
        mock_redis.scard.return_value = 1

        await GameRedisService.add_participant(self.pin, self.participant)
        players = await GameRedisService.get_players(self.pin)
        self.assertIn(99, players)

        await GameRedisService.remove_participant(self.pin, self.participant)
        mock_redis.srem.assert_called_with(f"game:{self.pin}:players", "99")

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_player_count_updates(self, mock_redis):
        mock_redis.scard.side_effect = [1, 2]
        await GameRedisService.add_participant(self.pin, self.participant)
        count = await GameRedisService.get_player_count(self.pin)
        self.assertEqual(count, 2)

class TestAnswersAndScores(IsolatedAsyncioTestCase):
    def setUp(self):
        self.pin = "123456"
        self.participant = {"id": 99, "score": 100}

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_submit_and_check_answer(self, mock_redis):
        mock_redis.hexists.return_value = True
        await GameRedisService.submit_answer(self.pin, 1, self.participant, {"choice": "A"})
        answered = await GameRedisService.has_answered(self.pin, 1, self.participant)
        self.assertTrue(answered)

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_score_updates_accumulate(self, mock_redis):
        await GameRedisService.update_score(self.pin, self.participant, 50)
        mock_redis.hincrby.assert_called_with(f"game:{self.pin}:scores", "99", 50)

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_get_all_answers_and_scores(self, mock_redis):
        mock_redis.hgetall.side_effect = [{"99": "A"}, {"99": "100"}]
        answers = await GameRedisService.get_all_answers(self.pin, 1)
        scores = await GameRedisService.get_scores(self.pin)
        self.assertEqual(answers, {"99": "A"})
        self.assertEqual(scores, {"99": "100"})

class TestEdgeCases(IsolatedAsyncioTestCase):
    def setUp(self):
        self.pin = "123456"

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_get_game_state_returns_none_when_missing(self, mock_redis):
        mock_redis.get.return_value = None
        state = await GameRedisService.get_game_state(self.pin)
        self.assertIsNone(state)

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_game_exists_false_when_missing(self, mock_redis):
        mock_redis.exists.return_value = 0
        exists = await GameRedisService.game_exists(self.pin)
        self.assertFalse(exists)

    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    @patch("polling.services.redis_service.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_clear_game_with_multiple_questions(self, mock_get_state, mock_redis):
        mock_get_state.return_value = {"total_questions": 3}
        await GameRedisService.clear_game(self.pin)
        
        mock_redis.delete.assert_any_call(f"game:{self.pin}:answers:0")
        mock_redis.delete.assert_any_call(f"game:{self.pin}:answers:1")
        mock_redis.delete.assert_any_call(f"game:{self.pin}:answers:2")
        mock_redis.delete.assert_any_call(f"game:{self.pin}:state")

    @patch("polling.services.redis_service.GameRedisService.get_scores", new_callable=AsyncMock)
    async def test_persist_scores_participant_not_found(self, mock_get_scores):
        mock_get_scores.return_value = {"999": "500"}
        await GameRedisService.persist_scores(self.pin)