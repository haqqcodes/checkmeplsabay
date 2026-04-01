from django.db.models import Sum
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from polling.models.participant import Participant
from polling.services.leaderboard_service import (
    add_rank_field,
    build_paginated_response,
    get_pagination_params,
    paginate_queryset,
)


class GlobalLeaderboardAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Participant.objects
            .values("display_name")
            .annotate(score=Sum("score"))
            .order_by("-score", "display_name")
        )

    def format_rows(self, rows):
        formatted_rows = []

        for row in rows:
            formatted_rows.append({
                "display_name": row["display_name"],
                "score": row["score"] or 0,
            })

        return formatted_rows

    def get(self, request):
        queryset = self.get_queryset()
        page, page_size = get_pagination_params(request)

        paginated_queryset, total_count, start_index = paginate_queryset(
            queryset,
            page,
            page_size,
        )

        formatted_rows = self.format_rows(paginated_queryset)
        ranked_rows = add_rank_field(formatted_rows, start_index)

        return Response(
            build_paginated_response(
                ranked_rows,
                total_count,
                page,
                page_size,
            )
        )