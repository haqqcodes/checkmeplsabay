from django.utils import timezone
from django.db import models
from ..models import User, Quiz

class Game(models.Model):
    """
    Represents a live game session of a quiz.
    Each time someone hosts a quiz, a new Game is created.
    """
    STATUS_CHOICES = [
        ('waiting', 'Waiting for players'),
        ('active', 'Game in progress'),
        ('finished', 'Game finished'),
    ]
    
    pin = models.CharField(
        max_length=6, 
        unique=True, 
        db_index=True,
        help_text="6-digit PIN players use to join"
    )
    quiz = models.ForeignKey(
        Quiz, 
        on_delete=models.CASCADE,
        related_name='game_sessions'
    )
    host = models.ForeignKey(
        User, 
        on_delete=models.CASCADE,
        related_name='hosted_games'
    )
    status = models.CharField(
        max_length=20, 
        choices=STATUS_CHOICES,
        default='waiting'
    )
    current_question_index = models.IntegerField(default=0)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    score = models.IntegerField(default=0)

    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Game {self.pin} - {self.quiz.title}"