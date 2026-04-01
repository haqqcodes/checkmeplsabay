from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from asgiref.sync import async_to_sync

from polling.models import Quiz, Game, Participant
from polling.serializers import GameSerializer
from polling.permissions import IsTeacher
from polling.services import GameRedisService
from polling.services.game_service import generate_unique_pin, get_or_create_participant
from rest_framework_simplejwt.authentication import JWTAuthentication



class CreateLiveGameView(APIView):
    permission_classes = [IsAuthenticated, IsTeacher]

    def post(self, request):
        quiz_id = request.data.get("quiz_id")
        try:
            quiz = Quiz.objects.get(id=quiz_id)
        except Quiz.DoesNotExist:
            return Response({"error": "Quiz not found"}, status=status.HTTP_404_NOT_FOUND)

        if not quiz.is_public and quiz.creator != request.user:
            return Response({"error": "You do not have permission to host this quiz"}, status=status.HTTP_403_FORBIDDEN)

        existing = Game.objects.filter(host=request.user, status__in=["waiting", "active"]).first()
        if existing:
            return Response({"error": "You already have an active game", "pin": existing.pin}, status=status.HTTP_400_BAD_REQUEST)

        pin = generate_unique_pin()
        game = Game.objects.create(pin=pin, host=request.user, quiz=quiz, status="waiting")
        game_state = async_to_sync(GameRedisService.initialize_game)(game)

        return Response({"game": GameSerializer(game).data, "pin": pin, "redis_state": game_state}, status=status.HTTP_201_CREATED)


class GameDetailView(APIView):
    permission_classes = [AllowAny] 
    authentication_classes = []


    def get(self, request, pin):
        try:
            game = Game.objects.select_related('quiz', 'host').get(pin=pin)
        except Game.DoesNotExist:
            return Response({'error': 'Game not found'}, status=status.HTTP_404_NOT_FOUND)

        return Response({'game': GameSerializer(game).data, 'status': game.status})


class JoinGameView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        pin = request.data.get("pin")
        name = (request.data.get("name") or "").strip()

        if not pin or not name:
            return Response({"error": "pin and name required"}, status=status.HTTP_400_BAD_REQUEST)

        game = Game.objects.filter(pin=pin).first()
        if not game:
            return Response({"error": "Game not found"}, status=status.HTTP_404_NOT_FOUND)

        participant = get_or_create_participant(request.user, request.data, game, name)

        return Response({
            "participant_id": participant.id,
            "guest_token": participant.guest_token,
            "ws_url": f"/ws/games/{pin}/?pid={participant.id}",
        }, status=status.HTTP_201_CREATED)


class GamePlayersView(APIView):
    def get(self, request, pin):
        player_ids = async_to_sync(GameRedisService.get_players)(pin)
        players = Participant.objects.filter(id__in=player_ids).values('id', 'display_name')
        return Response(list(players))