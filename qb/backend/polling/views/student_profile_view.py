from rest_framework.response import Response
from rest_framework.generics import RetrieveUpdateAPIView
from polling.serializers.user_serializer import UserSerializer
from rest_framework.permissions import AllowAny, IsAuthenticated

from polling.models import User


class StudentProfileView(RetrieveUpdateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    lookup_url_kwarg = "id"

class MyStudentProfileView(RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user