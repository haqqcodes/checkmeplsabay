from unittest import IsolatedAsyncioTestCase
from unittest.mock import patch, AsyncMock
from django.utils import timezone
from polling.consumers.host_consumer import HostConsumer
from polling.models import Game


class TestHostConsumer(IsolatedAsyncioTestCase):

    def setUp(self):
        self.consumer = HostConsumer()
        self.consumer.scope = {
            "url_route": {"kwargs": {"pin": "123456"}},
            "query_string": b"uid=42"
        }
        self.consumer.pin = "123456"
        self.consumer.host = {"id": 42, "display_name": "TeacherHanad"}
        self.consumer.group_name = "host_123456"
        self.consumer.channel_name = "test_channel"

        self.consumer.send_json = AsyncMock()
        self.consumer.channel_layer = AsyncMock()
        self.consumer.accept = AsyncMock()
        self.consumer.close = AsyncMock()

    @patch("polling.consumers.host_consumer.get_query_param")
    @patch("polling.consumers.host_consumer.HostConsumer.get_host", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.set_host_connected", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_participants_from_redis", new_callable=AsyncMock)
    async def test_connect_success(self, mock_parts, mock_set_conn, mock_get_host, mock_query):
        mock_query.return_value = "42"
        mock_get_host.return_value = self.consumer.host
        mock_parts.return_value = []

        await self.consumer.connect()

        self.consumer.accept.assert_called_once()
        self.assertGreaterEqual(self.consumer.send_json.call_count, 1)

    async def test_connect_fail_no_uid(self):
        with patch("polling.consumers.host_consumer.get_query_param", return_value=None):
            await self.consumer.connect()
            self.consumer.close.assert_called_with(code=4001)

    @patch("polling.consumers.host_consumer.get_query_param", return_value="42")
    @patch("polling.consumers.host_consumer.HostConsumer.get_host", new_callable=AsyncMock)
    async def test_connect_fail_invalid_host(self, mock_get_host, mock_query):
        mock_get_host.return_value = None

        await self.consumer.connect()

        self.consumer.close.assert_called_once_with(code=4003)

    @patch("polling.consumers.host_consumer.get_query_param")
    @patch("polling.consumers.host_consumer.HostConsumer.get_host", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.set_host_connected", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_participants_from_redis", new_callable=AsyncMock)
    async def test_connect_sends_join_and_broadcasts(self, mock_parts, mock_set_conn, mock_get_host, mock_query):
        mock_query.return_value = "42"
        mock_get_host.return_value = self.consumer.host
        mock_parts.return_value = [{"id": 1}, {"id": 2}]

        await self.consumer.connect()

        self.consumer.send_json.assert_any_call({"type": "joined_ack", "host": self.consumer.host})
        self.consumer.send_json.assert_any_call({"type": "player_count_update", "count": 2})
        self.assertEqual(self.consumer.channel_layer.group_send.call_count, 2)

    @patch("polling.services.GameRedisService.clear_host_connected", new_callable=AsyncMock)
    async def test_disconnect(self, mock_clear_connected):
        with patch.object(self.consumer, "host_grace_period", new_callable=AsyncMock):
            await self.consumer.disconnect(1000)
            self.consumer.channel_layer.group_discard.assert_called()
            mock_clear_connected.assert_called()

    async def test_receive_json_routing(self):
        with patch.object(self.consumer, "handle_get_state", new_callable=AsyncMock) as mock_get:
            await self.consumer.receive_json({"type": "get_state"})
            mock_get.assert_called_once()

        with patch.object(self.consumer, "handle_start_game", new_callable=AsyncMock) as mock_start:
            await self.consumer.receive_json({"type": "start_game"})
            mock_start.assert_called_once()

        with patch.object(self.consumer, "handle_next_question", new_callable=AsyncMock) as mock_next:
            await self.consumer.receive_json({"type": "next_question"})
            mock_next.assert_called_once()

        with patch.object(self.consumer, "handle_end_question", new_callable=AsyncMock) as mock_end_q:
            await self.consumer.receive_json({"type": "end_question"})
            mock_end_q.assert_called_once()

        with patch.object(self.consumer, "handle_end_game", new_callable=AsyncMock) as mock_end_g:
            await self.consumer.receive_json({"type": "end_game"})
            mock_end_g.assert_called_once()

        with patch.object(self.consumer, "handle_close_game", new_callable=AsyncMock) as mock_close:
            await self.consumer.receive_json({"type": "close_game"})
            mock_close.assert_called_once()

        await self.consumer.receive_json({"type": "invalid_type"})
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["message"], "unknown message type")

    @patch('traceback.print_exc')
    async def test_receive_json_exception_returns_error(self, mock_print_exc):
        with patch.object(self.consumer, "handle_get_state", new_callable=AsyncMock) as mock_get:
            mock_get.side_effect = Exception("boom")

            await self.consumer.receive_json({"type": "get_state"})

            self.consumer.send_json.assert_called_with({"type": "error", "message": "boom"})
            mock_print_exc.assert_called_once()

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_participants_from_redis", new_callable=AsyncMock)
    async def test_handle_get_state(self, mock_parts, mock_state):
        mock_state.return_value = {"status": "waiting"}
        mock_parts.return_value = [{"id": 1, "score": 100}]
        await self.consumer.handle_get_state()
        self.consumer.send_json.assert_called()
        sent_data = self.consumer.send_json.call_args[0][0]
        self.assertEqual(sent_data["type"], "state_sync")

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_participants_from_redis", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_question", new_callable=AsyncMock)
    async def test_handle_get_state_question_lookup_failure(self, mock_get_q, mock_parts, mock_state):
        mock_state.return_value = {"current_question_index": 0}
        mock_parts.return_value = [{"id": 1, "score": 30}]
        mock_get_q.side_effect = ValueError

        await self.consumer.handle_get_state()

        payload = self.consumer.send_json.call_args[0][0]
        self.assertEqual(payload["question"], None)
        self.assertEqual(payload["question_type"], None)
        self.assertEqual(payload["answers"], [])

    @patch("polling.services.GameRedisService.start_game", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_player_count", new_callable=AsyncMock)
    async def test_handle_start_game(self, mock_count, mock_start):
        mock_count.return_value = 5
        await self.consumer.handle_start_game()
        self.assertEqual(self.consumer.channel_layer.group_send.call_count, 2)
        mock_start.assert_called_once_with(self.consumer.pin)

    @patch("polling.consumers.host_consumer.HostConsumer.get_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.next_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.update_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_player_count", new_callable=AsyncMock)
    async def test_handle_next_question_success(self, mock_count, mock_upd, mock_next, mock_state, mock_q):
        mock_state.return_value = {
            "current_question_index": 0,
            "time_limit": 30,
            "total_questions": 5,
            "start_time": timezone.now().isoformat()
        }
        mock_q.return_value = ({"text": "Q1", "question_type": "mcq"}, "A")
        await self.consumer.handle_next_question()
        self.assertGreaterEqual(self.consumer.channel_layer.group_send.call_count, 2)

    @patch("polling.consumers.host_consumer.HostConsumer.get_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.next_question", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.update_game_state", new_callable=AsyncMock)
    async def test_handle_next_question_end_of_quiz(self, mock_upd, mock_next, mock_state, mock_q):
        mock_state.return_value = {"current_question_index": 99}
        mock_q.side_effect = IndexError
        with patch.object(self.consumer, "handle_end_game", new_callable=AsyncMock) as mock_end:
            await self.consumer.handle_next_question()
            mock_end.assert_called_once()

    @patch("polling.services.GameRedisService.get_all_answers", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_scores", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.update_game_state", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_player_count", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_question", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_participants_from_redis", new_callable=AsyncMock)
    async def test_handle_end_question(self, mock_parts, mock_q, mock_count, mock_upd, mock_state, mock_scores, mock_ans):
        mock_state.return_value = {"current_question_index": 0}
        mock_q.return_value = ({"question_type": "mcq"}, "A")
        mock_parts.return_value = []
        mock_scores.return_value = {}
        mock_ans.return_value = {"99": ["1"]}
        await self.consumer.handle_end_question()
        self.assertEqual(self.consumer.channel_layer.group_send.call_count, 2)

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_end_question_returns_if_already_question_ended(self, mock_state):
        mock_state.return_value = {"status": "question_ended"}

        await self.consumer.handle_end_question()

        self.consumer.channel_layer.group_send.assert_not_called()

    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_end_question_returns_if_finished(self, mock_state):
        mock_state.return_value = {"status": "finished"}

        await self.consumer.handle_end_question()

        self.consumer.channel_layer.group_send.assert_not_called()

    @patch("polling.services.GameRedisService.end_game", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_scores", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_participants_from_redis", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_end_game_flow(self, mock_state, mock_parts, mock_scores, mock_end):
        mock_state.return_value = {"status": "active"}
        mock_parts.return_value = [{"id": 1, "display_name": "P1", "score": 500}]
        mock_scores.return_value = {"1": 500}

        await self.consumer.handle_end_game()

        mock_end.assert_called_with(self.consumer.pin)
        self.consumer.channel_layer.group_send.assert_called()

    @patch("polling.services.GameRedisService.clear_game", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_scores", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.persist_scores", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handle_close_game(self, mock_state, mock_persist, mock_scores, mock_clear):
        mock_scores.return_value = {}
        await self.consumer.handle_close_game()

        self.consumer.channel_layer.group_send.assert_called()
        mock_clear.assert_called_with(self.consumer.pin)
        mock_persist.assert_called_once()

    @patch("polling.consumers.host_consumer.HostConsumer.get_participants_from_redis", new_callable=AsyncMock)
    @patch("polling.services.GameRedisService.get_game_state", new_callable=AsyncMock)
    async def test_handlers_with_no_state(self, mock_state, mock_parts):
        mock_state.return_value = None
        mock_parts.return_value = []

        await self.consumer.handle_next_question()
        await self.consumer.handle_end_question()

        self.consumer.send_json.assert_called_with({"type": "error", "message": "game state not found"})

    async def test_receive_json_kick_player_is_unknown(self):
        await self.consumer.receive_json({"type": "kick_player", "participant_id": 99})

        self.consumer.send_json.assert_called_with({
            "type": "error",
            "message": "unknown message type",
        })

    @patch("polling.services.GameRedisService.is_host_connected", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.get_game_status", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.handle_close_game", new_callable=AsyncMock)
    @patch("asyncio.sleep", new_callable=AsyncMock)
    async def test_host_grace_period_triggers_close(self, mock_sleep, mock_close, mock_status, mock_is_back):
        mock_is_back.return_value = False
        mock_status.return_value = "active"
        await self.consumer.host_grace_period()
        mock_close.assert_called_once()

    @patch("polling.services.GameRedisService.is_host_connected", new_callable=AsyncMock)
    @patch("polling.consumers.host_consumer.HostConsumer.handle_close_game", new_callable=AsyncMock)
    @patch("asyncio.sleep", new_callable=AsyncMock)
    async def test_host_grace_period_host_returns(self, mock_sleep, mock_close, mock_is_back):
        mock_is_back.return_value = True
        await self.consumer.host_grace_period()
        mock_close.assert_not_called()

    async def test_get_host_invalid_uid(self):
        result = await self.consumer.get_host("bad", "123456")
        self.assertIsNone(result)

    @patch("polling.consumers.host_consumer.Game.objects.get")
    async def test_get_host_wrong_user(self, mock_game_get):
        mock_game = AsyncMock()
        mock_game.host.id = 999
        mock_game_get.return_value = mock_game

        result = await self.consumer.get_host("42", "123456")
        self.assertIsNone(result)

    @patch("polling.consumers.host_consumer.Game.objects.get")
    async def test_get_host_game_not_found(self, mock_game_get):
        mock_game_get.side_effect = Game.DoesNotExist

        result = await self.consumer.get_host("42", "123456")
        self.assertIsNone(result)

    @patch("polling.consumers.host_consumer.Game.objects.values_list")
    async def test_get_game_status_not_found(self, mock_values):
        mock_values.return_value.get.side_effect = Game.DoesNotExist

        result = await self.consumer.get_game_status()
        self.assertIsNone(result)

    @patch("polling.consumers.host_consumer.Game.objects.filter")
    async def test_update_game_status(self, mock_filter):
        await self.consumer.update_game_status()
        mock_filter.return_value.update.assert_called_with(status="finished")

    @patch("polling.consumers.host_consumer.Participant.objects.filter")
    async def test_persist_scores(self, mock_filter):
        await self.consumer.persist_scores({"1": 100, "2": 200})

        self.assertEqual(mock_filter.return_value.update.call_count, 2)

    async def test_remaining_broadcast_handlers(self):
        await self.consumer.host_left({"host_id": 42})
        await self.consumer.participant_joined({"participant": {}})
        await self.consumer.participant_left({"participant_id": 99})
        await self.consumer.player_count_update({"count": 10})
        await self.consumer.answer_count_update({"answered": 2, "total": 10})
        self.assertEqual(self.consumer.send_json.call_count, 5)


class TestHostConsumerBroadcasts(IsolatedAsyncioTestCase):
    def setUp(self):
        self.consumer = HostConsumer()
        self.consumer.send_json = AsyncMock()

    async def test_participant_joined_payload(self):
        participant_data = {"id": 10, "display_name": "New Student"}
        await self.consumer.participant_joined({"participant": participant_data})

        self.consumer.send_json.assert_called_with({
            "type": "participant_joined",
            "participant": participant_data
        })

    async def test_answer_count_update_payload(self):
        await self.consumer.answer_count_update({"answered": 5, "total": 10})

        self.consumer.send_json.assert_called_with({
            "type": "answer_count_update",
            "answered": 5,
            "total": 10
        })

    async def test_question_ended_payload(self):
        event_data = {
            "correct_answer": ["A"],
            "result_breakdown": {"A": 5, "B": 2},
            "question_index": 0,
            "leaderboard": [{"name": "Student1", "score": 100}],
            "question_type": "multiple_choice",
            "answers": []
        }
        await self.consumer.question_ended(event_data)

        expected_payload = {"type": "question_ended"}
        expected_payload.update(event_data)

        self.consumer.send_json.assert_called_with(expected_payload)

    async def test_game_started_payload(self):
        await self.consumer.game_started({"message": "start", "player_count": 5})
        self.consumer.send_json.assert_called_with({
            "type": "game_started",
            "message": "start",
            "player_count": 5
        })

    async def test_game_closed_payload(self):
        await self.consumer.game_closed({"message": "closed"})
        self.consumer.send_json.assert_called_with({
            "type": "game_closed",
            "message": "closed"
        })