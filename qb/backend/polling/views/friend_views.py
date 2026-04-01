from django.db.models import Q

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from polling.models import FriendRequest, User
from polling.serializers import FriendRequestSerializer, UserSerializer



@api_view(["POST"])
@permission_classes([IsAuthenticated])
def send_friend_request(request, user_id):
    sender = request.user

    try:
        recipient = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({"detail": "User not found."}, status=404)

    if sender == recipient:
        return Response(
            {"detail": "You cannot send a friend request to yourself."},
            status=400,
        )

    if sender.role != recipient.role:
        return Response(
            {"detail": "Teachers can only add teachers, and students can only add students."},
            status=400,
        )

    existing = FriendRequest.objects.filter(
        Q(sender=sender, recipient=recipient) |
        Q(sender=recipient, recipient=sender)
    ).first()

    if existing:
        if existing.status == FriendRequest.Status.PENDING:
            return Response(
                {"detail": "A pending friend request already exists between these users."},
                status=400,
            )
        if existing.status == FriendRequest.Status.ACCEPTED:
            return Response(
                {"detail": "These users are already friends."},
                status=400,
            )
        if existing.status == FriendRequest.Status.REJECTED:
            return Response(
                {"detail": "A rejected friend request already exists between these users."},
                status=400,
            )

    friend_request = FriendRequest.objects.create(
        sender=sender,
        recipient=recipient,
        status=FriendRequest.Status.PENDING,
    )

    return Response(
        {
            "message": "Friend request sent successfully.",
            "request_id": friend_request.id,
            "status": friend_request.status,
            "sender_id": friend_request.sender.id,
            "recipient_id": friend_request.recipient.id,
        },
        status=201,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def accept_friend_request(request, request_id):
    user = request.user

    try:
        friend_request = FriendRequest.objects.get(id=request_id)
    except FriendRequest.DoesNotExist:
        return Response({"detail": "Friend request not found."}, status=404)

    if friend_request.recipient != user:
        return Response(
            {"detail": "You are not allowed to accept this friend request."},
            status=403,
        )

    if friend_request.status != FriendRequest.Status.PENDING:
        return Response(
            {"detail": "Only pending friend requests can be accepted."},
            status=400,
        )

    friend_request.status = FriendRequest.Status.ACCEPTED
    friend_request.save()

    return Response(
        {
            "message": "Friend request accepted.",
            "request_id": friend_request.id,
            "status": friend_request.status,
        },
        status=200,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reject_friend_request(request, request_id):
    user = request.user

    try:
        friend_request = FriendRequest.objects.get(id=request_id)
    except FriendRequest.DoesNotExist:
        return Response({"detail": "Friend request not found."}, status=404)

    if friend_request.recipient != user:
        return Response(
            {"detail": "You are not allowed to reject this friend request."},
            status=403,
        )

    if friend_request.status != FriendRequest.Status.PENDING:
        return Response(
            {"detail": "Only pending friend requests can be rejected."},
            status=400,
        )

    friend_request.status = FriendRequest.Status.REJECTED
    friend_request.save()

    return Response(
        {
            "message": "Friend request rejected.",
            "request_id": friend_request.id,
            "status": friend_request.status,
        },
        status=200,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_friends(request):
    user = request.user
    friends = user.friends

    serializer = UserSerializer(friends, many=True)
    return Response(serializer.data, status=200)



@api_view(["GET"])
@permission_classes([IsAuthenticated])
def incoming_friend_requests(request):
    user = request.user

    serializer = FriendRequestSerializer(
        user.received_friend_requests.filter(status=FriendRequest.Status.PENDING),
        many=True
    )
    return Response(serializer.data)




@api_view(["GET"])
@permission_classes([IsAuthenticated])
def outgoing_friend_requests(request):
    user = request.user

    serializer = FriendRequestSerializer(
        user.sent_friend_requests.filter(status=FriendRequest.Status.PENDING),
        many=True
    )
    return Response(serializer.data)




@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def remove_friend(request, user_id):
    user = request.user

    try:
        target_user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({"detail": "User not found."}, status=404)

    friendship = FriendRequest.objects.filter(
        Q(sender=user, recipient=target_user) |
        Q(sender=target_user, recipient=user),
        status=FriendRequest.Status.ACCEPTED,
    ).first()

    if not friendship:
        return Response({"detail": "You are not friends with this user."}, status=400)

    friendship.delete()

    return Response({"message": "Friend removed successfully."}, status=200)