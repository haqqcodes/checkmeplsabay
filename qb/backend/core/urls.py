"""
URL configuration for core project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from polling.views import StudentProfileView
from polling.views.auth_views import SignupView, MeView
from polling.views.friend_views import send_friend_request
from polling.views.non_live_quiz_views import SaveNonLiveQuizAttemptProgressView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("polling.urls")),

    path("api/auth/signup/", SignupView.as_view(), name="auth_signup"),
    path("api/auth/login/", TokenObtainPairView.as_view(), name="auth_login"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="auth_refresh"),
    path("api/auth/me/", MeView.as_view(), name="auth_me"),

    path("api/students/<int:id>/", StudentProfileView.as_view()),
    path("api/students/me/", StudentProfileView.as_view(), name="my-student-profile"),
    path("api/friend-request/<int:user_id>/", send_friend_request),
    path("api/public-quizzes/<int:pk>/attempt/save/", SaveNonLiveQuizAttemptProgressView.as_view()),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)