"""
Custom authentication-related exceptions.
"""


class AuthError(Exception):
    """Base authentication error."""
    pass


class InvalidCredentialsError(AuthError):
    """Raised when login credentials are invalid."""
    pass


class UserAlreadyExistsError(AuthError):
    """Raised when attempting to register an existing user."""
    pass