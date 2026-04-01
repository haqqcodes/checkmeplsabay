from django.db import transaction
from django.db.models import F

from polling.models import Quiz, QuizAttempt


def create_quiz_attempt(user, quiz, score_payload):
    with transaction.atomic():
        # Create the attempt and update the total plays of the quiz atomically to avoid race conditions.
        attempt = QuizAttempt.objects.create(
            user=user,
            quiz=quiz,
            score=score_payload["score"],
            earned_points=score_payload["earned_points"],
            max_points=score_payload["max_points"],
            responses=score_payload["normalized_responses"],
        )
        Quiz.objects.filter(id=quiz.id).update(total_plays=F("total_plays") + 1)

    return attempt


def build_attempt_result_payload(attempt, question_results, review_items, answered_count):
    return {
        "attempt_id": attempt.id,
        "quiz_id": attempt.quiz_id,
        "score": round(attempt.score, 2),
        "earned_points": attempt.earned_points,
        "max_points": attempt.max_points,
        "correct_answers": sum(1 for entry in question_results if entry["correct"]),
        "total_questions": len(question_results),
        "total_answered": answered_count,
        "results": question_results,
        "review": review_items,
        "completed_at": attempt.completed_at,
    }


def build_attempt_history_payload(quiz, attempts):
    return {
        "quiz_id": quiz.id,
        "attempts": [
            {
                "attempt_id": attempt.id,
                "score": round(attempt.score, 2),
                "earned_points": attempt.earned_points,
                "max_points": attempt.max_points,
                "completed_at": attempt.completed_at,
            }
            for attempt in attempts
        ],
    }
