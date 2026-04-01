DEFAULT_PAGE = 1
DEFAULT_PAGE_SIZE = 10


def get_pagination_params(request):
    raw_page = request.query_params.get("page", DEFAULT_PAGE)
    raw_page_size = request.query_params.get("page_size", DEFAULT_PAGE_SIZE)

    try:
        page = max(1, int(raw_page))
        page_size = max(1, int(raw_page_size))
    except (TypeError, ValueError):
        page = DEFAULT_PAGE
        page_size = DEFAULT_PAGE_SIZE

    return page, page_size


def paginate_queryset(queryset, page, page_size):
    total_count = queryset.count()
    start_index = (page - 1) * page_size
    end_index = start_index + page_size
    paginated_queryset = queryset[start_index:end_index]

    return paginated_queryset, total_count, start_index


def add_rank_field(rows, start_index=0):
    ranked_rows = []

    for rank, row in enumerate(rows, start=start_index + 1):
        ranked_row = dict(row)
        ranked_row["rank"] = rank
        ranked_rows.append(ranked_row)

    return ranked_rows


def build_paginated_response(results, total_count, page, page_size):
    return {
        "count": total_count,
        "page": page,
        "page_size": page_size,
        "results": results,
    }