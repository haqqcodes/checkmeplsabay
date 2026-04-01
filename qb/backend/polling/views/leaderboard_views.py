from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from polling.models.participant import Participant
from polling.serializers.leaderboard_serializer import ParticipantLeaderboardSerializer
from polling.services.leaderboard_service import (
    add_rank_field,
    build_paginated_response,
    get_pagination_params,
    paginate_queryset,
)


class QuizLeaderboardAPIView(ListAPIView):
    serializer_class = ParticipantLeaderboardSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        quiz_id = self.kwargs["quiz_id"]

        return (
            Participant.objects
            .filter(game__quiz_id=quiz_id)
            .select_related("user", "game")
            .order_by("-score", "joined_at")
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        page, page_size = get_pagination_params(request)

        paginated_queryset, total_count, start_index = paginate_queryset(
            queryset,
            page,
            page_size,
        )

        serializer = self.get_serializer(paginated_queryset, many=True)
        ranked_rows = add_rank_field(serializer.data, start_index)

        return Response(
            build_paginated_response(
                ranked_rows,
                total_count,
                page,
                page_size,
            )
        )