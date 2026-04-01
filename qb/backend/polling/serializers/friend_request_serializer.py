from rest_framework import serializers
from polling.models import FriendRequest
from .simple_user_serializer import SimpleUserSerializer

class FriendRequestSerializer(serializers.ModelSerializer):
    sender = SimpleUserSerializer(read_only=True)
    recipient = SimpleUserSerializer(read_only=True)

    class Meta:
        model = FriendRequest
        fields = [
            "id",
            "sender",
            "recipient",
            "status",
            "created_at",
            "updated_at",
        ]