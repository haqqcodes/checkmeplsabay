from django.db.models import Q
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from polling.models.user import User

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def SearchUsers(request):
    query = request.GET.get('q', '')
    current_user = request.user

    if current_user.role == "STUDENT":
        users = User.objects.filter(role="STUDENT")
    else:
        users = User.objects.filter(role="TEACHER")

    if query:
        users = users.filter(
            Q(username__icontains=query) |
            Q(display_name__icontains=query) |
            Q(email__icontains=query)
        )

    results = [
        {
            "id": user.id,
            "username": user.username,
            "display_name": user.display_name,
            "role": user.role,
            
        }
        for user in users
    ]

    return Response(results)