from rest_framework import serializers
from polling.models import FriendRequest
from polling.models import User  
from .user_serializer import UserSerializer

class FriendRequestCreateSerializer(serializers.ModelSerializer):
    recipient_id = serializers.IntegerField(write_only=True)

    class Meta: 
        model = FriendRequest
        fields = ["recipient_id"]

    def create(self, validated_data): 
        request = self.context["request"]
        sender = request.user
        recipient_id = validated_data["recipient_id"]
        try:
            recipient = User.objects.get(id=recipient_id)
        except User.DoesNotExist:
            raise serializers.ValidationError("User not found.")
        return FriendRequest.objects.create(
            sender=sender,
            recipient=recipient,
        )