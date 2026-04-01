from .quiz_views import QuizListCreateAPIView, QuizRetrieveUpdateDestroyAPIView
from .search_views import SearchQuizzes, GetTags
from .search_user_views import SearchUsers
from .leaderboard_views import QuizLeaderboardAPIView
from .student_profile_view import StudentProfileView
from .live_game_views import  CreateLiveGameView, GameDetailView,JoinGameView
from .auth_views import SignupView, MeView
from .health_views import HealthCheckView
from .user_views import UserDetailView, UserListView
from .global_leaderboard_views import GlobalLeaderboardAPIView
from .game_leaderboard_views import GameLeaderboardAPIView
from .search_views import SearchQuizzes, GetTags
from .friend_views import (
    send_friend_request,
    accept_friend_request,
    reject_friend_request,
    get_friends,
    incoming_friend_requests,
    outgoing_friend_requests,
    remove_friend,
)
from .teacher_dashboard_view import teacher_dashboard_view
from .teacher_profile_views import TeacherStatsView
from .student_dashboard_view import StudentDashboardAPIView
from .student_recent_attempts_view import StudentRecentAttemptsAPIView
from .friends_leaderboard_view import FriendsLeaderboardAPIView
from .upvote_downvote_views import QuizUpvoteAPIView, QuizDownvoteAPIView
