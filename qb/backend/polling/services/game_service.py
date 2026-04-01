import random
import string
from polling.models import Game, Participant


def generate_unique_pin():
    while True:
        pin = ''.join(random.choices(string.digits, k=6))
        if not Game.objects.filter(pin=pin).exists():
            return pin


def get_or_create_participant(request_user, request_data, game, name):
    if request_user.is_authenticated:
        participant, _ = Participant.objects.update_or_create(
            game=game,
            user=request_user,
            defaults={"display_name": name, "is_active": True}
        )
        return participant

    guest_token = request_data.get("guest_token")
    if guest_token:
        participant, _ = Participant.objects.update_or_create(
            game=game,
            guest_token=guest_token,
            defaults={"display_name": name, "is_active": True}
        )
        return participant

    return Participant.objects.create(game=game, display_name=name, is_active=True)