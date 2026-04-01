from django.db.models import Sum
from rest_framework.response import Response
from rest_framework.views import APIView

from polling.models import Participant
from polling.permissions import IsStudent
from polling.services.leaderboard_service import add_rank_field


class FriendsLeaderboardAPIView(APIView):
    permission_classes = [IsStudent]

    def get_leaderboard_users(self, student_user):
        friends = list(student_user.friends.all())
        return friends + [student_user]

    def get_queryset(self, users):
        return (
            Participant.objects
            .filter(user__in=users)
            .values("user__id", "user__username", "user__display_name")
            .annotate(total_score=Sum("score"))
            .order_by("-total_score")
        )[:10]

    def format_rows(self, rows, current_user_id):
        formatted_rows = []

        for row in rows:
            formatted_rows.append({
                "display_name": row["user__display_name"] or row["user__username"],
                "username": row["user__username"],
                "total_score": row["total_score"] or 0,
                "is_me": row["user__id"] == current_user_id,
            })

        return formatted_rows

    def get(self, request):
        student_user = request.user
        users = self.get_leaderboard_users(student_user)
        queryset = self.get_queryset(users)
        formatted_rows = self.format_rows(queryset, student_user.id)
        ranked_rows = add_rank_field(formatted_rows)

        return Response({"results": ranked_rows})