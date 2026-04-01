import { navActions } from "../../components/Navbar/navActions";
const EXPECTED_KEYS = ["dashboard", "global-leaderboard", "social-center", "search", "profile"];

describe("navActions", () => {
  test("returns empty array when user is null", () => {
    expect(navActions(null)).toEqual([]);
  });

  test("returns all expected actions for a user", () => {
    const keys = navActions({ id: 1, role: "STUDENT" }).map((a) => a.key);
    expect(keys).toEqual(expect.arrayContaining(EXPECTED_KEYS));
  });

  test("profile path is /profile", () => {
    const actions = navActions({ id: 1, role: "STUDENT" });
    const profile = actions.find((a) => a.key === "profile");
    expect(profile.path).toBe("/profile");
  });

  test("all actions have required fields", () => {
    navActions({ id: 1, role: "STUDENT" }).forEach((a) => {
      expect(a).toHaveProperty("key");
      expect(a).toHaveProperty("tooltip");
      expect(a).toHaveProperty("path");
      expect(a).toHaveProperty("iconClass");
    });
  });

  test("returns same actions regardless of role", () => {
    const student = navActions({ id: 1, role: "STUDENT" }).map((a) => a.key);
    const teacher = navActions({ id: 1, role: "TEACHER" }).map((a) => a.key);
    expect(student).toEqual(teacher);
  });
});