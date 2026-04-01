from django.conf import settings
from django.db import models


class QuizAttempt(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="quiz_attempts",
    )
    quiz = models.ForeignKey(
        "Quiz",
        on_delete=models.CASCADE,
        related_name="attempts",
    )
    score = models.FloatField(default=0)
    earned_points = models.IntegerField(default=0)
    max_points = models.IntegerField(default=0)
    responses = models.JSONField(default=list, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-completed_at"]

    def __str__(self):
        return f"{self.user_id} -> {self.quiz_id} ({self.score:.2f}%)"
