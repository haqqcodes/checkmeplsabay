from rest_framework.views import APIView
from rest_framework.response import Response
from polling.permissions import IsStudent
from polling.models import Participant, Quiz

class QuizUpvoteAPIView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        quiz = Quiz.objects.get(pk=pk)
        quiz.upvote(request.user)
        return Response(
            {'rating': quiz.rating}
            )

class QuizDownvoteAPIView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        quiz = Quiz.objects.get(pk=pk)
        quiz.downvote(request.user)
        return Response(
            {'rating': quiz.rating}
            )