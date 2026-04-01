from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from polling.models import FriendRequest


class FriendViewsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.User = get_user_model()

        self.teacher1 = self.create_user(
            username="teacher1",
            email="teacher1@example.com",
            role=self.User.Role.TEACHER,
            display_name="Teacher One",
        )
        self.teacher2 = self.create_user(
            username="teacher2",
            email="teacher2@example.com",
            role=self.User.Role.TEACHER,
            display_name="Teacher Two",
        )
        self.teacher3 = self.create_user(
            username="teacher3",
            email="teacher3@example.com",
            role=self.User.Role.TEACHER,
            display_name="Teacher Three",
        )
        self.student1 = self.create_user(
            username="student1",
            email="student1@example.com",
            role=self.User.Role.STUDENT,
            display_name="Student One",
        )

    def create_user(self, username, email, role, display_name=""):
        return self.User.objects.create_user(
            username=username,
            email=email,
            password="testpass123",
            role=role,
            display_name=display_name,
        )

    def create_friend_request(self, sender, recipient, status):
        return FriendRequest.objects.create(
            sender=sender,
            recipient=recipient,
            status=status,
        )

    # -----------------------------
    # send_friend_request
    # -----------------------------

    def test_send_friend_request_requires_authentication(self):
        url = reverse("send-friend-request", args=[self.teacher2.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 401)

    def test_send_friend_request_returns_404_for_missing_user(self):
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[999999])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "User not found.")

    def test_send_friend_request_cannot_send_to_self(self):
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[self.teacher1.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "You cannot send a friend request to yourself.",
        )

    def test_send_friend_request_rejects_different_roles(self):
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[self.student1.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "Teachers can only add teachers, and students can only add students.",
        )

    def test_send_friend_request_rejects_existing_pending_request_same_direction(self):
        self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[self.teacher2.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "A pending friend request already exists between these users.",
        )

    def test_send_friend_request_rejects_existing_pending_request_reverse_direction(self):
        self.create_friend_request(
            sender=self.teacher2,
            recipient=self.teacher1,
            status=FriendRequest.Status.PENDING,
        )
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[self.teacher2.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "A pending friend request already exists between these users.",
        )

    def test_send_friend_request_rejects_existing_accepted_request(self):
        self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.ACCEPTED,
        )
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[self.teacher2.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "These users are already friends.",
        )

    def test_send_friend_request_rejects_existing_rejected_request(self):
        self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.REJECTED,
        )
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[self.teacher2.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "A rejected friend request already exists between these users.",
        )

    def test_send_friend_request_creates_pending_request(self):
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("send-friend-request", args=[self.teacher2.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 201)

        body = response.json()
        self.assertEqual(body["message"], "Friend request sent successfully.")
        self.assertEqual(body["status"], FriendRequest.Status.PENDING)
        self.assertEqual(body["sender_id"], self.teacher1.id)
        self.assertEqual(body["recipient_id"], self.teacher2.id)

        friend_request = FriendRequest.objects.get(id=body["request_id"])
        self.assertEqual(friend_request.sender, self.teacher1)
        self.assertEqual(friend_request.recipient, self.teacher2)
        self.assertEqual(friend_request.status, FriendRequest.Status.PENDING)

    # -----------------------------
    # accept_friend_request
    # -----------------------------

    def test_accept_friend_request_requires_authentication(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        url = reverse("accept-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 401)

    def test_accept_friend_request_returns_404_for_missing_request(self):
        self.client.force_authenticate(user=self.teacher2)
        url = reverse("accept-friend-request", args=[999999])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "Friend request not found.")

    def test_accept_friend_request_rejects_non_recipient(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        self.client.force_authenticate(user=self.teacher3)
        url = reverse("accept-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json()["detail"],
            "You are not allowed to accept this friend request.",
        )

    def test_accept_friend_request_rejects_non_pending_request(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.ACCEPTED,
        )
        self.client.force_authenticate(user=self.teacher2)
        url = reverse("accept-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "Only pending friend requests can be accepted.",
        )

    def test_accept_friend_request_accepts_pending_request(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        self.client.force_authenticate(user=self.teacher2)
        url = reverse("accept-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 200)

        friend_request.refresh_from_db()
        self.assertEqual(friend_request.status, FriendRequest.Status.ACCEPTED)

        body = response.json()
        self.assertEqual(body["message"], "Friend request accepted.")
        self.assertEqual(body["request_id"], friend_request.id)
        self.assertEqual(body["status"], FriendRequest.Status.ACCEPTED)

    # -----------------------------
    # reject_friend_request
    # -----------------------------

    def test_reject_friend_request_requires_authentication(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        url = reverse("reject-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 401)

    def test_reject_friend_request_returns_404_for_missing_request(self):
        self.client.force_authenticate(user=self.teacher2)
        url = reverse("reject-friend-request", args=[999999])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "Friend request not found.")

    def test_reject_friend_request_rejects_non_recipient(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        self.client.force_authenticate(user=self.teacher3)
        url = reverse("reject-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json()["detail"],
            "You are not allowed to reject this friend request.",
        )

    def test_reject_friend_request_rejects_non_pending_request(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.REJECTED,
        )
        self.client.force_authenticate(user=self.teacher2)
        url = reverse("reject-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "Only pending friend requests can be rejected.",
        )

    def test_reject_friend_request_rejects_pending_request(self):
        friend_request = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        self.client.force_authenticate(user=self.teacher2)
        url = reverse("reject-friend-request", args=[friend_request.id])

        response = self.client.post(url)

        self.assertEqual(response.status_code, 200)

        friend_request.refresh_from_db()
        self.assertEqual(friend_request.status, FriendRequest.Status.REJECTED)

        body = response.json()
        self.assertEqual(body["message"], "Friend request rejected.")
        self.assertEqual(body["request_id"], friend_request.id)
        self.assertEqual(body["status"], FriendRequest.Status.REJECTED)

    # -----------------------------
    # get_friends
    # -----------------------------

    def test_get_friends_requires_authentication(self):
        url = reverse("friends-list")

        response = self.client.get(url)

        self.assertEqual(response.status_code, 401)

    def test_get_friends_returns_only_accepted_friends(self):
        accepted_outgoing = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.ACCEPTED,
        )
        accepted_incoming = self.create_friend_request(
            sender=self.teacher3,
            recipient=self.teacher1,
            status=FriendRequest.Status.ACCEPTED,
        )
        self.create_friend_request(
            sender=self.teacher1,
            recipient=self.student1,
            status=FriendRequest.Status.PENDING,
        )

        self.client.force_authenticate(user=self.teacher1)
        url = reverse("friends-list")

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        data = response.json()

        returned_ids = {item["id"] for item in data}
        self.assertEqual(returned_ids, {self.teacher2.id, self.teacher3.id})

        returned_usernames = {item["username"] for item in data}
        self.assertEqual(returned_usernames, {"teacher2", "teacher3"})

    # -----------------------------
    # incoming_friend_requests
    # -----------------------------

    def test_incoming_friend_requests_requires_authentication(self):
        url = reverse("incoming-friend-requests")

        response = self.client.get(url)

        self.assertEqual(response.status_code, 401)

    def test_incoming_friend_requests_returns_only_pending_received_requests(self):
        pending_1 = self.create_friend_request(
            sender=self.teacher2,
            recipient=self.teacher1,
            status=FriendRequest.Status.PENDING,
        )
        pending_2 = self.create_friend_request(
            sender=self.teacher3,
            recipient=self.teacher1,
            status=FriendRequest.Status.PENDING,
        )
        self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        self.create_friend_request(
            sender=self.student1,
            recipient=self.teacher1,
            status=FriendRequest.Status.ACCEPTED,
        )

        self.client.force_authenticate(user=self.teacher1)
        url = reverse("incoming-friend-requests")

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        data = response.json()

        returned_ids = {item["id"] for item in data}
        self.assertEqual(returned_ids, {pending_1.id, pending_2.id})

        for item in data:
            self.assertEqual(item["status"], FriendRequest.Status.PENDING)
            self.assertEqual(item["recipient"]["id"], self.teacher1.id)

    # -----------------------------
    # outgoing_friend_requests
    # -----------------------------

    def test_outgoing_friend_requests_requires_authentication(self):
        url = reverse("outgoing-friend-requests")

        response = self.client.get(url)

        self.assertEqual(response.status_code, 401)

    def test_outgoing_friend_requests_returns_only_pending_sent_requests(self):
        pending_1 = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.PENDING,
        )
        pending_2 = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher3,
            status=FriendRequest.Status.PENDING,
        )
        self.create_friend_request(
            sender=self.teacher2,
            recipient=self.teacher1,
            status=FriendRequest.Status.PENDING,
        )
        self.create_friend_request(
            sender=self.teacher1,
            recipient=self.student1,
            status=FriendRequest.Status.ACCEPTED,
        )

        self.client.force_authenticate(user=self.teacher1)
        url = reverse("outgoing-friend-requests")

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        data = response.json()

        returned_ids = {item["id"] for item in data}
        self.assertEqual(returned_ids, {pending_1.id, pending_2.id})

        for item in data:
            self.assertEqual(item["status"], FriendRequest.Status.PENDING)
            self.assertEqual(item["sender"]["id"], self.teacher1.id)

    # -----------------------------
    # remove_friend
    # -----------------------------

    def test_remove_friend_requires_authentication(self):
        url = reverse("remove-friend", args=[self.teacher2.id])

        response = self.client.delete(url)

        self.assertEqual(response.status_code, 401)

    def test_remove_friend_returns_404_for_missing_user(self):
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("remove-friend", args=[999999])

        response = self.client.delete(url)

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "User not found.")

    def test_remove_friend_returns_400_when_users_are_not_friends(self):
        self.client.force_authenticate(user=self.teacher1)
        url = reverse("remove-friend", args=[self.teacher2.id])

        response = self.client.delete(url)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.json()["detail"],
            "You are not friends with this user.",
        )

    def test_remove_friend_deletes_accepted_friendship_sender_to_recipient(self):
        friendship = self.create_friend_request(
            sender=self.teacher1,
            recipient=self.teacher2,
            status=FriendRequest.Status.ACCEPTED,
        )

        self.client.force_authenticate(user=self.teacher1)
        url = reverse("remove-friend", args=[self.teacher2.id])

        response = self.client.delete(url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["message"],
            "Friend removed successfully.",
        )
        self.assertFalse(FriendRequest.objects.filter(id=friendship.id).exists())

    def test_remove_friend_deletes_accepted_friendship_recipient_to_sender(self):
        friendship = self.create_friend_request(
            sender=self.teacher2,
            recipient=self.teacher1,
            status=FriendRequest.Status.ACCEPTED,
        )

        self.client.force_authenticate(user=self.teacher1)
        url = reverse("remove-friend", args=[self.teacher2.id])

        response = self.client.delete(url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["message"],
            "Friend removed successfully.",
        )
        self.assertFalse(FriendRequest.objects.filter(id=friendship.id).exists())