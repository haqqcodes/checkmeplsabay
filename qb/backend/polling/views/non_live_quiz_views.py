from django.db.models import Max
from rest_framework import status
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from polling.models import CodeAnalysisQuestion, Quiz, QuizAttempt
from polling.permissions import IsStudent
from polling.serializers.non_live_quiz_serializer import SubmitNonLiveQuizAttemptSerializer
from polling.services.non_live_quiz.attempts import (
    build_attempt_history_payload,
    build_attempt_result_payload,
    create_quiz_attempt,
)
from polling.services.non_live_quiz.payload import (
    build_answer_lookup,
    build_question_payload,
    parse_attempt_response_lookup,
)
from polling.services.non_live_quiz.scoring import (
    build_question_maps,
    build_review_payload,
    score_quiz_attempt,
    validate_question_references,
)


class StudentPublicQuizListView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        quizzes = Quiz.objects.filter(is_public=True).select_related("creator")
        data = [
            {
                "id": quiz.id,
                "title": quiz.title,
                "description": quiz.description,
                "creator_username": quiz.creator.username,
                "time_limit_per_question": quiz.time_limit_per_question,
                "question_count": (
                    quiz.multiplechoicequestion_questions.exclude(
                        codeanalysisquestion__isnull=False
                    ).count()
                    + quiz.pollquestion_questions.count()
                    + quiz.typeanswerquestion_questions.count()
                    + quiz.codedragdropquestion_questions.count()
                    + CodeAnalysisQuestion.objects.filter(quiz=quiz).count()
                ),
                "total_plays": quiz.total_plays,
            }
            for quiz in quizzes
        ]
        return Response(data)


class StudentNonLiveQuizDetailView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request, pk):
        try:
            quiz = Quiz.objects.select_related("creator").get(id=pk, is_public=True)
        except Quiz.DoesNotExist:
            return Response({"detail": "Quiz not found."}, status=status.HTTP_404_NOT_FOUND)

        attempts = QuizAttempt.objects.filter(user=request.user, quiz=quiz)
        payload = {
            "id": quiz.id,
            "title": quiz.title,
            "description": quiz.description,
            "creator_username": quiz.creator.username,
            "time_limit_per_question": quiz.time_limit_per_question,
            "questions": build_question_payload(quiz),
            "attempt_count": attempts.count(),
            "best_score": attempts.aggregate(best=Max("score"))["best"] or 0,
        }
        return Response(payload)


class SubmitNonLiveQuizAttemptView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request, pk):
        try:
            quiz = Quiz.objects.get(id=pk, is_public=True)
        except Quiz.DoesNotExist:
            return Response({"detail": "Quiz not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = SubmitNonLiveQuizAttemptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Build a normalized lookup first so validation/scoring share one shape.
        answer_lookup = build_answer_lookup(serializer.validated_data["answers"])
        question_maps = build_question_maps(quiz)
        reference_error = validate_question_references(answer_lookup, question_maps)
        if reference_error:
            return Response({"detail": reference_error}, status=status.HTTP_400_BAD_REQUEST)

        score_payload = score_quiz_attempt(
            quiz=quiz,
            answer_lookup=answer_lookup,
            question_maps=question_maps,
        )
        attempt = (
            QuizAttempt.objects
            .filter(user=request.user, quiz=quiz, completed_at__isnull=True)
            .order_by("-id")
            .first()
        )

        if attempt:
            attempt.score = score_payload["score"]
            attempt.earned_points = score_payload["earned_points"]
            attempt.max_points = score_payload["max_points"]
            attempt.responses = score_payload["normalized_responses"]
            attempt.completed_at = timezone.now()
            attempt.save(update_fields=["score", "earned_points", "max_points", "responses", "completed_at"])
        else:
            attempt = create_quiz_attempt(user=request.user, quiz=quiz, score_payload=score_payload)

        response_payload = build_attempt_result_payload(
            attempt=attempt,
            question_results=score_payload["question_results"],
            review_items=score_payload["review_items"],
            answered_count=score_payload["answered_count"],
        )
        return Response(response_payload, status=status.HTTP_201_CREATED)


class StudentNonLiveQuizAttemptResultView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request, pk, attempt_id):
        try:
            attempt = QuizAttempt.objects.select_related("quiz").get(
                id=attempt_id,
                quiz_id=pk,
                user=request.user,
            )
        except QuizAttempt.DoesNotExist:
            return Response({"detail": "Attempt not found."}, status=status.HTTP_404_NOT_FOUND)

        # Re-score from stored normalized responses so review stays reproducible.
        answer_lookup = parse_attempt_response_lookup(attempt.responses)
        review_payload = build_review_payload(attempt.quiz, answer_lookup)

        response_payload = build_attempt_result_payload(
            attempt=attempt,
            question_results=review_payload["question_results"],
            review_items=review_payload["review_items"],
            answered_count=review_payload["answered_count"],
        )
        return Response(response_payload)


class StudentNonLiveQuizAttemptHistoryView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request, pk):
        try:
            quiz = Quiz.objects.get(id=pk, is_public=True)
        except Quiz.DoesNotExist:
            return Response({"detail": "Quiz not found."}, status=status.HTTP_404_NOT_FOUND)

        attempts = QuizAttempt.objects.filter(user=request.user, quiz=quiz).order_by("-completed_at")
        return Response(build_attempt_history_payload(quiz, attempts))

class SaveNonLiveQuizAttemptProgressView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request, pk):
        try:
            quiz = Quiz.objects.get(id=pk, is_public=True)
        except Quiz.DoesNotExist:
            return Response({"detail": "Quiz not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = SubmitNonLiveQuizAttemptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        answer_lookup = build_answer_lookup(serializer.validated_data["answers"])
        question_maps = build_question_maps(quiz)
        reference_error = validate_question_references(answer_lookup, question_maps)
        if reference_error:
            return Response({"detail": reference_error}, status=status.HTTP_400_BAD_REQUEST)

        score_payload = score_quiz_attempt(
            quiz=quiz,
            answer_lookup=answer_lookup,
            question_maps=question_maps,
        )

        attempt = (
            QuizAttempt.objects
            .filter(user=request.user, quiz=quiz, completed_at__isnull=True)
            .order_by("-id")
            .first()
        )

        if attempt:
            attempt.score = score_payload["score"]
            attempt.earned_points = score_payload["earned_points"]
            attempt.max_points = score_payload["max_points"]
            attempt.responses = score_payload["normalized_responses"]
            attempt.completed_at = None
            attempt.save(update_fields=["score", "earned_points", "max_points", "responses", "completed_at"])
        else:
            attempt = QuizAttempt.objects.create(
                user=request.user,
                quiz=quiz,
                score=score_payload["score"],
                earned_points=score_payload["earned_points"],
                max_points=score_payload["max_points"],
                responses=score_payload["normalized_responses"],
                completed_at=None,
            )

        return Response(
            {
                "attempt_id": attempt.id,
                "score": attempt.score,
                "earned_points": attempt.earned_points,
                "max_points": attempt.max_points,
            },
            status=status.HTTP_200_OK,
        )