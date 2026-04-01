import json

import redis
from asgiref.sync import sync_to_async
from django.conf import settings
from django.utils import timezone

from polling.models import CodeAnalysisQuestion

redis_client = redis.asyncio.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=settings.REDIS_DB,
    decode_responses=True,
)


class GameRedisService:
    @staticmethod
    async def initialize_game(game):
        pin = game.pin

        plain_mcq_qs = await sync_to_async(list)(
            game.quiz.multiplechoicequestion_questions.exclude(
                codeanalysisquestion__isnull=False
            )
        )
        poll_qs = await sync_to_async(list)(game.quiz.pollquestion_questions.all())
        type_qs = await sync_to_async(list)(game.quiz.typeanswerquestion_questions.all())
        drag_qs = await sync_to_async(list)(game.quiz.codedragdropquestion_questions.all())
        analysis_qs = await sync_to_async(list)(
            CodeAnalysisQuestion.objects.filter(quiz=game.quiz)
        )

        all_questions = plain_mcq_qs + poll_qs + type_qs + drag_qs + analysis_qs

        game_state = {
            "pin": pin,
            "quiz_id": game.quiz.id,
            "host_id": game.host.id,
            "status": "waiting",
            "current_question_index": -1,
            "total_questions": len(all_questions),
            "time_limit": game.quiz.time_limit_per_question,
            "created_at": game.created_at.isoformat(),
            "start_time": None,
        }

        await redis_client.setex(f"game:{pin}:state", 86400, json.dumps(game_state))
        return game_state

    @staticmethod
    async def add_participant(pin, participant):
        pid = participant["id"]
        print(f"Adding participant {pid} to game {pin}")

        await redis_client.sadd(f"game:{pin}:players", str(pid))

        existing = await redis_client.hget(f"game:{pin}:scores", str(pid))
        if existing is None:
            await redis_client.hset(
                f"game:{pin}:scores",
                str(pid),
                int(participant["score"]),
            )

        count = await redis_client.scard(f"game:{pin}:players")
        print(f"Player count after add: {count}")

    @staticmethod
    async def get_players(pin):
        player_ids = await redis_client.smembers(f"game:{pin}:players")
        return [int(pid) for pid in player_ids]

    @staticmethod
    async def get_player_count(pin):
        count = await redis_client.scard(f"game:{pin}:players")
        print(f"get_player_count for {pin}: {count}")
        return count

    @staticmethod
    async def get_game_state(pin):
        state_json = await redis_client.get(f"game:{pin}:state")
        if state_json:
            return json.loads(state_json)
        return None

    @staticmethod
    async def persist_scores(pin):
        from polling.models import Participant

        scores = await GameRedisService.get_scores(pin)
        if not scores:
            return

        for pid, score in scores.items():
            try:
                participant = await sync_to_async(Participant.objects.get)(id=int(pid))
                participant.score = int(score)
                await sync_to_async(participant.save)(update_fields=["score"])
            except Participant.DoesNotExist:
                continue

    @staticmethod
    async def clear_game(pin):
        state = await GameRedisService.get_game_state(pin)

        if state:
            total = state.get("total_questions", 0)
            for i in range(total):
                await redis_client.delete(f"game:{pin}:answers:{i}")

        await redis_client.delete(f"game:{pin}:state")
        await redis_client.delete(f"game:{pin}:players")
        await redis_client.delete(f"game:{pin}:scores")
        await redis_client.delete(f"host_connected:{pin}")

    @staticmethod
    async def update_game_state(pin, updates):
        state = await GameRedisService.get_game_state(pin)
        if not state:
            return None

        state.update(updates)
        await redis_client.setex(f"game:{pin}:state", 86400, json.dumps(state))
        return state

    @staticmethod
    async def game_exists(pin):
        return await redis_client.exists(f"game:{pin}:state") > 0

    @staticmethod
    async def start_game(pin):
        updates = {
            "status": "active",
        }
        return await GameRedisService.update_game_state(pin, updates)

    @staticmethod
    async def end_game(pin):
        await GameRedisService.persist_scores(pin)

        updates = {
            "status": "finished",
            "current_question_index": -2,
            "finished_at": timezone.now().isoformat(),
        }
        return await GameRedisService.update_game_state(pin, updates)

    @staticmethod
    async def next_question(pin):
        state = await GameRedisService.get_game_state(pin)
        if not state:
            return None

        next_index = state["current_question_index"] + 1

        updates = {
            "current_question_index": next_index,
            "status": "active",
            "start_time": timezone.now().isoformat(),
            "finished_at": None,
        }

        return await GameRedisService.update_game_state(pin, updates)

    @staticmethod
    async def submit_answer(pin, q_index, participant, answer):
        pid = participant["id"]
        await redis_client.hset(
            f"game:{pin}:answers:{q_index}",
            str(pid),
            json.dumps(answer),
        )

    @staticmethod
    async def has_answered(pin, q_index, participant):
        pid = participant["id"]
        return await redis_client.hexists(f"game:{pin}:answers:{q_index}", str(pid))

    @staticmethod
    async def get_all_answers(pin, q_index):
        raw = await redis_client.hgetall(f"game:{pin}:answers:{q_index}")
        return dict(raw)

    @staticmethod
    async def update_score(pin, participant, points):
        pid = participant["id"]
        await redis_client.hincrby(f"game:{pin}:scores", str(pid), int(points))

    @staticmethod
    async def get_scores(pin):
        return await redis_client.hgetall(f"game:{pin}:scores")

    @staticmethod
    async def get_answer_count(pin, q_index):
        return await redis_client.hlen(f"game:{pin}:answers:{q_index}")

    @staticmethod
    async def remove_participant(pin: str, participant: dict):
        pid = participant["id"]
        await redis_client.srem(f"game:{pin}:players", str(pid))

    @staticmethod
    async def set_host_connected(pin: str):
        await redis_client.set(f"host_connected:{pin}", "1", ex=300)

    @staticmethod
    async def clear_host_connected(pin: str):
        await redis_client.delete(f"host_connected:{pin}")

    @staticmethod
    async def is_host_connected(pin: str) -> bool:
        return await redis_client.get(f"host_connected:{pin}") is not None