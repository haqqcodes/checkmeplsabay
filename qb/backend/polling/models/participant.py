import secrets
from django.conf import settings
from django.db import models
from django.utils import timezone
from polling.models import Quiz, Game
from django.db.models import Q

class Participant(models.Model):

    game = models.ForeignKey(Game, on_delete=models.CASCADE, related_name="participants")

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="sessions", 
    )

    display_name = models.CharField(max_length=40)

    guest_token = models.CharField(max_length=64, blank=True, null=True,default=None, db_index=True)

    score = models.IntegerField(default=0)
    joined_at = models.DateTimeField(auto_now_add=True)

    is_active = models.BooleanField(default=True) 
    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["game", "user"],
                name="uniq_participant_per_quiz_user",
                condition=Q(user__isnull=False),
            ),
            models.UniqueConstraint(
                fields=["game", "guest_token"],
                name="uniq_participant_per_quiz_guesttoken",
                condition=Q(guest_token__isnull=False),
            ),
            models.CheckConstraint(
                name="guest_token_null_user",
                condition=(
                    Q(user__isnull=True,  guest_token__isnull=False) |
                    Q(user__isnull=False, guest_token__isnull=True))
            )
            ]
        

    def save(self, *args, **kwargs):
        if self.user is None and not self.guest_token:
            self.guest_token = secrets.token_urlsafe(32)  # ~43 chars, fits in 64
        super().save(*args, **kwargs)

    @property
    def is_guest(self) -> bool:
        return self.user_id is None

    def touch(self):
        self.last_seen = timezone.now()
        self.save(update_fields=["last_seen"])

    def __str__(self):
        return f"{self.display_name} in {self.game.pin}"
