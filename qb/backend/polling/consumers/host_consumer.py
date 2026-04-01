import asyncio
from channels.db import database_sync_to_async
from ..models import Participant, Game, User
from polling.services import GameRedisService
from .consumer_helpers import (
    BaseGameConsumer,
    get_query_param,
    build_leaderboard,
    build_breakdown,
)


class HostConsumer(BaseGameConsumer):
    async def connect(self):
        self.pin = self.scope["url_route"]["kwargs"]["pin"]
        self.group_name = f"host_{self.pin}"

        uid = get_query_param(self.scope, "uid")
        if not uid:
            await self.close(code=4001)
            return

        self.host = await self.get_host(uid, self.pin)
        if not self.host:
            await self.close(code=4003)
            return

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await GameRedisService.set_host_connected(self.pin)

        participants = await self.get_participants_from_redis(self.pin)
        await self.send_json({"type": "joined_ack", "host": self.host})
        await self.send_json({"type": "player_count_update", "count": len(participants)})

        for group in [self.group_name, f"game_{self.pin}"]:
            await self.channel_layer.group_send(
                group,
                {"type": "host_joined", "host": self.host},
            )

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

        if hasattr(self, "host") and self.host:
            await GameRedisService.clear_host_connected(self.pin)
            await self.channel_layer.group_send(
                f"game_{self.pin}",
                {"type": "host_left", "host_id": self.host["id"]},
            )
            asyncio.ensure_future(self.host_grace_period())

    async def receive_json(self, content):
        content_type = content.get("type")

        try:
            handlers = {
                "start_game": self.handle_start_game,
                "next_question": self.handle_next_question,
                "end_question": self.handle_end_question,
                "end_game": self.handle_end_game,
                "get_state": self.handle_get_state,
                "close_game": self.handle_close_game,
            }

            handler = handlers.get(content_type)
            if handler:
                await handler()
            else:
                await self.send_json({"type": "error", "message": "unknown message type"})

        except Exception as e:
            import traceback
            traceback.print_exc()
            await self.send_json({"type": "error", "message": str(e)})

    async def handle_get_state(self):
        state = await GameRedisService.get_game_state(self.pin)
        participants = await self.get_participants_from_redis(self.pin)
        leaderboard = sorted(participants, key=lambda x: x["score"], reverse=True)

        question = None
        if state and state.get("current_question_index") is not None:
            try:
                question, _ = await self.get_question(state["current_question_index"])
            except (IndexError, ValueError):
                pass

        await self.send_json(
            {
                "type": "state_sync",
                "state": state,
                "participants": participants,
                "question": question,
                "leaderboard": leaderboard,
                "question_type": question["question_type"] if question else None,
                "answers": question.get("answers", []) if question else [],
            }
        )

    async def handle_start_game(self):
        await GameRedisService.start_game(self.pin)
        player_count = await GameRedisService.get_player_count(self.pin)

        for group in [f"game_{self.pin}", f"host_{self.pin}"]:
            await self.channel_layer.group_send(
                group,
                {
                    "type": "game_started",
                    "message": "The game is starting",
                    "player_count": player_count,
                },
            )

    async def handle_next_question(self):
        state = await GameRedisService.next_question(self.pin)
        if not state:
            await self.send_json({"type": "error", "message": "game state not found"})
            return

        q_index = state["current_question_index"]

        try:
            question, _ = await self.get_question(q_index)
        except IndexError:
            await self.handle_end_game()
            return

        base_payload = {
            "type": "question_started",
            "question": question,
            "duration": state["time_limit"],
            "start_time": state["start_time"],
            "question_index": state["current_question_index"],
            "total_questions": state["total_questions"],
        }

        await self.channel_layer.group_send(f"game_{self.pin}", base_payload)
        await self.channel_layer.group_send(
            f"host_{self.pin}",
            {
                **base_payload,
                "player_count": await GameRedisService.get_player_count(self.pin),
            },
        )

    async def handle_end_question(self):
        state = await GameRedisService.get_game_state(self.pin)
        if not state:
            await self.send_json({"type": "error", "message": "game state not found"})
            return

        if state.get("status") in {"question_ended", "finished"}:
            return

        await GameRedisService.update_game_state(self.pin, {"status": "question_ended"})
        state = await GameRedisService.get_game_state(self.pin)
        q_index = state["current_question_index"]

        all_answers = await GameRedisService.get_all_answers(self.pin, q_index)
        question, correct = await self.get_question(q_index)
        player_count = await GameRedisService.get_player_count(self.pin)
        scores = await GameRedisService.get_scores(self.pin)
        participants = await self.get_participants_from_redis(self.pin)

        payload = {
            "type": "question_ended",
            "correct_answer": correct,
            "result_breakdown": build_breakdown(all_answers),
            "question_index": state["current_question_index"],
            "leaderboard": build_leaderboard(participants, scores),
            "question_type": question["question_type"],
            "answers": question.get("answers", []),
        }

        await self.channel_layer.group_send(f"game_{self.pin}", payload)
        await self.channel_layer.group_send(
            f"host_{self.pin}",
            {**payload, "player_count": player_count},
        )

    async def handle_end_game(self):
        scores = await GameRedisService.get_scores(self.pin)
        await self.persist_scores(scores)
        await self.update_game_status()
        await GameRedisService.end_game(self.pin)

        participants = await self.get_participants_from_redis(self.pin)
        leaderboard = sorted(participants, key=lambda x: x["score"], reverse=True)

        for group in [f"game_{self.pin}", f"host_{self.pin}"]:
            await self.channel_layer.group_send(
                group,
                {
                    "type": "game_ended",
                    "final_leaderboard": leaderboard,
                    "message": "The game has finished",
                },
            )

    async def host_grace_period(self):
        await asyncio.sleep(30)
        is_back = await GameRedisService.is_host_connected(self.pin)

        if not is_back:
            game_status = await self.get_game_status()
            if game_status != "finished":
                await self.handle_close_game()

    async def handle_close_game(self):
        await self.persist_scores(await GameRedisService.get_scores(self.pin))
        await self.update_game_status()
        await GameRedisService.clear_game(self.pin)

        await self.channel_layer.group_send(
            f"game_{self.pin}",
            {"type": "game_closed", "message": "Host left the game."},
        )

    @database_sync_to_async
    def get_host(self, uid, pin):
        try:
            uid_int = int(uid)
        except ValueError:
            return None

        try:
            game = Game.objects.get(pin=pin)
            if game.host.id != uid_int:
                return None

            u = User.objects.get(id=uid_int)
            return {"id": u.id, "display_name": u.display_name}
        except (Game.DoesNotExist, User.DoesNotExist):
            return None

    @database_sync_to_async
    def get_game_status(self):
        try:
            return Game.objects.values_list("status", flat=True).get(pin=self.pin)
        except Game.DoesNotExist:
            return None

    @database_sync_to_async
    def update_game_status(self):
        Game.objects.filter(pin=self.pin).update(status="finished")

    @database_sync_to_async
    def persist_scores(self, scores):
        for pid, points in scores.items():
            Participant.objects.filter(id=int(pid)).update(score=int(points))

    async def host_joined(self, event):
        await self.send_json({"type": "host_joined", "host": event["host"]})

    async def host_left(self, event):
        await self.send_json({"type": "host_left", "host_id": event["host_id"]})

    async def participant_joined(self, event):
        await self.send_json({"type": "participant_joined", "participant": event["participant"]})

    async def participant_left(self, event):
        await self.send_json({"type": "participant_left", "participant_id": event["participant_id"]})

    async def player_count_update(self, event):
        await self.send_json({"type": "player_count_update", "count": event["count"]})

    async def answer_count_update(self, event):
        await self.send_json(
            {"type": "answer_count_update", "answered": event["answered"], "total": event["total"]}
        )

    async def game_started(self, event):
        await self.send_json(
            {"type": "game_started", "message": event["message"], "player_count": event["player_count"]}
        )

    async def game_ended(self, event):
        await self.send_json(
            {
                "type": "game_ended",
                "final_leaderboard": event["final_leaderboard"],
                "message": event["message"],
            }
        )

    async def game_closed(self, event):
        await self.send_json({"type": "game_closed", "message": event["message"]})

    async def question_started(self, event):
        await self.send_json(
            {
                "type": "question_started",
                "question": event["question"],
                "duration": event["duration"],
                "start_time": event["start_time"],
                "question_index": event["question_index"],
                "total_questions": event["total_questions"],
                "player_count": event.get("player_count"),
            }
        )

    async def question_ended(self, event):
        await self.send_json(
            {
                "type": "question_ended",
                "correct_answer": event["correct_answer"],
                "result_breakdown": event["result_breakdown"],
                "question_index": event["question_index"],
                "leaderboard": event["leaderboard"],
                "question_type": event["question_type"],
                "answers": event["answers"],
            }
        )