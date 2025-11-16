import { reqUserDetails, reqAuthRegister, reqClear, reqQuizCreate, reqQuizList, reqQuizQuestionCreate } from './wrappers';
import { AuthSuccess, QuizIdReturn, QuestionIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'John';
const VALID_NAME_LAST = 'Smith';

const VALID_EMAIL2 = 'imcool@example.com';
const VALID_PASSWORD2 = 'Coolboys123';
const VALID_NAME_FIRST2 = 'Bryan';
const VALID_NAME_LAST2 = 'Thaseues';

describe('DELETE /v1/clear: reqClear', () => {
  beforeEach(() => {
    reqClear();
  });

  describe('Success Cases', () => {
    test('Clear returns an empty object, when called with unpopulated users and quizzes', () => {
      const res = reqClear();

      // Success
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // expect the empty object as described in swagger file.
      expect(res.body).toStrictEqual({});
    });

    test('Clear can be called multiple times without error', () => {
      // called clear first time should expect it to be working fine
      expect(reqClear().statusCode).toStrictEqual(HTTP_STATUS.OK);

      // called clear second time with no intermediate steps and should still work
      expect(reqClear().statusCode).toStrictEqual(HTTP_STATUS.OK);
    });

    test('Clear allows new users to register after clearing', () => {
      // register user 1
      reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      // clear
      reqClear();

      // register the same user as before. Should work since after clear everything should be reset
      const newReg = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      expect(newReg.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(newReg.body).toStrictEqual({
        session: expect.any(String),
      });
    });
  });

  describe('Error Cases', () => {
    test('Sessions before clear are invalid after clear', () => {
      const regRes = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );
      const session = (regRes.body as AuthSuccess).session;

      reqClear();

      const detailsRes = reqUserDetails(session);
      expect(detailsRes.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);

      expect(detailsRes.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });
  });

  describe('Side Effect Cases', () => {
    // just testing that this effects other functionality
    test('After clear, newly registered users have no quizzes', () => {
      const regRes = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      const session = (regRes.body as AuthSuccess).session;

      // create quiz with seesion
      const quizRes = reqQuizCreate(session, 'Rando Quiz', 'A vert important quiz description');
      expect(quizRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // clear the quiz and user who made it
      reqClear();

      // register same user again
      const newReg = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      // though same person diff session
      const newSession = (newReg.body as AuthSuccess).session;

      // even though same person since cleared lost everything before it
      const quizzes = reqQuizList(newSession);
      expect(quizzes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(quizzes.body).toStrictEqual({ quizzes: [] });
    });

    test('Clear removes multiple users and quizzes', () => {
      // Register user 1
      const regOne = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      // Add quiz for user 1
      const sessionOne = (regOne.body as AuthSuccess).session;
      reqQuizCreate(sessionOne, 'Quiz 1', 'Desc 1');

      // Register user 2
      const regTwo = reqAuthRegister(
        VALID_EMAIL2,
        VALID_PASSWORD2,
        VALID_NAME_FIRST2,
        VALID_NAME_LAST2
      );

      // Add quiz for user 2
      const sessionTwo = (regTwo.body as AuthSuccess).session;
      reqQuizCreate(sessionTwo, 'Quiz 2', 'Desc 2');

      // clear
      reqClear();

      // re register user 1 and 2

      const newRegOne = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      const newRegTwo = reqAuthRegister(
        VALID_EMAIL2,
        VALID_PASSWORD2,
        VALID_NAME_FIRST2,
        VALID_NAME_LAST2
      );

      // get sessions of re registered users
      const newSessionOne = (newRegOne.body as AuthSuccess).session;
      const newSessionTwo = (newRegTwo.body as AuthSuccess).session;

      // Should be that their quizzes have been wiped
      expect(reqQuizList(newSessionOne).body).toStrictEqual({ quizzes: [] });
      expect(reqQuizList(newSessionTwo).body).toStrictEqual({ quizzes: [] });
    });

    // Test that clear resets all data, including questions and internal ID counters
    test('Clear removes quizzes with questions and resets ID counters', () => {
      // Register a user and create a quiz with a question
      const regRes = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );
      const session = (regRes.body as AuthSuccess).session;
      const quizRes = reqQuizCreate(session, 'Quiz with Questions', 'Test desc');
      const firstQuizId = (quizRes.body as QuizIdReturn).quizId;
      const questionRes = reqQuizQuestionCreate(session, firstQuizId, {
        question: 'A test question?',
        timeLimit: 5,
        points: 2,
        thumbnailUrl: 'http://valid.com/image.png',
        answerOptions: [{ answer: 'Yes', correct: true }, { answer: 'No', correct: false }]
      });
      const firstQuestionId = (questionRes.body as QuestionIdReturn).questionId;

      // Now clear the application state
      reqClear();

      // Register a new user (can be the same details, should be treated as new)
      const newRegRes = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );
      const newSession = (newRegRes.body as AuthSuccess).session;

      // Create a new quiz and expect the ID to be the same as the first one, implying the counter was reset
      const newQuizRes = reqQuizCreate(newSession, 'New Quiz After Clear', 'New desc');
      expect(newQuizRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(newQuizRes.body).toStrictEqual({ quizId: firstQuizId });
      const newQuizId = (newQuizRes.body as QuizIdReturn).quizId;

      // Create a new question and expect its ID to also be reset
      const newQuestionRes = reqQuizQuestionCreate(newSession, newQuizId, {
        question: 'Another test question?',
        timeLimit: 10,
        points: 5,
        thumbnailUrl: 'http://valid.com/image.jpg',
        answerOptions: [{ answer: 'A', correct: true }, { answer: 'B', correct: false }]
      });
      expect(newQuestionRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(newQuestionRes.body).toStrictEqual({ questionId: firstQuestionId });
    });
  });
});
