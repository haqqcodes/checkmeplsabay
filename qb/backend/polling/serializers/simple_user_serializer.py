from rest_framework import serializers
from polling.models import User

class SimpleUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "role", "username", "display_name", "profile_picture"]