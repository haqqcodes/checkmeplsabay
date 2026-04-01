from unittest.mock import patch, AsyncMock
from django.utils import timezone
from unittest import IsolatedAsyncioTestCase
from polling.consumers import GameConsumer
from polling.models import Game, Participant


class TestGameConsumerSimple(IsolatedAsyncioTestCase):

    def setUp(self):
        self.consumer = GameConsumer()
        self.consumer.scope = {
            "url_route": {"kwargs": {"pin": "123456"}},
            "query_string": b"uid=99"
        }
        self.consumer.pin = "123456"
        self.consumer.group_name = "game_123456"
        self.consumer.channel_name = "test_channel"
        self.consumer.participant = {"id": 99, "display_name": "TestPlayer", "score": 0}

        self.consumer.send_json = AsyncMock()
        self.consumer.channel_layer = AsyncMock()
        self.consumer.accept = AsyncMock()
        self.consumer.close = AsyncMock()

    @patch("polling.consumers.game_consumer.get_query_param")
    @patch("polling.consumers.game_consumer.GameConsumer.get_participant", new_callable=AsyncMock)
    @patch("polling.consumers.game_consumer.GameConsumer._broadcast_player_count", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.add_participant", new_callable=AsyncMock)
    async def test_connect_success(self, mock_add, mock_bcast, mock_get_participant, mock_query):
        mock_query.return_value = "99"
        mock_get_participant.return_value = self.consumer.participant
        await self.consumer.connect()
        self.consumer.accept.assert_called()

    async def test_connect_fail_no_uid(self):
        with patch("polling.consumers.game_consumer.get_query_param", return_value=None):
            await self.consumer.connect()
            self.consumer.close.assert_called_with(code=4001)

    @patch("polling.consumers.game_consumer.get_query_param", return_value="99")
    @patch("polling.consumers.game_consumer.GameConsumer.get_participant", new_callable=AsyncMock)
    async def test_connect_fail_invalid_participant(self, mock_get_participant, mock_query):
        mock_get_participant.return_value = None

        await self.consumer.connect()

        self.consumer.close.assert_called_once_with(code=4003)

    @patch("polling.consumers.game_consumer.get_query_param", return_value="99")
    @patch("polling.consumers.game_consumer.GameConsumer.get_participant", new_callable=AsyncMock)
    @patch("polling.consumers.game_consumer.GameConsumer._broadcast_player_count", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.add_participant", new_callable=AsyncMock)
    async def test_connect_broadcasts_join(self, mock_add, mock_broadcast, mock_get_participant, mock_query):
        mock_get_participant.return_value = self.consumer.participant

        await self.consumer.connect()

        self.assertEqual(self.consumer.channel_layer.group_send.call_count, 2)

    @patch("polling.services.GameRedisService.remove_participant", new_callable=AsyncMock)
    @patch("polling.consumers.game_consumer.GameConsumer._broadcast_player_count", new_callable=AsyncMock)
    async def test_disconnect(self, mock_bcast, mock_remove):
        await self.consumer.disconnect(1000)
        self.consumer.channel_layer.group_discard.assert_called()

    @patch("polling.consumers.game_consumer.GameConsumer.set_active", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.remove_participant", new_callable=AsyncMock)
    @patch("polling.consumers.game_consumer.GameConsumer._broadcast_player_count", new_callable=AsyncMock)
    async def test_disconnect_removes_and_broadcasts(self, mock_broadcast, mock_remove, mock_set_active):
        await self.consumer.disconnect(1000)

        mock_set_active.assert_called_once_with(99, False)
        mock_remove.assert_called_once()
        self.assertEqual(self.consumer.channel_layer.group_send.call_count, 2)
        mock_broadcast.assert_called_once()

    async def test_receive_json_routing(self):
        with patch.object(self.consumer, "handle_get_state", new_callable=AsyncMock) as mock_get:
            await self.consumer.receive_json({"type": "get_state"})
            mock_get.assert_called_once()

        with patch.object(self.consumer, "handle_answer", new_callable=AsyncMock) as mock_ans:
            await self.consumer.receive_json({"type": "answer", "answer": ["1"]})
            mock_ans.assert_called_once()

        await self.consumer.receive_json({"type": "unknown_type"})
        self.consumer.send_json.assert_called_with({"type": "error", "message": "unknown message type"})

    @patch("polling.consumers.game_consumer.GameConsumer.get_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.consumers.GameConsumer.get_participants_from_redis", new_callable=AsyncMock)
    async def test_handle_get_state_directly(self, mock_get_parts, mock_state, mock_get_q):
        mock_state.return_value = {"status": "active", "current_question_index": -1}
        mock_get_parts.return_value = [self.consumer.participant]
        mock_get_q.return_value = ({"question_type": "multiple_choice", "answers": []}, ["1"])

        await self.consumer.handle_get_state()
        self.consumer.send_json.assert_called_once()
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["type"], "state_sync")

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.consumers.GameConsumer.get_participants_from_redis", new_callable=AsyncMock)
    @patch("polling.consumers.game_consumer.GameConsumer.get_question", new_callable=AsyncMock)
    async def test_handle_get_state_question_lookup_failure(self, mock_get_q, mock_parts, mock_state):
        mock_state.return_value = {"status": "active", "current_question_index": 0}
        mock_parts.return_value = [self.consumer.participant]
        mock_get_q.side_effect = IndexError

        await self.consumer.handle_get_state()

        payload = self.consumer.send_json.call_args[0][0]
        self.assertEqual(payload["question"], None)
        self.assertEqual(payload["question_type"], None)
        self.assertEqual(payload["answers"], [])

    @patch("polling.consumers.GameConsumer.get_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.has_answered", new_callable=AsyncMock)
    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_handle_correct_answer_directly(self, mock_redis, mock_has_ans, mock_state, mock_q):
        mock_has_ans.return_value = False
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": timezone.now().isoformat()
        }
        mock_q.return_value = ({"question_type": "multiple_choice", "points": 1000}, ["1"])

        await self.consumer.handle_answer({"answer": ["1"]})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["type"], "answer_received")
        self.assertTrue(sent_data["is_correct"])

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_answer_no_game_state(self, mock_state):
        mock_state.return_value = None

        await self.consumer.handle_answer({"answer": ["1"]})

        self.consumer.send_json.assert_called_with({
            "type": "error",
            "message": "game state not found",
        })

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_answer_not_active(self, mock_state):
        mock_state.return_value = {"status": "waiting"}

        await self.consumer.handle_answer({"answer": ["1"]})

        self.consumer.send_json.assert_called_with({
            "type": "error",
            "message": "question is not active",
        })

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_answer_invalid_question_index_none(self, mock_state):
        mock_state.return_value = {
            "status": "active",
            "current_question_index": None,
        }

        await self.consumer.handle_answer({"answer": ["1"]})

        self.consumer.send_json.assert_called_with({
            "type": "error",
            "message": "invalid question state",
        })

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_answer_invalid_question_index_negative(self, mock_state):
        mock_state.return_value = {
            "status": "active",
            "current_question_index": -1,
        }

        await self.consumer.handle_answer({"answer": ["1"]})

        self.consumer.send_json.assert_called_with({
            "type": "error",
            "message": "invalid question state",
        })

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.has_answered", new_callable=AsyncMock)
    async def test_handle_answer_already_submitted(self, mock_has_ans, mock_state):
        mock_has_ans.return_value = True
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": timezone.now().isoformat()
        }

        await self.consumer.handle_answer({"answer": ["1"]})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["type"], "error")
        self.assertEqual(sent_data["message"], "already answered")

    @patch("polling.consumers.GameConsumer.get_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.has_answered", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.update_score", new_callable=AsyncMock)
    @patch("polling.services.redis_service.redis_client", new_callable=AsyncMock)
    async def test_handle_wrong_answer(self, mock_redis, mock_score, mock_has_ans, mock_state, mock_q):
        mock_has_ans.return_value = False
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": timezone.now().isoformat()
        }
        mock_q.return_value = ({"question_type": "multiple_choice", "points": 1000}, ["1"])

        await self.consumer.handle_answer({"answer": ["2"]})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertFalse(sent_data["is_correct"])

    @patch("polling.consumers.GameConsumer.get_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.has_answered", new_callable=AsyncMock)
    async def test_handle_answer_invalid_format(self, mock_has_ans, mock_state, mock_q):
        mock_has_ans.return_value = False
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": timezone.now().isoformat()
        }
        mock_q.return_value = ({"question_type": "multiple_choice"}, ["1"])

        await self.consumer.handle_answer({"answer": "not-a-list"})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["type"], "error")

    def test_check_answer_types(self):
        val, is_correct = self.consumer._check_answer(["1"], {"question_type": "multiple_choice"}, ["1", "2"])
        self.assertFalse(is_correct)

        val, is_correct = self.consumer._check_answer("PYTHON", {"question_type": "type_answer", "case_sensitive": False, "allow_partial_match": True}, ["python"])
        self.assertTrue(is_correct)

        val, is_correct = self.consumer._check_answer(["line1", "line2"], {"question_type": "code_drag_drop"}, ["line1", "line2"])
        self.assertTrue(is_correct)

        val, is_correct = self.consumer._check_answer(["1"], {"question_type": "poll"}, None)
        self.assertFalse(is_correct)

        val, is_correct = self.consumer._check_answer(["1"], {"question_type": "code_analysis"}, ["1"])
        self.assertTrue(is_correct)

    def test_check_answer_invalid_multiple_choice_format(self):
        val, is_correct = self.consumer._check_answer("not-list", {"question_type": "multiple_choice"}, ["1"])
        self.assertIsNone(val)
        self.assertFalse(is_correct)

    def test_check_answer_invalid_cast(self):
        val, is_correct = self.consumer._check_answer(["bad"], {"question_type": "multiple_choice"}, ["1"])
        self.assertIsNone(val)
        self.assertFalse(is_correct)

    def test_check_answer_type_answer_empty(self):
        val, is_correct = self.consumer._check_answer([], {"question_type": "type_answer"}, ["test"])
        self.assertEqual(val, "[]")
        self.assertFalse(is_correct)

    def test_check_answer_code_drag_drop_invalid_format(self):
        val, is_correct = self.consumer._check_answer("not-list", {"question_type": "code_drag_drop"}, ["line1"])
        self.assertIsNone(val)
        self.assertFalse(is_correct)

    def test_check_answer_unknown_type(self):
        val, is_correct = self.consumer._check_answer(["1"], {"question_type": "unknown"}, ["1"])
        self.assertIsNone(val)
        self.assertFalse(is_correct)

    async def test_broadcast_events(self):
        await self.consumer.player_count_update({"count": 5})
        await self.consumer.game_started({"message": "Go!", "player_count": 5})
        await self.consumer.question_ended({
            "correct_answer": "A", "result_breakdown": {}, "question_index": 0,
            "leaderboard": [], "question_type": "mcq", "answers": []
        })
        await self.consumer.game_ended({"final_leaderboard": [], "message": "Game Over"})
        await self.consumer.game_closed({"message": "closed"})
        self.assertEqual(self.consumer.send_json.call_count, 5)

    async def test_host_joined_payload(self):
        await self.consumer.host_joined({"host": {"id": 1}})
        self.consumer.send_json.assert_called_with({"type": "host_joined"})

    async def test_host_left_payload(self):
        await self.consumer.host_left({"host_id": 42})
        self.consumer.send_json.assert_called_with({
            "type": "host_left",
            "message": "The host has left the game."
        })

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_answer_time_is_up(self, mock_state):
        old_time = (timezone.now() - timezone.timedelta(hours=1)).isoformat()
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": old_time
        }
        await self.consumer.handle_answer({"answer": ["1"]})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["type"], "error")
        self.assertEqual(sent_data["message"], "time is up")

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_answer_timer_not_started(self, mock_state):
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": None
        }
        await self.consumer.handle_answer({"answer": ["1"]})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["message"], "question timer not started")

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_answer_invalid_start_time(self, mock_state):
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": "not-an-iso-format-date"
        }
        await self.consumer.handle_answer({"answer": ["1"]})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["message"], "invalid start time")

    async def test_get_participant_invalid_id(self):
        result = await self.consumer.get_participant("not-int", "123456")
        self.assertIsNone(result)

    @patch("polling.consumers.game_consumer.Game.objects.get")
    async def test_get_participant_game_not_found(self, mock_game_get):
        mock_game_get.side_effect = Game.DoesNotExist

        result = await self.consumer.get_participant("1", "123456")
        self.assertIsNone(result)

    @patch("polling.consumers.game_consumer.Game.objects.get")
    @patch("polling.consumers.game_consumer.Participant.objects.get")
    async def test_get_participant_participant_not_found(self, mock_participant_get, mock_game_get):
        mock_game = AsyncMock()
        mock_game_get.return_value = mock_game
        mock_participant_get.side_effect = Participant.DoesNotExist

        result = await self.consumer.get_participant("1", "123456")
        self.assertIsNone(result)


