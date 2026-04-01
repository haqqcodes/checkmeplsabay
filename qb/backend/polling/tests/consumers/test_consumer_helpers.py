from django.test import TestCase
from unittest.mock import patch, MagicMock
from polling.consumers.consumer_helpers import get_query_param, fetch_question

class TestConsumerHelpers(TestCase):
    def test_get_query_param_success(self):
        scope = {"query_string": b"uid=42&token=abc123"}
        self.assertEqual(get_query_param(scope, "uid"), "42")
        self.assertEqual(get_query_param(scope, "token"), "abc123")

    def test_get_query_param_missing(self):
        scope = {"query_string": b"uid=42"}
        self.assertIsNone(get_query_param(scope, "token"))
        self.assertIsNone(get_query_param({"query_string": b""}, "uid"))

    @patch('polling.consumers.consumer_helpers.Game')
    @patch('polling.consumers.consumer_helpers.QuestionPolySerializer')
    def test_fetch_question_multiple_choice(self, mock_serializer, mock_game_model):
        mock_game = MagicMock()
        mock_game_model.objects.get.return_value = mock_game
        
        mock_game.quiz.multiplechoicequestion_questions.exclude.return_value = [MagicMock()]
        mock_game.quiz.pollquestion_questions.all.return_value = []
        mock_game.quiz.typeanswerquestion_questions.all.return_value = []
        mock_game.quiz.codedragdropquestion_questions.all.return_value = []
        
        with patch('polling.consumers.consumer_helpers.CodeAnalysisQuestion.objects.filter', return_value=[]):
            mock_serializer.return_value.data = {
                "question_type": "multiple_choice",
                "answers": [{"id": "1", "is_correct": True}, {"id": "2", "is_correct": False}]
            }

            data, correct_answer = fetch_question("123456", 0)

            self.assertEqual(correct_answer, ["1"])
            self.assertEqual(data["correct_answer_count"], 1)
            self.assertEqual(len(data["answers"]), 2)
            self.assertNotIn("is_correct", data["answers"][0])

    @patch('polling.consumers.consumer_helpers.Game')
    @patch('polling.consumers.consumer_helpers.QuestionPolySerializer')
    def test_fetch_question_other_types(self, mock_serializer, mock_game_model):
        mock_game = MagicMock()
        mock_game_model.objects.get.return_value = mock_game
        
        mock_game.quiz.multiplechoicequestion_questions.exclude.return_value = [MagicMock()]
        mock_game.quiz.pollquestion_questions.all.return_value = [MagicMock()]
        mock_game.quiz.typeanswerquestion_questions.all.return_value = [MagicMock()]
        mock_game.quiz.codedragdropquestion_questions.all.return_value = [MagicMock()]
        
        with patch('polling.consumers.consumer_helpers.CodeAnalysisQuestion.objects.filter', return_value=[MagicMock()]):
            
            # Index 1 = Poll Question
            mock_serializer.return_value.data = {"question_type": "poll", "answers": []}
            data, correct = fetch_question("123", 1)
            self.assertEqual(data["question_type"], "poll")
            self.assertEqual(correct, []) # Polls return an empty array

            # Index 2 = Type Answer
            mock_serializer.return_value.data = {
                "question_type": "type_answer", 
                "answers": [{"answer_text": "hello", "text": "hello", "is_correct": True}]
            }
            data, correct = fetch_question("123", 2)
            self.assertIsNone(correct)

            # Index 3 = Code Drag Drop
            mock_serializer.return_value.data = {
                "question_type": "code_drag_drop", 
                "answers": [{"answer_text": "line1", "text": "line1", "order": 1}, {"answer_text": "line2", "text": "line2", "order": 2}]
            }
            data, correct = fetch_question("123", 3)
            # The codebase naturally returns None for Code Drag Drop questions here too!
            self.assertIsNone(correct)

            # Index 4 = Code Analysis
            mock_serializer.return_value.data = {
                "question_type": "code_analysis", 
                "answers": [{"id": "10", "is_correct": True}]
            }
            data, correct = fetch_question("123", 4)
            self.assertEqual(correct, ["10"])
            
            with self.assertRaises(IndexError):
                fetch_question("123", 99)