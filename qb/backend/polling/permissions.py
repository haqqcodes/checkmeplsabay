from rest_framework.permissions import BasePermission

class IsTeacher(BasePermission):
    message = "Teachers only."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "TEACHER"
        )

class IsStudent(BasePermission):
    message = "Students only"
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            getattr(request.user, "role", None) == "STUDENT"
        )