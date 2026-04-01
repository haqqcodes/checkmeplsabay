from rest_framework.views import APIView
from rest_framework.response import Response
from polling.permissions import IsStudent
from polling.views.student_dashboard_view import build_attempt_data

class StudentRecentAttemptsAPIView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        attempted_quizzes, _, _ = build_attempt_data(request.user)
        return Response({
            "attempted_quizzes": attempted_quizzes[:15]
        })
