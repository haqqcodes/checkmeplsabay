from polling.models import (
    CodeAnalysisQuestion,
    CodeDragDropQuestion,
    MultipleChoiceQuestion,
    PollQuestion,
    TypeAnswerQuestion,
)

SUPPORTED_QUESTION_TYPES = {
    "multiple_choice",
    "poll",
    "type_answer",
    "code_drag_drop",
    "code_analysis",
}


def _serialize_choice_answers(question):
    return [
        {"id": answer.id, "answer_text": answer.answer_text}
        for answer in question.answers.all().order_by("order", "id")
    ]


def _serialize_multiple_choice_question(question):
    return {
        "question_type": "multiple_choice",
        "question_id": question.id,
        "question_text": question.question_text,
        "points": question.points,
        "correct_answer_count": question.answers.filter(is_correct=True).count(),
        "answers": _serialize_choice_answers(question),
    }


def _serialize_poll_question(question):
    return {
        "question_type": "poll",
        "question_id": question.id,
        "question_text": question.question_text,
        "points": question.points,
        "show_results_after": question.show_results_after,
        "answers": _serialize_choice_answers(question),
    }


def _serialize_type_answer_question(question):
    return {
        "question_type": "type_answer",
        "question_id": question.id,
        "question_text": question.question_text,
        "points": question.points,
        "max_length": question.max_length,
    }


def _serialize_code_drag_drop_question(question):
    return {
        "question_type": "code_drag_drop",
        "question_id": question.id,
        "question_text": question.question_text,
        "points": question.points,
        "language": question.language,
        "code_blocks": question.code_blocks,
    }


def _serialize_code_analysis_question(question):
    return {
        "question_type": "code_analysis",
        "question_id": question.id,
        "question_text": question.question_text,
        "points": question.points,
        "correct_answer_count": question.answers.filter(is_correct=True).count(),
        "language": question.language,
        "analysis_type": question.analysis_type,
        "code_snippet": question.code_snippet,
        "answers": _serialize_choice_answers(question),
    }


def _serialize_question(question):
    if isinstance(question, CodeAnalysisQuestion):
        return _serialize_code_analysis_question(question)
    if isinstance(question, MultipleChoiceQuestion):
        return _serialize_multiple_choice_question(question)
    if isinstance(question, PollQuestion):
        return _serialize_poll_question(question)
    if isinstance(question, TypeAnswerQuestion):
        return _serialize_type_answer_question(question)
    if isinstance(question, CodeDragDropQuestion):
        return _serialize_code_drag_drop_question(question)
    return None


def _load_ordered_questions(quiz):
    # Preserve stable question order.
    mc_questions = list(
        quiz.multiplechoicequestion_questions.exclude(codeanalysisquestion__isnull=False)
        .prefetch_related("answers")
        .order_by("id")
    )
    poll_questions = list(
        quiz.pollquestion_questions.all().prefetch_related("answers").order_by("id")
    )
    type_questions = list(quiz.typeanswerquestion_questions.all().order_by("id"))
    code_questions = list(quiz.codedragdropquestion_questions.all().order_by("id"))
    analysis_questions = list(
        CodeAnalysisQuestion.objects.filter(quiz=quiz).prefetch_related("answers").order_by("id")
    )
    return mc_questions + poll_questions + type_questions + code_questions + analysis_questions


def build_question_payload(quiz):
    payload = []
    for question in _load_ordered_questions(quiz):
        serialized = _serialize_question(question)
        if serialized is not None:
            payload.append(serialized)
    return payload


def parse_answer_ids(value):
    # Accept both scalar and list forms from legacy and current clients.
    candidates = value if isinstance(value, list) else [value]
    parsed = set()

    for candidate in candidates:
        if candidate in (None, ""):
            continue
        parsed.add(int(candidate))

    return parsed


def format_choice_answer_ids_to_texts(question, answer_ids):
    if not answer_ids:
        return []

    answer_map = {answer.id: answer.answer_text for answer in question.answers.all()}
    return [answer_map[answer_id] for answer_id in answer_ids if answer_id in answer_map]


def parse_attempt_response_lookup(responses):
    # Rebuild a lookup table from the legacy format.
    lookup = {}
    if not isinstance(responses, list):
        return lookup

    for item in responses:
        if not isinstance(item, dict):
            continue

        question_type = str(item.get("question_type") or "")
        question_id = item.get("question_id")

        if not question_type or question_id is None:
            continue

        try:
            normalized_question_id = int(question_id)
        except (TypeError, ValueError):
            continue

        lookup[(question_type, normalized_question_id)] = item.get("answer")

    return lookup


def build_answer_lookup(answer_entries):
    lookup = {}

    for entry in answer_entries:
        key = (entry["question_type"], entry["question_id"])
        lookup[key] = entry.get("answer")

    return lookup
