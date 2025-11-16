import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizQuestionCreate,
  reqQuizGameStart,
} from './wrappers';
import { AuthSuccess, QuizIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test constants
const INVALID_QUIZ_ID = -1;
const INVALID_AUTOSTART_NUM = 51;

const USER_ONE = {
  email: 'test.owner@email.com',
  password: 'Password123!',
  nameFirst: 'Test',
  nameLast: 'Owner',
};

const USER_TWO = {
  email: 'other.user@email.com',
  password: 'AnotherPass123!',
  nameFirst: 'Other',
  nameLast: 'User',
};

const EMPTY = {
  email: 'empty@email.com',
  password: 'Pass123!',
  nameFirst: 'Empty',
  nameLast: 'Quiz',
  nameQuiz: 'Empty Quiz',
  descriptionQuiz: 'no questions',
}

const QUIZ = {
  name: 'General Knowledge Quiz',
  description: 'A fun trivia quiz',
};
const OTHER_QUIZ = {
  name: 'Meow',
  description: 'No meows allowed',
}

const VALID_QUESTION_BODY = {
  question: 'What is 2 + 2?',
  timeLimit: 10,
  points: 5,
  thumbnailUrl: 'http://example.com/image.png',
  answerOptions: [
    { answer: '3', correct: false },
    { answer: '4', correct: true },
  ],
};

describe('POST /v1/admin/quiz/{quizid}/game/start: reqQuizGameStart', () => {
  // Define universal variables
  let session: string;
  let quizId: number;
  let otherQuizId: number;

  beforeEach(() => {
    // Reset application before each test
    reqClear();

    // Register admin user
    const userOne = reqAuthRegister(USER_ONE.email, USER_ONE.password, USER_ONE.nameFirst, USER_ONE.nameLast);
    session = (userOne.body as AuthSuccess).session;

    // Create a quiz
    const quizRes = reqQuizCreate(session, QUIZ.name, QUIZ.description);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create another user with a different quiz
    const userTwo = reqAuthRegister(USER_TWO.email, USER_TWO.password, USER_TWO.nameFirst, USER_TWO.nameLast);
    const otherSession = (userTwo.body as AuthSuccess).session;

    const otherQuizRes = reqQuizCreate(otherSession, OTHER_QUIZ.name, OTHER_QUIZ.description);
    otherQuizId = (otherQuizRes.body as QuizIdReturn).quizId;

    // Add at least one question to the first quiz (so it's valid)
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);
  });

  describe('Success Cases', () => {
    test('Successfully starts a new game and returns gameId', () => {
      const res = reqQuizGameStart(session, quizId, { autoStartNum: 3 });

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({
        gameId: expect.any(Number),
      });
    });

    test('Creates multiple games for the same quiz until limit', () => {
      // Create 10 valid games
      for (let i = 0; i < 10; i++) {
        const res = reqQuizGameStart(session, quizId, { autoStartNum: 1 });

        expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
        expect(res.body).toStrictEqual({ gameId: expect.any(Number) });
      }
    });
  });

  describe('Error Cases', () => {
    // 401 UNAUTHORISED
    test('Returns 401 when session header is missing', () => {
      const res = reqQuizGameStart('', quizId, { autoStartNum: 3 });

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    test('Returns 401 when session is invalid', () => {
      const res = reqQuizGameStart('fake-session', quizId, { autoStartNum: 3 });

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    // 403 INVALID_QUIZ_ID
    test('Returns 403 when quizId does not exist', () => {
      const res = reqQuizGameStart(session, INVALID_QUIZ_ID, { autoStartNum: 3 });

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String),
      });
    });

    test('Returns 403 when quiz belongs to another user', () => {
      const res = reqQuizGameStart(session, otherQuizId, { autoStartNum: 3 });

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String),
      });
    });

    // 400 INVALID_GAME (autoStartNum > 50)
    test('Returns 400 INVALID_GAME when autoStartNum > 50', () => {
      const res = reqQuizGameStart(session, quizId, { autoStartNum: INVALID_AUTOSTART_NUM });

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_GAME,
        message: expect.any(String),
      });
    });

    // 400 QUIZ_IS_EMPTY (quiz has no questions)
    test('Returns 400 QUIZ_IS_EMPTY when quiz has no questions', () => {
      const userRes = reqAuthRegister(EMPTY.email, EMPTY.password, EMPTY.nameFirst, EMPTY.nameLast);
      const emptySession = (userRes.body as AuthSuccess).session;

      const emptyQuizRes = reqQuizCreate(emptySession, EMPTY.nameQuiz, EMPTY.descriptionQuiz);
      const emptyQuizId = (emptyQuizRes.body as QuizIdReturn).quizId;

      const res = reqQuizGameStart(emptySession, emptyQuizId, { autoStartNum: 2 });

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.QUIZ_IS_EMPTY,
        message: expect.any(String),
      });
    });

    // 400 MAX_ACTIVATE_GAMES (more than 10 non-ended games)
    test('Returns 400 MAX_ACTIVATE_GAMES when more than 10 active games exist', () => {
      // Create 10 games successfully
      for (let i = 0; i < 10; i++) {
        const res = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
        expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      }

      // The 11th should fail
      const failRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
      
      expect(failRes.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(failRes.body).toStrictEqual({
        error: ERROR_TYPES.MAX_ACTIVE_GAMES,
        message: expect.any(String),
      });
    });
  });
});
