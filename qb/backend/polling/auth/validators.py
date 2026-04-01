import re


def validate_password_strength(password: str) -> None:
    """
    Basic password validation for MVP.
    """
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")

    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must contain an uppercase letter.")

    if not re.search(r"[0-9]", password):
        raise ValueError("Password must contain a number.")


def validate_email_format(email: str) -> None:
    """
    Simple email format validation.
    """
    if "@" not in email:
        raise ValueError("Invalid email address.")