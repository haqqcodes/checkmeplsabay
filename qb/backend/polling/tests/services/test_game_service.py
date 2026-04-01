from unittest import TestCase
from unittest.mock import patch, MagicMock

from polling.services.game_service import generate_unique_pin, get_or_create_participant


class TestGameService(TestCase):

    @patch("polling.services.game_service.Game.objects.filter")
    def test_pin_generated_first_try(self, mock_filter):
        mock_filter.return_value.exists.return_value = False

        pin = generate_unique_pin()

        self.assertEqual(len(pin), 6)
        self.assertTrue(pin.isdigit())
        mock_filter.assert_called_once()

    @patch("polling.services.game_service.Game.objects.filter")
    @patch("polling.services.game_service.random.choices")
    def test_pin_collision_retry(self, mock_choices, mock_filter):
        mock_choices.side_effect = [["1"] * 6, ["9"] * 6]
        mock_filter.return_value.exists.side_effect = [True, False]

        pin = generate_unique_pin()

        self.assertEqual(pin, "999999")
        self.assertEqual(mock_filter.call_count, 2)
        self.assertEqual(mock_choices.call_count, 2)

    @patch("polling.services.game_service.Participant.objects.update_or_create")
    def test_participant_authenticated_user(self, mock_update_or_create):
        mock_user = MagicMock()
        mock_user.is_authenticated = True
        mock_game = MagicMock()
        mock_update_or_create.return_value = (MagicMock(), True)

        get_or_create_participant(mock_user, {}, mock_game, "TestName")

        mock_update_or_create.assert_called_once_with(
            game=mock_game,
            user=mock_user,
            defaults={"display_name": "TestName", "is_active": True}
        )

    @patch("polling.services.game_service.Participant.objects.update_or_create")
    def test_participant_guest_token(self, mock_update_or_create):
        mock_user = MagicMock()
        mock_user.is_authenticated = False
        mock_game = MagicMock()
        mock_update_or_create.return_value = (MagicMock(), True)

        get_or_create_participant(mock_user, {"guest_token": "abc-123"}, mock_game, "Guest")

        mock_update_or_create.assert_called_once_with(
            game=mock_game,
            guest_token="abc-123",
            defaults={"display_name": "Guest", "is_active": True}
        )
