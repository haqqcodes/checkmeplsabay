from polling.models import CodeAnalysisQuestion
from polling.services.non_live_quiz.payload import (
    SUPPORTED_QUESTION_TYPES,
    format_choice_answer_ids_to_texts,
    parse_answer_ids,
)


QUESTION_TYPE_TO_COLLECTION = {
    "multiple_choice": "mc_questions",
    "poll": "poll_questions",
    "type_answer": "type_questions",
    "code_drag_drop": "code_questions",
    "code_analysis": "analysis_questions",
}


def build_question_maps(quiz):
    return {
        "mc_questions": {
            q.id: q
            for q in quiz.multiplechoicequestion_questions.exclude(codeanalysisquestion__isnull=False)
            .prefetch_related("answers")
        },
        "poll_questions": {
            q.id: q for q in quiz.pollquestion_questions.all().prefetch_related("answers")
        },
        "type_questions": {q.id: q for q in quiz.typeanswerquestion_questions.all()},
        "code_questions": {q.id: q for q in quiz.codedragdropquestion_questions.all()},
        "analysis_questions": {
            q.id: q for q in CodeAnalysisQuestion.objects.filter(quiz=quiz).prefetch_related("answers")
        },
    }


def build_max_points(question_maps):
    collections = ("mc_questions", "poll_questions", "type_questions", "code_questions", "analysis_questions")
    return sum(
        sum(question.points for question in question_maps[collection].values())
        for collection in collections
    )


def validate_question_references(answer_lookup, question_maps):
    for (question_type, question_id), _ in answer_lookup.items():
        if question_type not in SUPPORTED_QUESTION_TYPES:
            return f"Unsupported question_type: {question_type}"

        collection_name = QUESTION_TYPE_TO_COLLECTION[question_type]
        if question_id not in question_maps[collection_name]:
            return f"Invalid {question_type} question_id: {question_id}"

    return None


def _new_score_state():
    return {
        "earned_points": 0,
        "answered_count": 0,
        "question_results": [],
        "review_items": [],
        "normalized_responses": [],
    }


def _safe_parse_answer_ids(submitted_answer):
    try:
        return parse_answer_ids(submitted_answer)
    except (TypeError, ValueError):
        return set()


def _append_question_result(state, question_type, question_id, question_points, is_correct):
    if is_correct:
        state["earned_points"] += question_points
    state["question_results"].append(
        {
            "question_type": question_type,
            "question_id": question_id,
            "correct": is_correct,
            "points_awarded": question_points if is_correct else 0,
        }
    )


def _append_review_item(state, item):
    state["review_items"].append(item)


def _append_normalized_response(state, include, question_type, question_id, answer):
    if not include:
        return
    state["normalized_responses"].append(
        {"question_type": question_type, "question_id": question_id, "answer": answer}
    )


def _increment_answered_count(state, answer_value):
    # Only count non-empty submissions as "answered" for attempt summary metrics.
    if answer_value:
        state["answered_count"] += 1


def _build_choice_review_item(question_type, question, question_id, is_correct, submitted_ids, correct_ids):
    return {
        "question_type": question_type,
        "question_id": question_id,
        "question_text": question.question_text,
        "correct": is_correct,
        "submitted_answer": format_choice_answer_ids_to_texts(question, sorted(submitted_ids)),
        "correct_answer": format_choice_answer_ids_to_texts(question, sorted(correct_ids)),
    }


def _evaluate_choice_question(state, question_type, question_id, question, answer_lookup, include_normalized):
    submitted_ids = _safe_parse_answer_ids(answer_lookup.get((question_type, question_id)))
    _increment_answered_count(state, submitted_ids)

    correct_ids = set(question.answers.filter(is_correct=True).values_list("id", flat=True))
    is_correct = bool(correct_ids) and submitted_ids == correct_ids

    _append_question_result(state, question_type, question_id, question.points, is_correct)
    _append_review_item(
        state,
        _build_choice_review_item(
            question_type, question, question_id, is_correct, submitted_ids, correct_ids
        ),
    )
    _append_normalized_response(
        state, include_normalized, question_type, question_id, sorted(submitted_ids)
    )


def _evaluate_poll_question(state, question_id, question, answer_lookup, include_normalized):
    submitted_ids = _safe_parse_answer_ids(answer_lookup.get(("poll", question_id)))
    _increment_answered_count(state, submitted_ids)

    option_ids = set(question.answers.values_list("id", flat=True))
    is_correct = len(submitted_ids) == 1 and submitted_ids.issubset(option_ids)

    _append_question_result(state, "poll", question_id, question.points, is_correct)
    _append_review_item(
        state,
        {
            "question_type": "poll",
            "question_id": question_id,
            "question_text": question.question_text,
            "correct": is_correct,
            "submitted_answer": format_choice_answer_ids_to_texts(question, sorted(submitted_ids)),
            "correct_answer": [],
        },
    )
    _append_normalized_response(state, include_normalized, "poll", question_id, sorted(submitted_ids))


def _normalize_submitted_text(submitted_answer):
    if submitted_answer is None:
        return ""
    return str(submitted_answer).strip()


