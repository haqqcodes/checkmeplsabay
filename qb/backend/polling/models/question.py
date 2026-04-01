from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone




class BaseQuestion(models.Model):
    """
    Abstract base class for all question types
    This won't create its own table - just provides common fields
    """
    quiz = models.ForeignKey('Quiz', on_delete=models.CASCADE, related_name='%(class)s_questions')
    question_text = models.TextField()
    
    points = models.IntegerField(default=1000, validators=[MinValueValidator(0)])

    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    
    DIFFICULTY_CHOICES = [
    ("easy", "Easy"),
    ("medium", "Medium"),
    ("hard", "Hard"),
    ]

    difficulty = models.CharField(
        max_length=10,
        choices=DIFFICULTY_CHOICES,
        default="medium",
    )

    class Meta:
        abstract = True 
    
    
    def __str__(self):
        return f"{self.quiz.title} - Q: {self.question_text[:50]}"
    
    def get_question_type(self):
        return self.__class__.__name__


class MultipleChoiceQuestion(BaseQuestion):
    min_answers = models.IntegerField(default=2, validators=[MinValueValidator(2)])
    max_answers = models.IntegerField(default=4)
    allow_multiple_correct = models.BooleanField(default=False, help_text="Allow selecting multiple correct answers")

    
    def validate_answers(self):
        """Ensure at least one correct answer exists"""
        correct_count = self.answers.filter(is_correct=True).count()
        if correct_count == 0:
            raise ValueError("Multiple choice question must have at least one correct answer")
        return True



class PollQuestion(BaseQuestion):
    show_results_after = models.BooleanField(
        default=True, 
        help_text="Show poll results immediately after answering"
    )
    allow_anonymous = models.BooleanField(default=True)
    

    
    def get_results(self):
        """Get poll results as percentages"""
        total_responses = self.answers.aggregate(
            total=models.Sum('response_count')
        )['total'] or 0
        
        results = []
        for answer in self.answers.all():
            percentage = (answer.response_count / total_responses * 100) if total_responses > 0 else 0
            results.append({
                'answer': answer.answer_text,
                'count': answer.response_count,
                'percentage': round(percentage, 1)
            })
        return results


class TypeAnswerQuestion(BaseQuestion):
    correct_answers = models.JSONField(
        help_text="List of acceptable answers",
        default=list
    )
    case_sensitive = models.BooleanField(default=False)
    allow_partial_match = models.BooleanField(
        default=False, 
        help_text="Accept answers that contain the correct answer"
    )
    max_length = models.IntegerField(default=200, validators=[MaxValueValidator(500)])
    
    
    def check_answer(self, user_answer):
        """Check if typed answer matches any correct answer"""
        if not self.case_sensitive:
            user_answer = user_answer.lower()
            correct_answers = [ans.lower() for ans in self.correct_answers]
        else:
            correct_answers = self.correct_answers

        if self.allow_partial_match:
            return any(correct in user_answer for correct in correct_answers)
        else:
            return user_answer in correct_answers


class CodeDragDropQuestion(BaseQuestion):
    language = models.CharField(max_length=40, default="python")
    code_blocks = models.JSONField(
        default=list,
        help_text="Code blocks shown to students for drag-and-drop ordering.",
    )
    correct_order = models.JSONField(
        default=list,
        help_text="Correct ordered list of code blocks.",
    )

    def check_answer(self, submitted_blocks):
        if not isinstance(submitted_blocks, list):
            return False
        submitted = [str(block).strip() for block in submitted_blocks]
        correct = [str(block).strip() for block in self.correct_order]
        return submitted == correct


class CodeAnalysisQuestion(MultipleChoiceQuestion):
    LANGUAGE_CHOICES = [
        ("python", "Python"),
        ("java", "Java"),
    ]

    ANALYSIS_TYPE_CHOICES = [
        ("output", "Output Prediction"),
        ("bug", "Bug Detection"),
        ("complexity", "Complexity Estimation"),
    ]

    language = models.CharField(
        max_length=20,
        choices=LANGUAGE_CHOICES,
        default="python",
    )

    analysis_type = models.CharField(
        max_length=20,
        choices=ANALYSIS_TYPE_CHOICES,
        default="output",
    )

    code_snippet = models.TextField()
    
