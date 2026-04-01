from django.contrib.auth import get_user_model
from django.db import transaction

from .validators import validate_password_strength, validate_email_format
from .exceptions import (
    InvalidCredentialsError,
    UserAlreadyExistsError,
)
from .utils import normalize_email, verify_user_password

User = get_user_model()


class AuthService:
    """
    Service layer responsible for authentication logic.

    Keeps views thin and moves business logic out of serializers.
    """

    @staticmethod
    @transaction.atomic
    def register_user(email: str, username: str, password: str, **extra_fields):
        email = normalize_email(email)

        validate_email_format(email)
        validate_password_strength(password)

        if User.objects.filter(email=email).exists():
            raise UserAlreadyExistsError("User already exists.")

        user = User(
            email=email,
            username=username,
            **extra_fields,
        )
        user.set_password(password)
        user.save()

        return user

    @staticmethod
    def authenticate_user(email: str, password: str):
        email = normalize_email(email)

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise InvalidCredentialsError("Invalid credentials.")

        if not verify_user_password(user, password):
            raise InvalidCredentialsError("Invalid credentials.")

        return user