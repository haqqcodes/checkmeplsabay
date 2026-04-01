from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from ..models import User
from django.conf import settings
from django.utils.timezone import now
from .tag import Tag

import random



class Quiz(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    creator = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='created_quizzes')
    
    tags = models.ManyToManyField(Tag, blank=True, related_name="quizzes")

    time_limit_per_question = models.IntegerField(
        default=20,
        validators=[MinValueValidator(5), MaxValueValidator(300)]
    )

    is_public = models.BooleanField(default=True) ## Can anyone use the quiz
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    total_plays = models.IntegerField(default=0)

    rating = models.IntegerField(default=0)
        
    @property
    def recommended_score(self):
        # Mix score with recency so newer quizzes appear without ignoring rating.
        td = now() - self.created_at
        hours_since_upload = td.total_seconds() / 3600
        decay_factor = 0.1
        return self.rating + max(0, 168 - hours_since_upload) * decay_factor #168 hours for full refresh

    # Toggle-style voting where repeated vote retracts, and opposite vote flips.
    def upvote(self, user):
        if self.has_been_downvoted(user):
            self.retract_vote(user, False)
        elif self.has_been_upvoted(user):
            self.retract_vote(user, True)
            return
        user.upvoted_quizzes.add(self)
        self.rating += 1
        self.save()


    def downvote(self, user):
        if self.has_been_upvoted(user):
            self.retract_vote(user, True)
        elif self.has_been_downvoted(user):
            self.retract_vote(user, False)
            return
        user.downvoted_quizzes.add(self)
        self.rating -= 1
        self.save()

    def has_been_upvoted(self, user):
        return self in user.upvoted_quizzes.all()

    def has_been_downvoted(self, user):
        return self in user.downvoted_quizzes.all()

    def retract_vote(self, user, is_upvote):
        if is_upvote:
            self.upvoted_user_set.remove(user)
            self.rating -= 1
        else:
            self.downvoted_user_set.remove(user)
            self.rating += 1
        self.save()
        
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return self.title
