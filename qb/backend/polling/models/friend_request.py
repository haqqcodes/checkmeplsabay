from django.db import models
from django.conf import settings

class FriendRequest(models.Model):
    
    class Status(models.TextChoices):
        PENDING = "PEN", "Pending"
        ACCEPTED = "ACC", "Accepted"
        REJECTED = "REJ", "Rejected"        
    
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete = models.CASCADE,
        related_name = "sent_friend_requests"
    )
    
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete = models.CASCADE,
        related_name = "received_friend_requests"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    updated_at = models.DateTimeField(auto_now=True)
        
    status = models.CharField(max_length = 3, choices = Status.choices, default = Status.PENDING)
    
    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["sender", "recipient"],
                name="unique_friend_request"
            )
        ]

    
    