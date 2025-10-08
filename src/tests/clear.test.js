//importing useful functions
import { adminAuthRegister } from "../auth.js";
import { adminQuizCreate, adminQuizList } from "../quiz.js";
import { clear } from "../other.js";

// Test variables
const VALID_EMAIL = "test@example.com";
const VALID_PASSWORD = "Password123";
const VALID_NAME_FIRST = "John";
const VALID_NAME_LAST = "Smith";

describe("Tests for clear function", () => {
  describe("Success cases", () => {
    test("clear returns {} when called", () => {
      let result = clear();
      expect(result).toStrictEqual({});
    });

    test("Clear works successfully after registering user and creating quiz", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      expect(user).toStrictEqual({ userId: expect.any(Number) });

      const quiz = adminQuizCreate(user.userId, "Test", "Do we got this?");
      expect(quiz).toStrictEqual({ quizId: expect.any(Number) });

      expect(clear()).toStrictEqual({});
    });

    test("clear is able to be done multiple times", () => {
      clear();
      expect(clear()).toStrictEqual({});
    });
  });

  describe("Side effect cases", () => {
    test("After clear, quizzes list is empty for user", () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
      adminQuizCreate(user.userId, "Test", "Do we got this?");

      clear();

      //now reassign that user because he along with everyone else was deleted
      const newUser = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);


      const quizzes = adminQuizList(newUser.userId);
      expect(quizzes).toStrictEqual({ quizzes: [] });
    });
  });
});
