from django.db import transaction
from rest_framework import serializers

from ..models import CodeAnalysisQuestion, Quiz, Tag
from .questions_serializer import (
    CodeAnalysisQuestionSerializer,
    CodeDragDropQuestionSerializer,
    MultipleChoiceQuestionSerializer,
    PollQuestionSerializer,
    QuestionPolySerializer,
    TypeAnswerQuestionSerializer,
)


class QuizSerializer(serializers.ModelSerializer):
    """Main Quiz serializer with nested questions and answers."""

    questions = serializers.SerializerMethodField(read_only=True)
    questions_payload = serializers.ListField(write_only=True, required=False)
    creator_username = serializers.CharField(source="creator.username", read_only=True)
    question_count = serializers.SerializerMethodField(read_only=True)
    tags = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        write_only=True,
    )
    available_tags = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Quiz
        fields = [
            "id",
            "title",
            "description",
            "creator",
            "creator_username",
            "time_limit_per_question",
            "is_public",
            "created_at",
            "updated_at",
            "total_plays",
            "question_count",
            "tags",
            "available_tags",
            "questions",
            "recommended_score",
            "questions_payload",
            "rating"
        ]
        read_only_fields = ["id", "creator", "created_at", "updated_at", "total_plays"]

    def get_questions(self, obj):
        mc_questions = list(
            obj.multiplechoicequestion_questions.exclude(codeanalysisquestion__isnull=False)
        )
        poll_questions = list(obj.pollquestion_questions.all())
        type_questions = list(obj.typeanswerquestion_questions.all())
        code_drag_drop_questions = list(obj.codedragdropquestion_questions.all())
        code_analysis_questions = list(CodeAnalysisQuestion.objects.filter(quiz=obj))

        # Keep deterministic ordering by question type.
        all_questions = (
            mc_questions
            + poll_questions
            + type_questions
            + code_drag_drop_questions
            + code_analysis_questions
        )

        return QuestionPolySerializer(all_questions, many=True, context=self.context).data

    def get_question_count(self, obj):
        plain_mcq_count = obj.multiplechoicequestion_questions.exclude(
            codeanalysisquestion__isnull=False
        ).count()

        return (
            plain_mcq_count
            + obj.pollquestion_questions.count()
            + obj.typeanswerquestion_questions.count()
            + obj.codedragdropquestion_questions.count()
            + CodeAnalysisQuestion.objects.filter(quiz=obj).count()
        )

    def validate(self, attrs):
        questions_data = attrs.get("questions_payload", None)

        # Creating a quiz must include at least one question.
        if self.instance is None:
            if not isinstance(questions_data, list) or len(questions_data) == 0:
                raise serializers.ValidationError(
                    {"questions_payload": "At least one question is required."}
                )

        # Updating with an explicitly empty questions list is not allowed.
        if self.instance is not None and questions_data is not None and len(questions_data) == 0:
            raise serializers.ValidationError(
                {"questions_payload": "At least one question is required."}
            )

        return attrs

    def _create_questions(self, quiz, questions_data):
        for q in questions_data:
            qtype = q.get("question_type")
            if not qtype:
                raise serializers.ValidationError("Each question must include question_type.")

            base_kwargs = {**q, "quiz": quiz}
            base_kwargs.pop("question_type", None)

            if qtype == "multiple_choice":
                ser = MultipleChoiceQuestionSerializer(data=base_kwargs, context=self.context)
            elif qtype == "poll":
                ser = PollQuestionSerializer(data=base_kwargs, context=self.context)
            elif qtype == "type_answer":
                ser = TypeAnswerQuestionSerializer(data=base_kwargs, context=self.context)
            elif qtype == "code_drag_drop":
                ser = CodeDragDropQuestionSerializer(data=base_kwargs, context=self.context)
            elif qtype == "code_analysis":
                ser = CodeAnalysisQuestionSerializer(data=base_kwargs, context=self.context)
            else:
                raise serializers.ValidationError(f"Unsupported question_type: {qtype}")

            ser.is_valid(raise_exception=True)
            ser.save(quiz=quiz)

    def create(self, validated_data):
        questions_data = validated_data.pop("questions_payload", [])
        tag_names = validated_data.pop("tags", [])

        with transaction.atomic():
            quiz = Quiz.objects.create(**validated_data)

            if tag_names:
                tags = []
                for name in tag_names:
                    tag, _ = Tag.objects.get_or_create(name=name.strip().lower())
                    tags.append(tag)
                quiz.tags.set(tags)

            if questions_data:
                self._create_questions(quiz, questions_data)

        return quiz

    def update(self, instance, validated_data):
        questions_data = validated_data.pop("questions_payload", None)
        tag_names = validated_data.pop("tags", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        with transaction.atomic():
            instance.save()

            if tag_names is not None:
                tags = []
                for name in tag_names:
                    # Match create() normalization to keep tag identity consistent.
                    tag, _ = Tag.objects.get_or_create(name=name.strip().lower())
                    tags.append(tag)
                instance.tags.set(tags)

            if questions_data is not None:
                # Delete existing questions.
                instance.multiplechoicequestion_questions.exclude(
                    codeanalysisquestion__isnull=False
                ).delete()
                instance.pollquestion_questions.all().delete()
                instance.typeanswerquestion_questions.all().delete()
                instance.codedragdropquestion_questions.all().delete()
                CodeAnalysisQuestion.objects.filter(quiz=instance).delete()

                self._create_questions(instance, questions_data)

        return instance

    def get_available_tags(self, obj):
        return [tag.name for tag in Tag.objects.all()]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["tags"] = [tag.name for tag in instance.tags.all()]
        return data
