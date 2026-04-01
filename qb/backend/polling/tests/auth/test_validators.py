from django.test import TestCase
from polling.auth.validators import validate_password_strength, validate_email_format


class AuthValidatorsTest(TestCase):
    def test_valid_password_passes(self):
        validate_password_strength("StrongPass1")

    def test_password_too_short(self):
        with self.assertRaises(ValueError):
            validate_password_strength("S1a")

    def test_password_missing_uppercase(self):
        with self.assertRaises(ValueError):
            validate_password_strength("weakpass1")

    def test_password_missing_number(self):
        with self.assertRaises(ValueError):
            validate_password_strength("Weakpass")

    def test_valid_email_passes(self):
        validate_email_format("test@example.com")

    def test_invalid_email_fails(self):
        with self.assertRaises(ValueError):
            validate_email_format("invalid-email")

    def test_password_exact_min_length_passes(self):
        validate_password_strength("Abcdefg1")