class TestGameConsumerTimeLimits(IsolatedAsyncioTestCase):
    def setUp(self):
        self.consumer = GameConsumer()
        self.consumer.send_json = AsyncMock()
        self.consumer.pin = "123456"

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_rejects_answer_if_time_is_up(self, mock_state):
        from django.utils import timezone
        expired_time = (timezone.now() - timezone.timedelta(seconds=45)).isoformat()
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": expired_time
        }

        await self.consumer.handle_answer({"answer": ["1"]})

        self.consumer.send_json.assert_called_once()
        response = self.consumer.send_json.call_args[0][0]
        self.assertEqual(response["type"], "error")
        self.assertEqual(response["message"], "time is up")

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_rejects_answer_if_timer_not_started(self, mock_state):
        mock_state.return_value = {
            "status": "active",
            "current_question_index": 0,
            "time_limit": 30,
            "start_time": None
        }

        await self.consumer.handle_answer({"answer": ["1"]})
        response = self.consumer.send_json.call_args[0][0]
        self.assertEqual(response["message"], "question timer not started")


class TestGameConsumerBroadcasts(IsolatedAsyncioTestCase):
    def setUp(self):
        self.consumer = GameConsumer()
        self.consumer.send_json = AsyncMock()
        self.consumer.pin = "123456"

    async def test_question_started_payload_structure(self):
        event_data = {
            "question": {"id": 1, "text": "What is 2+2?"},
            "duration": 30,
            "start_time": "2026-03-30T10:00:00Z",
            "question_index": 1,
            "total_questions": 5
        }
        await self.consumer.question_started(event_data)

        self.consumer.send_json.assert_called_with({
            "type": "question_started",
            "question": {"id": 1, "text": "What is 2+2?"},
            "duration": 30,
            "start_time": "2026-03-30T10:00:00Z",
            "question_index": 1,
            "total_questions": 5
        })

    async def test_game_ended_payload_structure(self):
        leaderboard = [{"id": 99, "score": 5000}]
        await self.consumer.game_ended({"final_leaderboard": leaderboard, "message": "Done!"})

        self.consumer.send_json.assert_called_with({
            "type": "game_ended",
            "final_leaderboard": leaderboard,
            "message": "Done!"
        })