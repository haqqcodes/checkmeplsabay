from rest_framework import serializers
from ..models import Game, Participant, Answer, Quiz

class GameSerializer(serializers.ModelSerializer):
    quiz_title = serializers.CharField(source='quiz.title', read_only=True)
    host_username = serializers.CharField(source='host.username', read_only=True)
    quiz_description = serializers.CharField(source='quiz.description', read_only=True)
    participant_count = serializers.SerializerMethodField()
    rating = serializers.IntegerField(source='quiz.rating', read_only=True)
    
    class Meta:
        model = Game
        fields = [
            'id', 'pin', 'quiz', 'quiz_title', 
            'quiz_description', 'host', 'host_username', 
            'status', 'current_question_index', 'participant_count',
            'created_at', 'started_at', 'finished_at', 'score', 
            'rating',
        ]
        read_only_fields = ['pin', 'created_at']
    
    def get_participant_count(self, obj):
        return obj.participants.count()