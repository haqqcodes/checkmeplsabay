from datetime import datetime, timezone as dt_timezone
from django.db.models import Avg, Sum
from rest_framework.response import Response
from rest_framework.views import APIView
from django.core.paginator import Paginator

from polling.models import Quiz, Participant, QuizAttempt
from polling.permissions import IsStudent

QUIZZES_PER_PAGE = 9


def quiz_max_points(quiz):
    return (
        quiz.multiplechoicequestion_questions.aggregate(total=Sum("points"))["total"] or 0
    ) + (
        quiz.pollquestion_questions.aggregate(total=Sum("points"))["total"] or 0
    ) + (
        quiz.typeanswerquestion_questions.aggregate(total=Sum("points"))["total"] or 0
    ) + (
        quiz.codedragdropquestion_questions.aggregate(total=Sum("points"))["total"] or 0
    )


def serialize_quiz_card(quiz):
    return {
        "id": quiz.id,
        "title": quiz.title,
        "description": quiz.description,
        "creator_username": quiz.creator.username,
        "rating": quiz.rating,
        "time_limit_per_question": quiz.time_limit_per_question,
        "question_count": (
            quiz.multiplechoicequestion_questions.count()
            + quiz.pollquestion_questions.count()
            + quiz.typeanswerquestion_questions.count()
            + quiz.codedragdropquestion_questions.count()
        ),
        "total_plays": getattr(quiz, "total_plays", 0),
    }


def build_attempt_data(student):
    participations = (
        Participant.objects.filter(user=student)
        .select_related("game__quiz", "game__host")
        .order_by("-joined_at")
    )
    non_live_attempts = (
        QuizAttempt.objects.filter(user=student)
        .select_related("quiz", "quiz__creator")
        .order_by("-completed_at")
    )

    attempted_quizzes = []
    scores = []

    for participation in participations:
        game = participation.game
        max_points = quiz_max_points(game.quiz)
        live_score = round((participation.score / max_points) * 100, 2) if max_points else 0
        scores.append(live_score)
        attempted_quizzes.append(
            {
                "attempt_type": "live",
                "attempt_id": participation.id,
                "quiz_id": game.quiz_id,
                "quiz_title": game.quiz.title,
                "description": game.quiz.description,
                "quiz_description": game.quiz.description,
                "host_username": game.host.username,
                "score": live_score,
                "attempted_at": participation.joined_at,
                "rating": game.quiz.rating,
            }
        )

    for attempt in non_live_attempts:
        score = round(attempt.score, 2)
        scores.append(score)
        attempted_quizzes.append(
            {
                "attempt_type": "non_live",
                "attempt_id": attempt.id,
                "quiz_id": attempt.quiz_id,
                "quiz_title": attempt.quiz.title,
                "description": attempt.quiz.description,
                "quiz_description": attempt.quiz.description,
                "host_username": attempt.quiz.creator.username,
                "score": score,
                "attempted_at": attempt.completed_at,
                "rating": attempt.quiz.rating,
            }
        )

    attempted_quizzes.sort(
        key=lambda row: row["attempted_at"] or datetime.min.replace(tzinfo=dt_timezone.utc),
        reverse=True,
    )

    attempted_quiz_ids = set(participations.values_list("game__quiz_id", flat=True))
    attempted_quiz_ids.update(non_live_attempts.values_list("quiz_id", flat=True))

    return attempted_quizzes, scores, attempted_quiz_ids


class StudentDashboardAPIView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        student = request.user
        if not student.is_authenticated:
            return Response({"error": "Not logged in"}, status=401)

        attempted_quizzes, scores, attempted_quiz_ids = build_attempt_data(student)

        total_attempts = len(scores)
        total_completed_quizzes = len(attempted_quiz_ids)
        avg_score = round(sum(scores) / total_attempts, 2) if total_attempts else 0

        all_public_quizzes = (
            Quiz.objects.filter(is_public=True)
            .select_related("creator")
            .exclude(id__in=attempted_quiz_ids)
        )
        sorted_recs = sorted(all_public_quizzes, key=lambda x: x.recommended_score, reverse=True)

        paginator = Paginator(sorted_recs, QUIZZES_PER_PAGE)
        page_number = request.GET.get("page", 1)
        page_obj = paginator.get_page(page_number)
        rec_quizzes = [serialize_quiz_card(q) for q in page_obj.object_list]

        friends_quizzes = student.get_friends_quizzes()[:3] if hasattr(student, "get_friends_quizzes") else []
        friends_quizzes_data = [serialize_quiz_card(q) for q in friends_quizzes]

        return Response(
            {
                "stats": {
                    "total_attempts": total_completed_quizzes,
                    "average_score": avg_score,
                },
                "attempted_quizzes": attempted_quizzes[:3],
                "recommended": {
                    "rec_quizzes": rec_quizzes,
                    "current_page": page_obj.number,
                    "total_pages": paginator.num_pages,
                    "has_next": page_obj.has_next(),
                    "has_previous": page_obj.has_previous(),
                },
                "friends_quizzes": friends_quizzes_data,
            }
        )
