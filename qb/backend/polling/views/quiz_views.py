from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated

from polling.models import Quiz
from polling.serializers.quiz_serializer import QuizSerializer

class QuizListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = QuizSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Quiz.objects.filter(creator=self.request.user).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)


class QuizRetrieveUpdateDestroyAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = QuizSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Quiz.objects.filter(creator=self.request.user)

    def perform_update(self, serializer):
        quiz = self.get_object()
        if quiz.creator_id != self.request.user.id:
            raise PermissionDenied("You can only edit your own quizzes.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.creator_id != self.request.user.id:
            raise PermissionDenied("You can only delete your own quizzes.")
        instance.delete()
