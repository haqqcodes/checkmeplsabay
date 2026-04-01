from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from polling.models import Quiz, Game, Participant, FriendRequest


class Command(BaseCommand):
    help = "Remove all seeded data"

    @transaction.atomic
    def handle(self, *args, **options):
        User = get_user_model()

        seeded_users = User.objects.filter(username__startswith="seed_")
        seeded_quizzes = Quiz.objects.filter(creator__in=seeded_users)
        seeded_games = Game.objects.filter(host__in=seeded_users)
        seeded_participants = Participant.objects.filter(user__in=seeded_users)
        seeded_friend_requests = FriendRequest.objects.filter(sender__in=seeded_users)

        deleted_participants_count, _ = seeded_participants.delete()
        deleted_games_count, _ = seeded_games.delete()
        deleted_quizzes_count, _ = seeded_quizzes.delete()
        deleted_friends_count, _ = seeded_friend_requests.delete()

        user_count = seeded_users.count()
        seeded_users.delete()

        self.stdout.write(self.style.SUCCESS(f"Deleted {deleted_participants_count} seeded participants."))
        self.stdout.write(self.style.SUCCESS(f"Deleted {deleted_games_count} seeded games."))
        self.stdout.write(self.style.SUCCESS(f"Deleted {deleted_quizzes_count} seeded quizzes (and cascaded dependents)."))
        self.stdout.write(self.style.SUCCESS(f"Deleted {deleted_friends_count} seeded friend requests."))
        self.stdout.write(self.style.SUCCESS(f"Deleted {user_count} seeded users."))