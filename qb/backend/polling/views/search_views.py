from django.db.models import Q
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.decorators import api_view, permission_classes
from polling.constants import TAG_OPTIONS
from polling.models.quiz import Quiz
from polling.models.tag import Tag

def filter_quizzes(queryset, query=None, tags=None, creator=None):
    if query:
        queryset = queryset.filter(
            Q(title__icontains=query) |
            Q(description__icontains=query) |
            Q(creator__username__icontains=query)
        )
    if tags:
        queryset = queryset.filter(tags__name__in=tags).distinct()

    if creator:
        queryset = queryset.filter(creator__username=creator)

    return queryset

def sort_quizzes(queryset, sort_by):
    if sort_by == "newest":
        return queryset.order_by('-created_at')

    elif sort_by == "recommended":
        return sorted(queryset, key=lambda q: q.recommended_score, reverse=True)

    elif sort_by == "popular":
        return queryset.order_by('-total_plays')

    return queryset 

@api_view(['GET'])
@permission_classes([AllowAny])
def GetTags(request):
    db_tags = set(Tag.objects.all().values_list('name', flat=True))
    all_tags = set(TAG_OPTIONS)

    combined = sorted(db_tags | all_tags)

    return Response(combined)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def SearchQuizzes(request):
    if request.user.role != "STUDENT" and request.user.role != "TEACHER":
        return Response({"error": "Must be logged in to access quiz."}, status=403)

    query = request.GET.get('q', '')
    tags = request.GET.getlist('tags')
    sort_by = request.GET.get('sort', 'newest')

    quizzes = Quiz.objects.filter(is_public=True)

    creator = request.GET.get('creator')
    quizzes = filter_quizzes(quizzes, query, tags, creator)

    quizzes = sort_quizzes(quizzes, sort_by)

    results = [
        {
            "id": quiz.id,
            "title": quiz.title,
            "description": quiz.description,
            "tags": [tag.name for tag in quiz.tags.all()],
            "creator": quiz.creator.username,
            "rating": quiz.rating,
        }
        for quiz in quizzes
    ]

    return Response(results)
