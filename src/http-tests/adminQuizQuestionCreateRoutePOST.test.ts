import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizInfo,
  reqQuizQuestionCreate,
} from './wrappers';
import { AuthSuccess, QuizIdReturn, QuestionIdReturn, QuizInfo } from '../interfaces';

// Reusable Test Data
// User details for creating test accounts
const USER_ONE = {
  email: 'test.user@email.com',
  password: 'Password123!',
  nameFirst: 'Test',
  nameLast: 'User',
};

const USER_TWO = {
  email: 'another.user@email.com',
  password: 'AnotherPassword123!',
  nameFirst: 'Another',
  nameLast: 'User',
};

// Quiz details for setup
const QUIZ_ONE = {
  name: 'My First Quiz',
  description: 'A quiz about general knowledge.',
};

// A valid question body for success case testing
const VALID_QUESTION_BODY = {
  question: 'What is the capital of Australia?',
  duration: 10,
  points: 5,
  thumbnailUrl: 'http://valid.com/image.jpg',
  answers: [
    { answer: 'Sydney', correct: false },
    { answer: 'Melbourne', correct: false },
    { answer: 'Canberra', correct: true },
  ]
};

// Test Suite: POST /v1/admin/quiz/{quizid}/question
describe('POST /v1/admin/quiz/{quizid}/question: reqQuizQuestionCreate', () => {
  // State variables to hold sessions and IDs created during setup
  let session: string;
  let quizId: number;
  let otherQuizId: number;

  // This block runs before each test to establish a clean and consistent state
  beforeEach(() => {
    reqClear();
    // Register a primary user and create a quiz for them
    const userOneRes = reqAuthRegister(
      USER_ONE.email, USER_ONE.password, USER_ONE.nameFirst, USER_ONE.nameLast
    );
    session = (userOneRes.body as AuthSuccess).session;
    const quizOneRes = reqQuizCreate(session, QUIZ_ONE.name, QUIZ_ONE.description);
    quizId = (quizOneRes.body as QuizIdReturn).quizId;

    // Register a secondary user and create a quiz for them to test ownership errors
    const userTwoRes = reqAuthRegister(
      USER_TWO.email, USER_TWO.password, USER_TWO.nameFirst, USER_TWO.nameLast
    );
    const otherSession = (userTwoRes.body as AuthSuccess).session;
    const otherQuizRes = reqQuizCreate(otherSession, 'Another Quiz', 'Another desc');
    otherQuizId = (otherQuizRes.body as QuizIdReturn).quizId;
  });

  // Success Case Tests (200 OK)
  describe('Success Case Tests', () => {
    // Basic success: check return shape
    test('Returns the correct questionId and a 200 status code on valid creation', () => {
      const res = reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

      expect(res.statusCode).toBe(200);
      expect(res.body).toStrictEqual({
        questionId: expect.any(Number),
      });
    });

    // Side effect verification: check that the quiz state is updated correctly
    test('Correctly updates quiz details after adding a question', () => {
      // Get quiz info before to check timeLastEdited update
      const infoBeforeRes = reqQuizInfo(session, quizId);
      const timeBeforeCreation = (infoBeforeRes.body as QuizInfo).timeLastEdited;

      // Create the new question
      const createRes = reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);
      const questionId = (createRes.body as QuestionIdReturn).questionId;

      // Fetch the updated quiz info to verify changes
      const infoAfterRes = reqQuizInfo(session, quizId);
      expect(infoAfterRes.statusCode).toBe(200);
      const quizDetails = infoAfterRes.body as QuizInfo;

      // Check quiz-level properties have been updated
      expect(quizDetails.numQuestions).toBe(1);
      expect(quizDetails.duration).toBe(VALID_QUESTION_BODY.duration);
      expect(quizDetails.timeLastEdited).toBeGreaterThanOrEqual(timeBeforeCreation);

      // Check the created question details are correct
      expect(quizDetails.questions).toHaveLength(1);
      const createdQuestion = quizDetails.questions[0];
      expect(createdQuestion).toMatchObject({
        questionId: questionId,
        question: VALID_QUESTION_BODY.question,
        duration: VALID_QUESTION_BODY.duration,
        points: VALID_QUESTION_BODY.points,
        thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
      });

      // Verify the answers array is also correct
      expect(createdQuestion.answers).toHaveLength(VALID_QUESTION_BODY.answers.length);
      expect(createdQuestion.answers).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ answer: 'Canberra', correct: true }),
          expect.objectContaining({ answer: 'Sydney', correct: false }),
        ])
      );
    });
  });

  // Error Case Tests
  describe('Error Case Tests', () => {
    // Authentication Errors (401 UNAUTHORISED)
    test('Returns 401 UNAUTHORISED error for an invalid session', () => {
      const invalidSession = 'this-is-not-a-real-session';
      const res = reqQuizQuestionCreate(invalidSession, quizId, VALID_QUESTION_BODY);

      expect(res.statusCode).toBe(401);
      expect(res.body).toStrictEqual({ error: 'UNAUTHORISED', message: expect.any(String) });
    });

    // Authorisation Errors (403 INVALID_QUIZ_ID)
    describe('Authorisation Errors (403)', () => {
      test('Returns 403 INVALID_QUIZ_ID error for a non-existent quizId', () => {
        const invalidQuizId = -999;
        const res = reqQuizQuestionCreate(session, invalidQuizId, VALID_QUESTION_BODY);

        expect(res.statusCode).toBe(403);
        expect(res.body).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
      });

      test('Returns 403 INVALID_QUIZ_ID error when quiz is not owned by the user', () => {
        const res = reqQuizQuestionCreate(session, otherQuizId, VALID_QUESTION_BODY);

        expect(res.statusCode).toBe(403);
        expect(res.body).toStrictEqual({ error: 'INVALID_QUIZ_ID', message: expect.any(String) });
      });
    });

    // Input Validation Errors (400)
    describe('Input Validation Errors (400)', () => {
      // Test cases for invalid question string or points
      test('Returns 400 INVALID_QUESTION when question string is less than 5 characters', () => {
        const body = { ...VALID_QUESTION_BODY, question: 'abcd' };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
      });

      test('Returns 400 INVALID_QUESTION when question string is more than 50 characters', () => {
        const body = { ...VALID_QUESTION_BODY, question: 'a'.repeat(51) };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
      });

      test('Returns 400 INVALID_QUESTION when points are less than 1', () => {
        const body = { ...VALID_QUESTION_BODY, points: 0 };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
      });

      test('Returns 400 INVALID_QUESTION when points are greater than 10', () => {
        const body = { ...VALID_QUESTION_BODY, points: 11 };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_QUESTION', message: expect.any(String) });
      });

      // Test cases for invalid answers
      test('Returns 400 INVALID_ANSWERS when less than 2 answers are provided', () => {
        const body = {
          ...VALID_QUESTION_BODY,
          answers: [{ answer: 'A', correct: true }]
        };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
      });

      test('Returns 400 INVALID_ANSWERS when more than 6 answers are provided', () => {
        const body = {
          ...VALID_QUESTION_BODY,
          answers: [
            { answer: 'A', correct: true }, { answer: 'B', correct: false }, { answer: 'C', correct: false },
            { answer: 'D', correct: false }, { answer: 'E', correct: false }, { answer: 'F', correct: false },
            { answer: 'G', correct: false }
          ]
        };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
      });

      test('Returns 400 INVALID_ANSWERS when no correct answer is provided', () => {
        const body = {
          ...VALID_QUESTION_BODY,
          answers: VALID_QUESTION_BODY.answers.map(a => ({ ...a, correct: false }))
        };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
      });

      test('Returns 400 INVALID_ANSWERS when answer strings are duplicates', () => {
        const body = {
          ...VALID_QUESTION_BODY,
          answers: [{ answer: 'Same', correct: true }, { answer: 'Same', correct: false }]
        };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
      });

      test('Returns 400 INVALID_ANSWERS when an answer string is less than 1 character', () => {
        const body = {
          ...VALID_QUESTION_BODY,
          answers: [{ answer: '', correct: true }, { answer: 'B', correct: false }]
        };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
      });

      test('Returns 400 INVALID_ANSWERS when an answer string is more than 30 characters', () => {
        const body = {
          ...VALID_QUESTION_BODY,
          answers: [{ answer: 'a'.repeat(31), correct: true }, { answer: 'B', correct: false }]
        };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_ANSWERS', message: expect.any(String) });
      });

      // Test cases for invalid duration
      test('Returns 400 INVALID_TIMELIMIT when duration is not a positive number', () => {
        const body = { ...VALID_QUESTION_BODY, duration: 0 };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_TIMELIMIT', message: expect.any(String) });
      });

      test('Returns 400 INVALID_TIMELIMIT when total quiz duration would exceed 3 minutes', () => {
        const body = { ...VALID_QUESTION_BODY, duration: 181 };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_TIMELIMIT', message: expect.any(String) });
      });

      // Test cases for invalid thumbnail URL
      test('Returns 400 INVALID_THUMBNAIL when thumbnailUrl is an empty string', () => {
        const body = { ...VALID_QUESTION_BODY, thumbnailUrl: '' };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
      });

      test('Returns 400 INVALID_THUMBNAIL when thumbnailUrl does not end with a valid filetype', () => {
        const body = { ...VALID_QUESTION_BODY, thumbnailUrl: 'http://example.com/image.gif' };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
      });

      test('Returns 400 INVALID_THUMBNAIL when thumbnailUrl does not start with a valid protocol', () => {
        const body = { ...VALID_QUESTION_BODY, thumbnailUrl: 'ftp://example.com/image.png' };
        const res = reqQuizQuestionCreate(session, quizId, body);
        expect(res.statusCode).toBe(400);
        expect(res.body).toStrictEqual({ error: 'INVALID_THUMBNAIL', message: expect.any(String) });
      });
    });
  });
});
