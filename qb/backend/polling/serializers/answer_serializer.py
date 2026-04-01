from rest_framework import serializers
from ..models import Answer, PollAnswer

class AnswerSerializer(serializers.ModelSerializer):
    # order is preserved so clients can render options deterministically.
    class Meta:
        model = Answer
        fields = ['id', 'answer_text', 'is_correct', 'order']


class PollAnswerSerializer(serializers.ModelSerializer):
    # Poll answers include response_count because results are shown in review.
    class Meta:
        model = PollAnswer
        fields = ['id', 'answer_text', 'order', 'response_count',]
