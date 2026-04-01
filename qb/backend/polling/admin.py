from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from polling.models import (
    User,
    Quiz,
    MultipleChoiceQuestion,
    PollQuestion,
    TypeAnswerQuestion,
    CodeDragDropQuestion,
    Answer,
    PollAnswer,
    Game,
    Participant,
    QuizAttempt

)

@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    # Show these columns in the user list
    list_display = ("username", "email", "role", "is_staff", "is_superuser")
    list_filter = ("role", "is_staff", "is_superuser", "is_active")

    # Add your custom fields to the edit form
    fieldsets = DjangoUserAdmin.fieldsets + (
        ("Polling fields", {"fields": ("role", "display_name")}),
    )

    add_fieldsets = DjangoUserAdmin.add_fieldsets + (
        ("Polling fields", {"fields": ("role", "display_name")}),
    )


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "creator", "is_public", "created_at")
    list_filter = ("is_public",)
    search_fields = ("title", "creator__username", "creator__email")


# Optional: register the rest so you can inspect data while debugging
admin.site.register(MultipleChoiceQuestion)
admin.site.register(PollQuestion)
admin.site.register(TypeAnswerQuestion)
admin.site.register(CodeDragDropQuestion)
admin.site.register(Answer)
admin.site.register(PollAnswer)
admin.site.register(Game)
admin.site.register(Participant)
admin.site.register(QuizAttempt)
