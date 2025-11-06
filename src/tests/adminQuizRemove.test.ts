import { adminQuizRemove, adminQuizList, adminQuizCreate } from '../quiz';
import { ToohakError } from '../toohakError';
import { adminAuthRegister } from '../auth';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess, QuizIdReturn } from '../interfaces';
import { ERROR_TYPES } from '../constants';

// Test constants for users and quizzes
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalid password3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';
const NON_EXISTENT_USER_ID = -1;

const QUIZ_NAME = 'Yuva quiz';
const ANOTHER_QUIZ_NAME = 'A very nice quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const VALID_DESCRIPTION = 'a very nice description';
const NON_EXISTENT_QUIZ_ID = 1234431342;

describe('Tests for adminQuizRemove', () => {
  let newUserId: number, newUserQuiz: number, newUserQuiz2: number, secondUserId: number, secondUserQuiz: number;

  // Define the data that the tests will use
  beforeEach(() => {
    // Clear all existing data
    clear();
    const newUserSession = (adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).session;
    newUserId = getUserIdFromSession(newUserSession) as number;

    newUserQuiz = (adminQuizCreate(
      newUserId,
      QUIZ_NAME,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;

    newUserQuiz2 = (adminQuizCreate(
      newUserId,
      ANOTHER_QUIZ_NAME,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;

    const secondUserSession = (adminAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    ) as AuthSuccess).session;
    secondUserId = getUserIdFromSession(secondUserSession) as number;

    secondUserQuiz = (adminQuizCreate(
      secondUserId,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    ) as QuizIdReturn).quizId;

    // newUserId has quizzes: newUserQuiz, newUserQuiz2
    // secondUserQuiz has quizzes: secondUserQuiz
  });

  describe('Success cases', () => {
    // Test that the return is an empty object on success
    test('check that adminQuizRemove returns empty object', () => {
      expect(adminQuizRemove(secondUserId, secondUserQuiz)).toStrictEqual({});
    });

    // Removing the only quiz from a user should result in an empty quiz list
    test('Remove the only quiz so QuizList shows an empty list', () => {
      adminQuizRemove(secondUserId, secondUserQuiz);
      expect(adminQuizList(secondUserId)).toStrictEqual({
        quizzes: []
      });
    });

    // Removing one of two quizzes should leave the other quiz in the list
    test('Remove first quiz so Quizlist shows 1 quiz left', () => {
      adminQuizRemove(newUserId, newUserQuiz);
      expect(adminQuizList(newUserId)).toStrictEqual({
        quizzes: [{
          quizId: newUserQuiz2,
          name: ANOTHER_QUIZ_NAME
        }]
      });
    });

    // Remove the last quiz added so the quiz list should include the first quiz
    test('Remove last quiz so Quizlist shows 1 quiz left', () => {
      adminQuizRemove(newUserId, newUserQuiz2);
      expect(adminQuizList(newUserId)).toStrictEqual({
        quizzes: [{
          quizId: newUserQuiz,
          name: QUIZ_NAME
        }]
      });
    });

    // Test removing all quizzes from a user consecutively
    test('Remove multiple quizzes so there is none left', () => {
      adminQuizRemove(newUserId, newUserQuiz2);
      adminQuizRemove(newUserId, newUserQuiz);
      expect(adminQuizList(newUserId)).toStrictEqual({
        quizzes: []
      });
    });
  });

  describe('Fail cases', () => {
    // Test that an error is returned for a non-existent user ID
    test('UserId does not exist', () => {
      try {
        adminQuizRemove(NON_EXISTENT_USER_ID, secondUserQuiz);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test that an error is returned for a non-existent quiz ID
    test('QuizId does not match an existing quiz', () => {
      try {
        adminQuizRemove(newUserId, NON_EXISTENT_QUIZ_ID);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Test that an error is returned when the quiz ID does not belong to the user
    test('QuizId does not match the given UserId', () => {
      try {
        adminQuizRemove(newUserId, secondUserQuiz);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });
});
