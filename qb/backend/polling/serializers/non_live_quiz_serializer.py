from rest_framework import serializers

from polling.services.non_live_quiz.payload import SUPPORTED_QUESTION_TYPES


class NonLiveQuizAnswerSerializer(serializers.Serializer):
    question_type = serializers.ChoiceField(choices=sorted(SUPPORTED_QUESTION_TYPES))
    question_id = serializers.IntegerField(min_value=1)
    # The service layer performs final semantic validation.
    answer = serializers.JSONField(required=False, allow_null=True)

    def validate(self, attrs):
        question_type = attrs["question_type"]
        answer = attrs.get("answer")

        if question_type in {"multiple_choice", "poll", "code_analysis"}:
            if answer is not None and not isinstance(answer, (list, int, str)):
                raise serializers.ValidationError(
                    {"answer": "Answer must be an ID or list of IDs."}
                )

        if question_type == "code_drag_drop":
            if answer is not None and not isinstance(answer, list):
                raise serializers.ValidationError(
                    {"answer": "Answer must be a list of code blocks."}
                )

        return attrs


class SubmitNonLiveQuizAttemptSerializer(serializers.Serializer):
    answers = NonLiveQuizAnswerSerializer(many=True)