def _evaluate_type_answer_question(state, question_id, question, answer_lookup, include_normalized):
    submitted_text = _normalize_submitted_text(answer_lookup.get(("type_answer", question_id)))
    _increment_answered_count(state, submitted_text)

    is_correct = bool(submitted_text) and question.check_answer(submitted_text)

    _append_question_result(state, "type_answer", question_id, question.points, is_correct)
    _append_review_item(
        state,
        {
            "question_type": "type_answer",
            "question_id": question_id,
            "question_text": question.question_text,
            "correct": is_correct,
            "submitted_answer": submitted_text,
            "correct_answer": question.correct_answers,
        },
    )
    _append_normalized_response(state, include_normalized, "type_answer", question_id, submitted_text)


def _normalize_submitted_blocks(submitted_answer):
    if not isinstance(submitted_answer, list):
        return []
    return [str(block).strip() for block in submitted_answer]


def _evaluate_code_drag_drop_question(state, question_id, question, answer_lookup, include_normalized):
    submitted_blocks = _normalize_submitted_blocks(answer_lookup.get(("code_drag_drop", question_id)))
    _increment_answered_count(state, submitted_blocks)

    is_correct = bool(submitted_blocks) and question.check_answer(submitted_blocks)

    _append_question_result(state, "code_drag_drop", question_id, question.points, is_correct)
    _append_review_item(
        state,
        {
            "question_type": "code_drag_drop",
            "question_id": question_id,
            "question_text": question.question_text,
            "correct": is_correct,
            "submitted_answer": submitted_blocks,
            "correct_answer": question.correct_order,
        },
    )
    _append_normalized_response(
        state, include_normalized, "code_drag_drop", question_id, submitted_blocks
    )


def _evaluate_question_group(question_map, evaluator):
    # Sort by id so scoring/review output is stable across DB backends.
    for question_id in sorted(question_map.keys()):
        evaluator(question_id, question_map[question_id])


def _evaluate_multiple_choice_group(state, answer_lookup, question_maps, include_normalized):
    _evaluate_question_group(
        question_maps["mc_questions"],
        lambda question_id, question: _evaluate_choice_question(
            state, "multiple_choice", question_id, question, answer_lookup, include_normalized
        ),
    )


def _evaluate_poll_group(state, answer_lookup, question_maps, include_normalized):
    _evaluate_question_group(
        question_maps["poll_questions"],
        lambda question_id, question: _evaluate_poll_question(
            state, question_id, question, answer_lookup, include_normalized
        ),
    )


def _evaluate_type_answer_group(state, answer_lookup, question_maps, include_normalized):
    _evaluate_question_group(
        question_maps["type_questions"],
        lambda question_id, question: _evaluate_type_answer_question(
            state, question_id, question, answer_lookup, include_normalized
        ),
    )


def _evaluate_code_drag_drop_group(state, answer_lookup, question_maps, include_normalized):
    _evaluate_question_group(
        question_maps["code_questions"],
        lambda question_id, question: _evaluate_code_drag_drop_question(
            state, question_id, question, answer_lookup, include_normalized
        ),
    )


def _evaluate_code_analysis_group(state, answer_lookup, question_maps, include_normalized):
    _evaluate_question_group(
        question_maps["analysis_questions"],
        lambda question_id, question: _evaluate_choice_question(
            state, "code_analysis", question_id, question, answer_lookup, include_normalized
        ),
    )


def _build_submission_payload(state, question_maps):
    max_points = build_max_points(question_maps)
    percentage_score = round((state["earned_points"] / max_points) * 100, 2) if max_points else 0

    return {
        "score": percentage_score,
        "earned_points": state["earned_points"],
        "max_points": max_points,
        "question_results": state["question_results"],
        "review_items": state["review_items"],
        "normalized_responses": state["normalized_responses"],
        "answered_count": state["answered_count"],
    }


def _evaluate_submission(answer_lookup, question_maps, include_normalized_responses):
    state = _new_score_state()

    # Evaluate each question group.
    _evaluate_multiple_choice_group(state, answer_lookup, question_maps, include_normalized_responses)
    _evaluate_poll_group(state, answer_lookup, question_maps, include_normalized_responses)
    _evaluate_type_answer_group(state, answer_lookup, question_maps, include_normalized_responses)
    _evaluate_code_drag_drop_group(state, answer_lookup, question_maps, include_normalized_responses)
    _evaluate_code_analysis_group(state, answer_lookup, question_maps, include_normalized_responses)

    return _build_submission_payload(state, question_maps)


def score_quiz_attempt(quiz, answer_lookup, question_maps=None):
    maps = question_maps or build_question_maps(quiz)
    return _evaluate_submission(
        answer_lookup=answer_lookup,
        question_maps=maps,
        include_normalized_responses=True,
    )


def build_review_payload(quiz, answer_lookup):
    question_maps = build_question_maps(quiz)
    review = _evaluate_submission(
        answer_lookup=answer_lookup,
        question_maps=question_maps,
        include_normalized_responses=False,
    )

    return {
        "question_results": review["question_results"],
        "review_items": review["review_items"],
        "answered_count": review["answered_count"],
    }
