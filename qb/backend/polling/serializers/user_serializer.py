from rest_framework import serializers
from django.db.models import Sum
from ..models import User
from polling.models.participant import Participant
from polling.models.quiz_attempt import QuizAttempt

class UserSerializer(serializers.ModelSerializer):

    joined_quizzes = serializers.SerializerMethodField()
    quizzes_completed = serializers.SerializerMethodField()
    quizzes_attempted = serializers.SerializerMethodField()
    average_score = serializers.SerializerMethodField()
    average_percentage = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "username",
            "display_name",
            "role",
            "quizzes_completed",
            "quizzes_attempted",
            "average_score",
            "average_percentage",
            "joined_quizzes",
            "profile_picture",
        ]

    def get_quizzes_completed(self, obj):
        live_completed = Participant.objects.filter(user=obj, is_active=True).count()
        non_live_completed = QuizAttempt.objects.filter(user=obj, completed_at__isnull=False).count()
        return live_completed + non_live_completed

    def get_quizzes_attempted(self, obj):
        live_attempted = Participant.objects.filter(user=obj).values("game__quiz_id").distinct().count()
        non_live_attempted = QuizAttempt.objects.filter(user=obj).values("quiz_id").distinct().count()
        return live_attempted + non_live_attempted

    def get_joined_quizzes(self, obj):
        live_sessions = (
            Participant.objects.filter(user=obj)
            .select_related("game", "game__quiz")
            .order_by("-joined_at")[:2]
        )

        non_live_attempts = (
            QuizAttempt.objects.filter(user=obj, completed_at__isnull=False)
            .select_related("quiz")
            .order_by("-completed_at")[:2]
        )

        candidates = []

        for live in live_sessions:
            candidates.append(
                {
                    "id": live.game.id,
                    "quiz_id": live.game.quiz.id,
                    "title": live.game.quiz.title,
                    "created_at": live.joined_at,
                }
            )

        for attempt in non_live_attempts:
            candidates.append(
                {
                    "id": attempt.quiz.id,
                    "quiz_id": attempt.quiz.id,
                    "title": attempt.quiz.title,
                    "created_at": attempt.completed_at,
                }
            )

        candidates.sort(key=lambda item: item["created_at"], reverse=True)
        return candidates[:2]
    
    def get_average_score(self, obj):
        live_scores = []
        non_live_scores = list(QuizAttempt.objects.filter(user=obj).values_list("score", flat=True))
        all_scores = live_scores + non_live_scores
        if not all_scores:
            return 0
        return round(sum(all_scores) / len(all_scores), 2)
            
    def get_average_percentage(self, obj):
        completed_percentages = list(
            QuizAttempt.objects.filter(user=obj, completed_at__isnull=False).values_list("score", flat=True)
        )

        if not completed_percentages:
            return 0

        return round(sum(completed_percentages) / len(completed_percentages), 2)
