
//importing useful functions
import { adminAuthRegister } from "./auth.js";
import { adminQuizCreate } from "./quiz.js";
import { clear } from "./other.js";

//variables for testing 
const VALID_EMAIL = "test@example.com";
const VALID_PASSWORD = "Password123";
const VALID_NAME_FIRST = "John";
const VALID_NAME_LAST = "Smith";

const INVALID_EMAIL = "not-an-email";
const INVALID_PASSWORD = "123"; // too short, maybe invalid
const INVALID_NAME_FIRST = "";
const INVALID_NAME_LAST = "";

describe("Tests for clear function", () => {

  describe("Success cases", () => {

    test("clear returns {} when called", () => {

      let result = clear();
      expect(result).toStrictEqual({});
    });

    test("Clear works successfully after registering user and creating quiz", () => {

      const user = adminAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      expect(user).toStrictEqual({userId: expect.any(Number)});

      const quiz = adminQuizCreate(user.userId, "Test", "Do we got this?");
      expect(quiz).toStrictEqual({ quizId: expect.any(Number) });

      expect(clear()).toStrictEqual({});

    });

    test("clear is possible multiple times", () => {

      clear();
      expect(clear()).toStrictEqual({});
    });
  });

  describe("Side effect cases", () => {

    test("After clear, quizzes list is empty", () => {

      const user = adminAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );
      adminQuizCreate(user.userId, "Test", "Do we got this?");

      clear();

      const quizzes = adminQuizList(user.userId);

      expect(quizzes).toStrictEqual({ quizzes: [] });
    });

  });
});