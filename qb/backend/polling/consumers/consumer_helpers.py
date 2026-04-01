import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from ..models import Game, Participant, CodeAnalysisQuestion
from ..serializers import QuestionPolySerializer


def fetch_question(pin, q_index):
    """Shared sync helper — call inside @database_sync_to_async wrappers."""
    game = Game.objects.get(pin=pin)
    mc_qs = list(game.quiz.multiplechoicequestion_questions.exclude(codeanalysisquestion__isnull=False))
    poll_qs = list(game.quiz.pollquestion_questions.all())
    type_qs = list(game.quiz.typeanswerquestion_questions.all())
    drag_qs = list(game.quiz.codedragdropquestion_questions.all())
    analysis_qs = list(CodeAnalysisQuestion.objects.filter(quiz=game.quiz))
    all_questions = mc_qs + poll_qs + type_qs + drag_qs + analysis_qs

    if not all_questions:
        raise ValueError("This quiz has no questions.")
    if q_index >= len(all_questions):
        raise IndexError(f"Question index {q_index} out of range.")

    question = all_questions[q_index]
    data = dict(QuestionPolySerializer(question).data)
    correct_answer = None

    if data["question_type"] == "multiple_choice":
        correct_answer = [a["id"] for a in data["answers"] if a["is_correct"]]
        data["correct_answer_count"] = len(correct_answer)
        data["answers"] = [{k: v for k, v in a.items() if k != "is_correct"} for a in data["answers"]]
    elif data["question_type"] == "code_analysis":
        correct_answer = [a["id"] for a in data["answers"] if a["is_correct"]]
        data["correct_answer_count"] = len(correct_answer)
        data["answers"] = [{k: v for k, v in a.items() if k != "is_correct"} for a in data["answers"]]
    elif data["question_type"] == "poll":
        correct_answer = [a["id"] for a in data["answers"]]
        data.pop("results", None)
        data.pop("total_votes", None)
    elif data["question_type"] == "type_answer":
        correct_answer = data.pop("correct_answers", None)
    elif data["question_type"] == "code_drag_drop":
        correct_answer = data.pop("correct_order", None)

    return data, correct_answer


def get_query_param(scope, key: str):
    """Parse a single query param from ASGI scope."""
    qs = scope.get("query_string", b"").decode()
    for part in qs.split("&"):
        if not part:
            continue
        k, _, v = part.partition("=")
        if k == key:
            return v
    return None


def build_leaderboard(participants, scores):
    """Merge Redis scores into participant list and sort descending."""
    return sorted(
        [{**p, "score": int(scores.get(str(p["id"]), p["score"]))} for p in participants],
        key=lambda x: x["score"],
        reverse=True
    )


def build_breakdown(all_answers):
    """Count answer occurrences from Redis answer hash."""
    breakdown = {}
    for pid, answer in all_answers.items():
        parsed = json.loads(answer) if isinstance(answer, str) else answer
        key = str(parsed[0]) if isinstance(parsed, list) and len(parsed) == 1 else str(parsed)
        breakdown[key] = breakdown.get(key, 0) + 1
    return breakdown


class BaseGameConsumer(AsyncJsonWebsocketConsumer):

    @database_sync_to_async
    def get_participants_from_redis(self, pin):
        game = Game.objects.get(pin=pin)
        participants = Participant.objects.filter(game=game)
        return [{"id": p.id, "display_name": p.display_name, "score": p.score} for p in participants]

    @database_sync_to_async
    def get_question(self, q_index):
        return fetch_question(self.pin, q_index)