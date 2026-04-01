import { getErrorMessage } from "./getErrorMessage";

describe("getErrorMessage", () => {
  it("returns fallback if error is empty", () => {
    expect(getErrorMessage(null)).toBe("Something went wrong.");
    expect(getErrorMessage(null, "Custom fallback")).toBe("Custom fallback");
  });

  it("returns flattened field errors", () => {
    const error = {
      response: {
        data: {
          username: ["is required", "must be string"],
          password: ["too short"]
        }
      }
    };
    expect(getErrorMessage(error)).toBe("username: is required, must be string | password: too short");
  });

  it("ignores non-array values in flattened errors", () => {
    const error = {
      response: {
        data: {
          field1: ["error"],
          field2: "not an array"
        }
      }
    };
    expect(getErrorMessage(error)).toBe("field1: error");
  });

  it("returns detail string if present", () => {
    const error = { response: { data: { detail: "Detail error" } } };
    expect(getErrorMessage(error)).toBe("Detail error");
  });

  it("returns error string if present", () => {
    const error = { response: { data: { error: "Error string" } } };
    expect(getErrorMessage(error)).toBe("Error string");
  });

  it("returns generic message if present", () => {
    const error = { message: "Network Error" };
    expect(getErrorMessage(error)).toBe("Network Error");
  });
});