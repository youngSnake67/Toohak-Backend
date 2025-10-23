import { reqQuizCreate, reqAuthRegister, reqQuizRemove, reqQuizList, reqClear } from './wrappers';
import { AuthSuccess, QuizIdReturn } from '../interfaces';
 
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
    expect(clear.statusCode).toBe(200);
 
    let res = reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(200);
    firstUserSession = (res.body as AuthSuccess).session;
 
    res = reqQuizCreate(
      firstUserSession,
      QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    firstQuiz1 = (res.body as QuizIdReturn).quizId;
 
    res = reqQuizCreate(
      firstUserSession,
      ANOTHER_QUIZ_NAME,
      VALID_DESCRIPTION
    );
    expect(res.statusCode).toBe(200);
    firstQuiz2 = (res.body as QuizIdReturn).quizId;
 
    res = reqAuthRegister(
      ANOTHER_VALID_EMAIL,
      VALID_PASSWORD,
      VALID_USER_NAME,
      VALID_USER_LAST_NAME
    );
    expect(res.statusCode).toBe(200);
    secondUserSession = (res.body as AuthSuccess).session;
 
    res = reqQuizCreate(
      secondUserSession,
      QUIZ_NAME2,
      VALID_DESCRIPTION
    )
    expect(res.statusCode).toBe(200);
    secondQuiz1 = (res.body as QuizIdReturn).quizId;
    // firstUserSession has quizzes: firstQuiz1, firstQuiz12
    // secondUserSession has quizzes: secondQuiz1
  });
 
  describe('Success cases', () => {
    // Test that the return is an empty object on success
    test('check that reqQuizRemove returns empty object', () => {
      let res = reqQuizRemove(secondUserSession, secondQuiz1);
      expect(res.statusCode).toStrictEqual(200);
      expect(res.body).toStrictEqual({});
    });
 
    // Removing the only quiz from a user should result in an empty quiz list
    test('Remove the only quiz so QuizList shows an empty list', () => {
      let res = reqQuizRemove(secondUserSession, secondQuiz1);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizList(secondUserSession);
      expect(res.body).toStrictEqual({
        quizzes: []
      });
    });
 
    // Removing one of two quizzes should leave the other quiz in the list
    test('Remove first quiz so Quizlist shows 1 quiz left', () => {
      let res = reqQuizRemove(firstUserSession, firstQuiz1);
      expect(res.statusCode).toStrictEqual(200);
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
      expect(res.statusCode).toStrictEqual(200);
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
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizRemove(firstUserSession, firstQuiz2);
      expect(res.statusCode).toStrictEqual(200);
      res = reqQuizList(firstUserSession);
      expect(res.body).toStrictEqual({
        quizzes: []
      });
    });
  });
 
  describe('Fail cases', () => {
    // Test that an error is returned for a non-existent user ID
    test('UserId does not exist', () => {
      let res = reqQuizRemove(NON_EXISTENT_USER_ID, secondQuiz1);
      expect(res.statusCode).toStrictEqual(401);
      expect(res.body).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String)
      });
    });
 
    // Test that an error is returned for a non-existent quiz ID
    test('QuizId does not match an existing quiz', () => {
      let res = reqQuizRemove(firstUserSession, NON_EXISTENT_QUIZ_ID);
      expect(res.statusCode).toStrictEqual(403);
 
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });
 
    // Test that an error is returned when the quiz ID does not belong to the user
    test('QuizId does not match the given UserId', () => {
      let res = reqQuizRemove(firstUserSession, secondQuiz1);
      expect(res.statusCode).toStrictEqual(403);
 
      expect(res.body).toStrictEqual({
        error: 'INVALID_QUIZ_ID',
        message: expect.any(String)
      });
    });
  });
});