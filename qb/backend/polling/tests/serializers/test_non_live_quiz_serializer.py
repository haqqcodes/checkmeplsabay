from django.test import SimpleTestCase

from polling.serializers.non_live_quiz_serializer import SubmitNonLiveQuizAttemptSerializer


class NonLiveQuizSerializerTests(SimpleTestCase):
    def test_submit_serializer_accepts_supported_answer_shapes(self):
        serializer = SubmitNonLiveQuizAttemptSerializer(
            data={
                "answers": [
                    {"question_type": "multiple_choice", "question_id": 1, "answer": [10]},
                    {"question_type": "poll", "question_id": 2, "answer": "20"},
                    {"question_type": "type_answer", "question_id": 3, "answer": "hello"},
                    {"question_type": "code_drag_drop", "question_id": 4, "answer": ["a", "b"]},
                    {"question_type": "code_analysis", "question_id": 5, "answer": 50},
                ]
            }
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(len(serializer.validated_data["answers"]), 5)

    def test_submit_serializer_rejects_unsupported_question_type(self):
        serializer = SubmitNonLiveQuizAttemptSerializer(
            data={"answers": [{"question_type": "essay", "question_id": 1, "answer": "x"}]}
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("question_type", serializer.errors["answers"][0])

    def test_submit_serializer_rejects_non_positive_question_id(self):
        serializer = SubmitNonLiveQuizAttemptSerializer(
            data={"answers": [{"question_type": "poll", "question_id": 0, "answer": 1}]}
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("question_id", serializer.errors["answers"][0])

    def test_submit_serializer_rejects_invalid_code_drag_drop_answer_shape(self):
        serializer = SubmitNonLiveQuizAttemptSerializer(
            data={
                "answers": [
                    {"question_type": "code_drag_drop", "question_id": 4, "answer": {"bad": "shape"}}
                ]
            }
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("answer", serializer.errors["answers"][0])

    def test_submit_serializer_rejects_invalid_choice_answer_shape(self):
        serializer = SubmitNonLiveQuizAttemptSerializer(
            data={"answers": [{"question_type": "code_analysis", "question_id": 9, "answer": {"bad": "shape"}}]}
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("answer", serializer.errors["answers"][0])

    def test_submit_serializer_allows_missing_or_null_answers(self):
        serializer = SubmitNonLiveQuizAttemptSerializer(
            data={
                "answers": [
                    {"question_type": "type_answer", "question_id": 2},
                    {"question_type": "multiple_choice", "question_id": 3, "answer": None},
                ]
            }
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
