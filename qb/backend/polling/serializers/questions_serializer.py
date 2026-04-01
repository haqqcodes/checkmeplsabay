from rest_framework import serializers

from ..models import (
    MultipleChoiceQuestion,
    PollQuestion,
    TypeAnswerQuestion,
    CodeDragDropQuestion,
    CodeAnalysisQuestion,
    Answer,
    PollAnswer,
)
from .answer_serializer import AnswerSerializer, PollAnswerSerializer


class MultipleChoiceQuestionSerializer(serializers.ModelSerializer):
    quiz = serializers.PrimaryKeyRelatedField(read_only=True)
    answers = AnswerSerializer(many=True)
    question_type = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = MultipleChoiceQuestion
        fields = [
            "id",
            "quiz",
            "question_text",
            "points",
            "min_answers",
            "max_answers",
            "allow_multiple_correct",
            "created_at",
            "updated_at",
            "question_type",
            "answers",
            "difficulty",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_question_type(self, obj):
        return "multiple_choice"

    def validate(self, attrs):
        min_a = attrs.get("min_answers", 2)
        max_a = attrs.get("max_answers", 4)
        answers = attrs.get("answers", [])

        if max_a < min_a:
            raise serializers.ValidationError("max_answers must be >= min_answers.")

        points = attrs.get("points")
        if points is not None and points < 0:
            raise serializers.ValidationError("points cannot be negative.")

        if answers and not any(bool(ans.get("is_correct")) for ans in answers):
            raise serializers.ValidationError(
                "Multiple choice question must have at least one correct answer"
            )

        return attrs

    def create(self, validated_data):
        answers_data = validated_data.pop("answers", [])
        question = MultipleChoiceQuestion.objects.create(**validated_data)

        for ans in answers_data:
            Answer.objects.create(question=question, **ans)

        try:
            question.validate_answers()
        except ValueError as exc:
            raise serializers.ValidationError(str(exc))

        return question


class PollQuestionSerializer(serializers.ModelSerializer):
    quiz = serializers.PrimaryKeyRelatedField(read_only=True)
    answers = PollAnswerSerializer(many=True)
    question_type = serializers.SerializerMethodField(read_only=True)
    total_votes = serializers.SerializerMethodField(read_only=True)
    results = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = PollQuestion
        fields = [
            "id",
            "quiz",
            "question_text",
            "points",
            "show_results_after",
            "allow_anonymous",
            "created_at",
            "updated_at",
            "question_type",
            "total_votes",
            "answers",
            "results",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "total_votes", "results"]

    def get_question_type(self, obj):
        return "poll"

    def get_total_votes(self, obj):
        return sum(answer.response_count for answer in obj.answers.all())

    def get_results(self, obj):
        return obj.get_results()

    def validate(self, attrs):
        # Poll questions do not award points.
        attrs["points"] = 0
        return attrs

    def create(self, validated_data):
        answers_data = validated_data.pop("answers", [])
        question = PollQuestion.objects.create(**validated_data)

        for ans in answers_data:
            PollAnswer.objects.create(question=question, **ans)

        return question


class TypeAnswerQuestionSerializer(serializers.ModelSerializer):
    quiz = serializers.PrimaryKeyRelatedField(read_only=True)
    question_type = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = TypeAnswerQuestion
        fields = [
            "id",
            "quiz",
            "question_text",
            "points",
            "correct_answers",
            "case_sensitive",
            "allow_partial_match",
            "max_length",
            "created_at",
            "updated_at",
            "question_type",
            "difficulty",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_question_type(self, obj):
        return "type_answer"

    def validate_points(self, value):
        if value < 0:
            raise serializers.ValidationError("points cannot be negative.")
        return value


class CodeDragDropQuestionSerializer(serializers.ModelSerializer):
    quiz = serializers.PrimaryKeyRelatedField(read_only=True)
    question_type = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = CodeDragDropQuestion
        fields = [
            "id",
            "quiz",
            "question_text",
            "points",
            "language",
            "code_blocks",
            "correct_order",
            "created_at",
            "updated_at",
            "question_type",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_question_type(self, obj):
        return "code_drag_drop"

    def validate(self, attrs):
        code_blocks = attrs.get("code_blocks", [])
        correct_order = attrs.get("correct_order", [])
        points = attrs.get("points")

        if not isinstance(code_blocks, list) or not code_blocks:
            raise serializers.ValidationError("code_blocks must be a non-empty list.")
        if not isinstance(correct_order, list) or not correct_order:
            raise serializers.ValidationError("correct_order must be a non-empty list.")
        if points is not None and points < 0:
            raise serializers.ValidationError("points cannot be negative.")

        # Normalize whitespace/casting so validation mirrors runtime checking.
        normalized_blocks = [str(item).strip() for item in code_blocks]
        normalized_correct = [str(item).strip() for item in correct_order]

        if len(normalized_blocks) != len(normalized_correct):
            raise serializers.ValidationError(
                "code_blocks and correct_order must have the same length."
            )
        if sorted(normalized_blocks) != sorted(normalized_correct):
            raise serializers.ValidationError(
                "correct_order must contain the same blocks as code_blocks."
            )
        return attrs


class CodeAnalysisQuestionSerializer(serializers.ModelSerializer):
    quiz = serializers.PrimaryKeyRelatedField(read_only=True)
    answers = AnswerSerializer(many=True)
    question_type = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = CodeAnalysisQuestion
        fields = [
            "id",
            "quiz",
            "question_text",
            "points",
            "difficulty",
            "language",
            "analysis_type",
            "code_snippet",
            "created_at",
            "updated_at",
            "question_type",
            "answers",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_question_type(self, obj):
        return "code_analysis"

    def validate(self, attrs):
        answers = attrs.get("answers", [])
        points = attrs.get("points")

        if points is not None and points < 0:
            raise serializers.ValidationError("points cannot be negative.")

        if answers and not any(bool(ans.get("is_correct")) for ans in answers):
            raise serializers.ValidationError(
                "Multiple choice question must have at least one correct answer"
            )

        return attrs

    def create(self, validated_data):
        answers_data = validated_data.pop("answers", [])
        question = CodeAnalysisQuestion.objects.create(**validated_data)

        for ans in answers_data:
            Answer.objects.create(question=question, **ans)

        try:
            question.validate_answers()
        except ValueError as exc:
            raise serializers.ValidationError(str(exc))

        return question


class QuestionPolySerializer(serializers.Serializer):
    """Handles different question types dynamically."""

    def to_representation(self, instance):
        # Keep dispatch explicit so API output stays stable per question subtype.
        if isinstance(instance, CodeAnalysisQuestion):
            return CodeAnalysisQuestionSerializer(instance, context=self.context).data
        if isinstance(instance, MultipleChoiceQuestion):
            return MultipleChoiceQuestionSerializer(instance, context=self.context).data
        if isinstance(instance, PollQuestion):
            return PollQuestionSerializer(instance, context=self.context).data
        if isinstance(instance, TypeAnswerQuestion):
            return TypeAnswerQuestionSerializer(instance, context=self.context).data
        if isinstance(instance, CodeDragDropQuestion):
            return CodeDragDropQuestionSerializer(instance, context=self.context).data
        return super().to_representation(instance)
