from django.db.models import Q
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from polling.models import Game

from ..serializers import QuizSerializer, UserSerializer

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def teacher_dashboard_view(request):
    user = request.user

    teacher_data = UserSerializer(user).data

    quizzes = user.created_quizzes.all().order_by("-id")
    quizzes_data = QuizSerializer(quizzes, many=True).data

    friend_ids = user.friends.values_list("id", flat=True)
    recent_games = (
        Game.objects.filter(Q(host=user) | Q(host__id__in=friend_ids))
        .select_related("host", "quiz")
        .order_by("-created_at")[:10]
    )

    recent_activity_data = [
        {
            "id": game.id,
            "quiz_id": game.quiz.id,
            "quiz_title": game.quiz.title,
            "host_id": game.host.id,
            "host_name": game.host.display_name or game.host.username,
            "is_me": game.host.id == user.id,
            "created_at": game.created_at,
            "status": game.status,
            "pin": game.pin,
        }
        for game in recent_games
    ]

    data = {
        "teacher": teacher_data,
        "quizzes": quizzes_data,
        "stats": {
            "total_quizzes": len(quizzes_data),
            "public_quizzes": sum(1 for q in quizzes_data if q["is_public"]),
            "private_quizzes": sum(1 for q in quizzes_data if not q["is_public"]),
        },
        "recent_activity": recent_activity_data,
    }

    return Response(data)
