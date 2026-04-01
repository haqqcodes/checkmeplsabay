import { normalizeLoadedQuiz, patchQuestionAtIndex, removeQuestionAtIndex, moveQuestionByOffset, formatApiError } from "../helpers";

describe("Quiz Builder Helpers", () => {
  it("normalizeLoadedQuiz maps questions correctly", () => {
    const blank = () => ({ base: true });
    expect(normalizeLoadedQuiz({ questions_payload: [1] }, blank)).toEqual({ base: true, questions_payload: [1] });
    expect(normalizeLoadedQuiz({ questions: [2] }, blank)).toEqual({ base: true, questions: [2], questions_payload: [2] });
    expect(normalizeLoadedQuiz({}, blank)).toEqual({ base: true, questions_payload: [] });
  });

  it("patchQuestionAtIndex patches the target index", () => {
    expect(patchQuestionAtIndex([{ a: 1 }, { a: 2 }], 0, { b: 3 })).toEqual([{ a: 1, b: 3 }, { a: 2 }]);
  });

  it("removeQuestionAtIndex removes the correct item", () => {
    expect(removeQuestionAtIndex([10, 20, 30], 1)).toEqual([10, 30]);
  });

  it("moveQuestionByOffset swaps items and respects boundaries", () => {
    const arr = [1, 2, 3];
    expect(moveQuestionByOffset(arr, 1, 1)).toEqual([1, 3, 2]); // Move down
    expect(moveQuestionByOffset(arr, 1, -1)).toEqual([2, 1, 3]); // Move up
    expect(moveQuestionByOffset(arr, 0, -1)).toEqual([1, 2, 3]); // Boundary low
    expect(moveQuestionByOffset(arr, 2, 1)).toEqual([1, 2, 3]); // Boundary high
  });

  it("formatApiError formats complex nested API errors", () => {
    expect(formatApiError(null)).toBe("");
    expect(formatApiError("Simple Error")).toBe("Simple Error");
    expect(formatApiError(["Err1", "Err2"])).toBe("[1]: Err1 | [2]: Err2");
    expect(formatApiError({ field: "bad" })).toBe("field: bad");
    expect(formatApiError({ questions_payload: [{ question_type: ["invalid"] }] })).toBe("Question 1 (question type): invalid");
  });
});