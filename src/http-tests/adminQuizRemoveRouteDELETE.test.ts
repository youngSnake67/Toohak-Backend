import { reqQuizCreate, reqAuthRegister, reqQuizRemove, reqQuizList, reqClear, reqQuizGameStart, reqQuizQuestionCreate } from './wrappers';
import { AuthSuccess, QuizIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test constants for users and quizzes
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalid password3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';
const NON_EXISTENT_USER_ID = 'heaskdfksdofkwdkmfoskdm';

const QUIZ_NAME = 'Yuva quiz';
const ANOTHER_QUIZ_NAME = 'A very nice quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const VALID_DESCRIPTION = 'a very nice description';
const NON_EXISTENT_QUIZ_ID = 1234431342;

describe('Tests for reqQuizRemove', () => {
  let firstUserSession: string, firstQuiz1: number, firstQuiz2: number, secondQuiz1: number, secondUserSession: string;

  // Define the data that the tests will use
  beforeEach(() => {
    // Clear all existing data
    const clear = reqClear();
    expect(clear.statusCode).toBe(HTTP_STATUS.OK);

    let res = reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstUserSession = (res.body as AuthSuccess).session;

    res = reqQuizCreate(
      firstUserSession,
      QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstQuiz1 = (res.body as QuizIdReturn).quizId;

    res = reqQuizCreate(
      firstUserSession,
      ANOTHER_QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;

    res = reqAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    secondUserSession = (res.body as AuthSuccess).session;

    res = reqQuizCreate(
      secondUserSession,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(HTTP_STATUS.OK);
    secondQuiz1 = (res.body as QuizIdReturn).quizId;
    // firstUserSession has quizzes: firstQuiz1, firstQuiz12
    // secondUserSession has quizzes: secondQuiz1
  });

  describe('Success cases', () => {
    // Test that the return is an empty object on success
    test('check that reqQuizRemove returns empty object', () => {
      const res = reqQuizRemove(secondUserSession, secondQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({});
    });

    // Removing the only quiz from a user should result in an empty quiz list
    test('Remove the only quiz so QuizList shows an empty list', () => {
      let res = reqQuizRemove(secondUserSession, secondQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizList(secondUserSession);
      expect(res.body).toStrictEqual({
        quizzes: []
      });
    });

    // Removing one of two quizzes should leave the other quiz in the list
    test('Remove first quiz so Quizlist shows 1 quiz left', () => {
      let res = reqQuizRemove(firstUserSession, firstQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizList(firstUserSession);
      expect(res.body).toStrictEqual({
        quizzes: [{
          quizId: firstQuiz2,
          name: ANOTHER_QUIZ_NAME
        }]
      });
    });

    // Remove the last quiz added so the quiz list should include the first quiz
    test('Remove last quiz so Quizlist shows 1 quiz left', () => {
      let res = reqQuizRemove(firstUserSession, firstQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizList(firstUserSession);
      expect(res.body).toStrictEqual({
        quizzes: [{
          quizId: firstQuiz2,
          name: ANOTHER_QUIZ_NAME
        }]
      });
    });

    // Test removing all quizzes from a user consecutively
    test('Remove multiple quizzes so there is none left', () => {
      let res = reqQuizRemove(firstUserSession, firstQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizRemove(firstUserSession, firstQuiz2);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      res = reqQuizList(firstUserSession);
      expect(res.body).toStrictEqual({
        quizzes: []
      });
    });
  });

  describe('Fail cases', () => {
    // Test that an error is returned for a non-existent user ID
    test('UserId does not exist', () => {
      const res = reqQuizRemove(NON_EXISTENT_USER_ID, secondQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String)
      });
    });

    // Test that an error is returned for a non-existent quiz ID
    test('QuizId does not match an existing quiz', () => {
      const res = reqQuizRemove(firstUserSession, NON_EXISTENT_QUIZ_ID);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);

      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });

    // Test that an error is returned when the quiz ID does not belong to the user
    test('QuizId does not match the given UserId', () => {
      const res = reqQuizRemove(firstUserSession, secondQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);

      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });
  });

  describe('v2 Fail case: ACTIVE_GAME_EXISTS', () => {
    test('Cannot remove quiz if a game is active', () => {
      // Add at least one question first
      reqQuizQuestionCreate(firstUserSession, firstQuiz1, {
        question: 'Question 1',
        timeLimit: 30,
        points: 5,
        answerOptions: [
          { answer: 'A', correct: true },
          { answer: 'B', correct: false }
        ],
        thumbnailUrl: 'https://example.com/thumb.jpg',
      });
      // Start a game for firstQuiz1
      const gameRes = reqQuizGameStart(firstUserSession, firstQuiz1, { autoStartNum: 1 });
      expect(gameRes.statusCode).toBe(HTTP_STATUS.OK);

      // Attempt to remove the quiz via v2
      const res = reqQuizRemove(firstUserSession, firstQuiz1);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.ACTIVE_GAME_EXISTS,
        message: expect.any(String)
      });
    });
  });
});
