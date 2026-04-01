from rest_framework.generics import RetrieveUpdateAPIView
from polling.serializers.user_serializer import UserSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404

from polling.models import Quiz, User, Game
class TeacherStatsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, id):
        teacher = get_object_or_404(User, id=id, role="TEACHER")

        quizzes = Quiz.objects.filter(creator=teacher)

        total = quizzes.count()
        public = quizzes.filter(is_public=True).count()
        private = quizzes.filter(is_public=False).count()

        activity = self.get_teacher_activity(teacher)

        return Response({
            "teacher_id": teacher.id,
            "username": teacher.username,
            "display_name": teacher.display_name,
            
            "total_quizzes": total,
            "public_quizzes": public,
            "private_quizzes": private,

            "recent_activity": activity,
        })

    def get_teacher_activity(self, teacher):
        recent_games = (
            Game.objects.filter(host=teacher)
            .select_related("host", "quiz")
            .order_by("-created_at")[:10]
        )

        return [
            {
                "id": game.id,
                "quiz_id": game.quiz.id,
                "quiz_title": game.quiz.title,
                "host_id": game.host.id,
                "host_name": game.host.display_name or game.host.username,
                "is_me": False,
                "created_at": game.created_at,
                "status": game.status,
                "pin": game.pin,
            }
            for game in recent_games
        ]