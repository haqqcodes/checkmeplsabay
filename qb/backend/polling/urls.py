from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views.non_live_quiz_views import (
    StudentNonLiveQuizAttemptHistoryView,
    StudentNonLiveQuizAttemptResultView,
    StudentNonLiveQuizDetailView,
    StudentPublicQuizListView,
    SubmitNonLiveQuizAttemptView,
)
from polling.views import (
    QuizListCreateAPIView,
    QuizRetrieveUpdateDestroyAPIView,
    HealthCheckView,
    SignupView,
    MeView,
    UserListView,
    UserDetailView,
    CreateLiveGameView,
    GameDetailView,
    JoinGameView,
    SearchQuizzes,
    SearchUsers,
    GetTags,
    QuizLeaderboardAPIView,
    GlobalLeaderboardAPIView,
    GameLeaderboardAPIView,
    FriendsLeaderboardAPIView,
    StudentDashboardAPIView,
    StudentRecentAttemptsAPIView,
    teacher_dashboard_view,
    TeacherStatsView,
    send_friend_request, # Friend Views
    accept_friend_request,
    reject_friend_request,
    get_friends,
    incoming_friend_requests,
    outgoing_friend_requests,
    remove_friend,
    QuizUpvoteAPIView,
    QuizDownvoteAPIView
)


urlpatterns = [
    # Quiz CRUD API
    path("quizzes/", QuizListCreateAPIView.as_view(), name="quiz_list_create"),
    path("quizzes/<int:pk>/", QuizRetrieveUpdateDestroyAPIView.as_view(), name="quiz_rud"),
    path('search/', SearchQuizzes, name='quiz_search'),
    path('search/users/', SearchUsers, name='user_search'),
    path('tags/', GetTags, name = 'get_tags'),
    path("quizzes/<int:quiz_id>/leaderboard/", QuizLeaderboardAPIView.as_view(), name="quiz_leaderboard"), 
    # User endpoints
    path("users/", UserListView.as_view(), name="user_list"),

    # Live Game Endpoints
    path("games/create/", CreateLiveGameView.as_view(), name="create-live-game"),
    path("games/join/", JoinGameView.as_view(), name="game-join"),
    path("games/<str:pin>/", GameDetailView.as_view(), name="game-detail"),

    # Student dashboard endpoints
    path("dashboard/student/", StudentDashboardAPIView.as_view(), name="dashboard"),
    path(
        "dashboard/student/recent/",
        StudentRecentAttemptsAPIView.as_view(),
        name="recent_views",
    ),
    path("dashboard/teacher/", teacher_dashboard_view, name="teacher_dashboard"),

    # Student non-live quiz endpoints
    path("quizzes/public/", StudentPublicQuizListView.as_view(), name="public-quiz-list"),
    path("quizzes/public/<int:pk>/take/", StudentNonLiveQuizDetailView.as_view(), name="public-quiz-detail"),
    path("quizzes/public/<int:pk>/submit/", SubmitNonLiveQuizAttemptView.as_view(), name="public-quiz-submit"),
    path(
        "quizzes/public/<int:pk>/attempts/",
        StudentNonLiveQuizAttemptHistoryView.as_view(),
        name="public-quiz-attempt-history",
    ),
    path(
        "quizzes/public/<int:pk>/attempts/<int:attempt_id>/",
        StudentNonLiveQuizAttemptResultView.as_view(),
        name="public-quiz-attempt-result",
    ),

    # Friend endpoints
    path("friends/", get_friends, name="friends-list"),
    path("friends/request/<int:user_id>/", send_friend_request, name="send-friend-request"),
    path("friends/accept/<int:request_id>/", accept_friend_request, name="accept-friend-request"),
    path("friends/reject/<int:request_id>/", reject_friend_request, name="reject-friend-request"),
    path("friends/incoming/", incoming_friend_requests, name="incoming-friend-requests"),
    path("friends/outgoing/", outgoing_friend_requests, name="outgoing-friend-requests"),
    path("friends/remove/<int:user_id>/", remove_friend, name="remove-friend"),

    # Health
    path("health/", HealthCheckView.as_view(), name="health_check"),

    # Auth
    path("auth/signup/", SignupView.as_view(), name="auth_signup"),
    path("auth/login/", TokenObtainPairView.as_view(), name="auth_login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="auth_refresh"),
    path("auth/me/", MeView.as_view(), name="auth_me"),

    # Teacher Profile
    path("teachers/<int:id>/stats/", TeacherStatsView.as_view(), name="teacher_stats"),

    # Dashboard endpoints
    path('dashboard/student/recent/', StudentRecentAttemptsAPIView.as_view(), name='recent_views'),
    path("dashboard/teacher/", teacher_dashboard_view, name="teacher_dashboard"),
    
    # Leaderboard endpoints
    path("leaderboard/global/", GlobalLeaderboardAPIView.as_view(), name="global_leaderboard"),
    path("games/<str:pin>/leaderboard/", GameLeaderboardAPIView.as_view(), name="game_leaderboard"),
    path('leaderboard/friends/', FriendsLeaderboardAPIView.as_view(), name='friends_leaderboard'),
    
    # Upvote and downvote endpoints
    path('quizzes/<int:pk>/upvote/', QuizUpvoteAPIView.as_view(), name="upvote_quiz"),
    path('quizzes/<int:pk>/downvote/', QuizDownvoteAPIView.as_view(), name="downvote_quiz"),

    # Friends functionality
    path("friends/", get_friends, name="friends-list"),
    path("friends/request/<int:user_id>/", send_friend_request, name="send-friend-request"),
    path("friends/accept/<int:request_id>/", accept_friend_request, name="accept-friend-request"),
    path("friends/reject/<int:request_id>/", reject_friend_request, name="reject-friend-request"),
    path("friends/incoming/", incoming_friend_requests, name="incoming-friend-requests"),
    path("friends/outgoing/", outgoing_friend_requests, name="outgoing-friend-requests"),
    path("friends/remove/<int:user_id>/", remove_friend, name="remove-friend")
]
