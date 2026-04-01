from rest_framework import serializers

from polling.models.participant import Participant


class ParticipantLeaderboardSerializer(serializers.ModelSerializer):
    username = serializers.SerializerMethodField()
    is_guest = serializers.SerializerMethodField()

    class Meta:
        model = Participant
        fields = [
            "id",
            "display_name",
            "score",
            "username",
            "is_guest",
            "joined_at",
        ]

    def get_username(self, obj):
        if obj.user_id is None:
            return None
        return obj.user.username

    def get_is_guest(self, obj):
        return obj.user_id is None