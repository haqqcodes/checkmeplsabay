from django.db import models
from . import BaseQuestion, MultipleChoiceQuestion, PollQuestion, TypeAnswerQuestion
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone

class Answer(models.Model):
    question = models.ForeignKey(
        MultipleChoiceQuestion, 
        on_delete=models.CASCADE, 
        related_name='answers'
    )
    answer_text = models.CharField(max_length=200)
    is_correct = models.BooleanField(default=False)
    order = models.IntegerField(default=0)
       
    def __str__(self):
        return f"{self.answer_text}"


class PollAnswer(models.Model):
    question = models.ForeignKey(
        PollQuestion,
        on_delete=models.CASCADE, 
        related_name='answers'
    )
    answer_text = models.CharField(max_length=200)
    order = models.IntegerField(default=0)
    response_count = models.IntegerField(default=0)
    
    def __str__(self):
        return f"{self.answer_text} ({self.response_count} votes)"


