from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import permissions


class HealthCheckView(APIView):
    """
    Simple health check endpoint to verify backend is running.
    Useful during development and deployment.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            "status": "ok",
            "service": "polling-api"
        })