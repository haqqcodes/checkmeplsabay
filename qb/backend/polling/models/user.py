from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models import Q


class User(AbstractUser):
    class Role(models.TextChoices):
        TEACHER = "TEACHER", "Teacher"
        STUDENT = "STUDENT", "Student"

    email = models.EmailField(unique=True)

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.STUDENT,
        db_index=True,
    )

    display_name = models.CharField(max_length=40, blank=True)
    profile_picture = models.ImageField(upload_to="profile_pics/", null=True, blank=True)

    upvoted_quizzes = models.ManyToManyField('Quiz', related_name='upvoted_user_set')
    downvoted_quizzes = models.ManyToManyField('Quiz', related_name='downvoted_user_set')

    @property
    def friends(self):
        from polling.models import FriendRequest
        return User.objects.filter(
            Q(sent_friend_requests__recipient=self, sent_friend_requests__status=FriendRequest.Status.ACCEPTED) |
            Q(received_friend_requests__sender=self, received_friend_requests__status=FriendRequest.Status.ACCEPTED)
        ).distinct()
        
    @property
    def incoming_requests(self):
        from polling.models import FriendRequest
        return self.received_friend_requests.filter(
            status=FriendRequest.Status.PENDING
        )

    @property
    def outgoing_requests(self):
        from polling.models import FriendRequest
        return self.sent_friend_requests.filter(
            status=FriendRequest.Status.PENDING
        )

    def get_friends_quizzes(self):
        from polling.models import Quiz
        friend_ids = self.friends.values_list('id', flat=True)

        return Quiz.objects.filter(
            game_sessions__participants__user_id__in=friend_ids
        ).distinct()

    def __str__(self) -> str:
        return self.display_name or self.username