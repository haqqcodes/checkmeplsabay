from django.contrib.auth.hashers import check_password
from polling.models import User


def verify_user_password(user: User, raw_password: str) -> bool:
    """
    Wrapper around Django password checking.
    """
    return check_password(raw_password, user.password)


def normalize_email(email: str) -> str:
    """
    Normalize email for consistent lookup.
    """
    return email.strip().lower()