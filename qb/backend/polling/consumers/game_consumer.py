import json
from datetime import datetime
from channels.db import database_sync_to_async
from django.utils import timezone
from ..models import Participant, Game
from polling.services import GameRedisService
from .consumer_helpers import BaseGameConsumer, get_query_param


class GameConsumer(BaseGameConsumer):
    async def connect(self):
        self.pin = self.scope["url_route"]["kwargs"]["pin"]
        self.group_name = f"game_{self.pin}"

        pid = get_query_param(self.scope, "pid")
        if not pid:
            await self.close(code=4001)
            return

        self.participant = await self.get_participant(pid, self.pin)
        if not self.participant:
            await self.close(code=4003)
            return

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        await self.set_active(self.participant["id"], True)
        await GameRedisService.add_participant(
            self.pin,
            {
                "id": self.participant["id"],
                "display_name": self.participant["display_name"],
                "score": self.participant["score"],
            },
        )
        await self._broadcast_player_count()

        await self.send_json({"type": "joined_ack", "participant": self.participant})
        await self.channel_layer.group_send(
            self.group_name,
            {"type": "participant_joined", "participant": self.participant},
        )
        await self.channel_layer.group_send(
            f"host_{self.pin}",
            {"type": "participant_joined", "participant": self.participant},
        )

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

        if hasattr(self, "participant") and self.participant:
            await self.set_active(self.participant["id"], False)
            await GameRedisService.remove_participant(self.pin, self.participant)

            await self.channel_layer.group_send(
                self.group_name,
                {"type": "participant_left", "participant_id": self.participant["id"]},
            )
            await self.channel_layer.group_send(
                f"host_{self.pin}",
                {"type": "participant_left", "participant_id": self.participant["id"]},
            )
            await self._broadcast_player_count()

    async def _broadcast_player_count(self):
        count = await GameRedisService.get_player_count(self.pin)
        await self.channel_layer.group_send(
            f"game_{self.pin}",
            {"type": "player_count_update", "count": count},
        )
        await self.channel_layer.group_send(
            f"host_{self.pin}",
            {"type": "player_count_update", "count": count},
        )

    async def receive_json(self, content):
        content_type = content.get("type")

        if content_type == "answer":
            await self.handle_answer(content)
        elif content_type == "get_state":
            await self.handle_get_state()
        else:
            await self.send_json({"type": "error", "message": "unknown message type"})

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

    async def handle_answer(self, data):
        state = await GameRedisService.get_game_state(self.pin)
        if not state:
            await self.send_json({"type": "error", "message": "game state not found"})
            return

        status = state.get("status")
        if status != "active":
            await self.send_json({"type": "error", "message": "question is not active"})
            return

        q_index = state.get("current_question_index")
        if q_index is None or q_index < 0:
            await self.send_json({"type": "error", "message": "invalid question state"})
            return

        time_limit = state.get("time_limit")
        start_time_raw = state.get("start_time")
        if not start_time_raw:
            await self.send_json({"type": "error", "message": "question timer not started"})
            return

        try:
            start_time = datetime.fromisoformat(start_time_raw)
        except ValueError:
            await self.send_json({"type": "error", "message": "invalid start time"})
            return

        elapsed = (timezone.now() - start_time).total_seconds()

        if elapsed > time_limit:
            await self.send_json({"type": "error", "message": "time is up"})
            return

        if await GameRedisService.has_answered(self.pin, q_index, self.participant):
            await self.send_json({"type": "error", "message": "already answered"})
            return

        question, correct_answer = await self.get_question(q_index)
        submitted, is_correct = self._check_answer(
            data.get("answer"),
            question,
            correct_answer,
        )

        if submitted is None:
            await self.send_json({"type": "error", "message": "invalid answer format"})
            return

        if is_correct:
            base_points = question["points"]
            time_ratio = max(0, 1 - (elapsed / time_limit))
            points = max(int(base_points * 0.2), int(base_points * time_ratio))
        else:
            points = 0

        await GameRedisService.submit_answer(self.pin, q_index, self.participant, submitted)

        if is_correct:
            await GameRedisService.update_score(self.pin, self.participant, points)

        await self.send_json(
            {
                "type": "answer_received",
                "is_correct": is_correct,
                "points_awarded": points,
            }
        )

        answer_count = await GameRedisService.get_answer_count(self.pin, q_index)
        player_count = await GameRedisService.get_player_count(self.pin)

        for group in [self.group_name, f"host_{self.pin}"]:
            await self.channel_layer.group_send(
                group,
                {
                    "type": "answer_count_update",
                    "answered": answer_count,
                    "total": player_count,
                },
            )

    def _check_answer(self, submitted, question, correct_answer):
        question_type = question.get("question_type")

        if question_type in {"multiple_choice", "poll", "code_analysis"}:
            if not isinstance(submitted, list):
                return None, False
            try:
                submitted_ids = sorted({int(a) for a in submitted})
            except (TypeError, ValueError):
                return None, False

            expected_ids = {int(a) for a in (correct_answer or [])}

            if question_type == "poll":
                return submitted_ids, False

            return submitted_ids, bool(expected_ids) and set(submitted_ids) == expected_ids

        elif question_type == "type_answer":
            raw_text = submitted[0] if isinstance(submitted, list) and submitted else submitted
            submitted_text = str(raw_text).strip() if raw_text is not None else ""

            accepted = [str(a) for a in (correct_answer or [])]
            case_sensitive = bool(question.get("case_sensitive", False))
            allow_partial = bool(question.get("allow_partial_match", False))

            check = submitted_text if case_sensitive else submitted_text.lower()
            accepted = accepted if case_sensitive else [a.lower() for a in accepted]

            if not check:
                return submitted_text, False

            is_correct = any(a in check for a in accepted) if allow_partial else check in accepted
            return submitted_text, is_correct

        elif question_type == "code_drag_drop":
            if not isinstance(submitted, list):
                return None, False

            submitted_blocks = [str(b).strip() for b in submitted]
            correct_blocks = [str(b).strip() for b in (correct_answer or [])]

            return submitted_blocks, bool(correct_blocks) and submitted_blocks == correct_blocks

        return None, False

    @database_sync_to_async
    def get_participant(self, pid, pin):
        try:
            pid_int = int(pid)
        except ValueError:
            return None

        try:
            game = Game.objects.get(pin=pin)
            p = Participant.objects.get(id=pid_int, game=game)
            return {
                "id": p.id,
                "display_name": p.display_name,
                "score": p.score,
            }
        except (Game.DoesNotExist, Participant.DoesNotExist):
            return None

    @database_sync_to_async
    def set_active(self, participant_id: int, active: bool):
        Participant.objects.filter(id=participant_id).update(is_active=active)

    async def player_count_update(self, event):
        await self.send_json({"type": "player_count_update", "count": event["count"]})

    async def host_joined(self, event):
        await self.send_json({"type": "host_joined"})

    async def host_left(self, event):
        await self.send_json({"type": "host_left", "message": "The host has left the game."})

    async def participant_joined(self, event):
        await self.send_json({"type": "participant_joined", "participant": event["participant"]})

    async def participant_left(self, event):
        await self.send_json({"type": "participant_left", "participant_id": event["participant_id"]})

    async def answer_count_update(self, event):
        await self.send_json(
            {
                "type": "answer_count_update",
                "answered": event["answered"],
                "total": event["total"],
            }
        )

    async def game_started(self, event):
        await self.send_json(
            {
                "type": "game_started",
                "message": event["message"],
                "player_count": event["player_count"],
            }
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