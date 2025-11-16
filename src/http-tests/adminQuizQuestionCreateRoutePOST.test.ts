import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizInfo,
  reqQuizQuestionCreate,
} from './wrappers';
import { AuthSuccess, QuizIdReturn, QuestionIdReturn, QuizInfo } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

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

const QUIZ_TWO = {
  name: 'Another Quiz',
  description: 'Another desc',
}

// A valid question body for success case testing
const VALID_QUESTION_BODY = {
  question: 'What is the capital of Australia?',
  timeLimit: 10,
  points: 5,
  thumbnailUrl: 'http://valid.com/image.jpg',
  answerOptions: [
    { answer: 'Sydney', correct: false },
    { answer: 'Melbourne', correct: false },
    { answer: 'Canberra', correct: true },
  ]
};

// Test Suite: POST /v1/admin/quiz/{quizid}/question
describe('POST /v1/admin/quiz/{quizid}/question', () => {
  // State variables to hold sessions and IDs created during setup
  let session: string;
  let quizId: number;
  let otherQuizId: number;

  // This block runs before each test to establish a clean and consistent state
  beforeEach(() => {
    reqClear();

    // Register a primary user and create a quiz for them
    const userOneRes = reqAuthRegister(USER_ONE.email, USER_ONE.password, USER_ONE.nameFirst, USER_ONE.nameLast);
    session = (userOneRes.body as AuthSuccess).session;

    const quizOneRes = reqQuizCreate(session, QUIZ_ONE.name, QUIZ_ONE.description);
    quizId = (quizOneRes.body as QuizIdReturn).quizId;

    // Register a secondary user and create a quiz for them to test ownership errors
    const userTwoRes = reqAuthRegister(USER_TWO.email, USER_TWO.password, USER_TWO.nameFirst, USER_TWO.nameLast);
    const otherSession = (userTwoRes.body as AuthSuccess).session;

    const otherQuizRes = reqQuizCreate(otherSession, QUIZ_TWO.name, QUIZ_TWO.description);
    otherQuizId = (otherQuizRes.body as QuizIdReturn).quizId;
  });

  // Success Case Tests (200 OK)
  describe('Success Case Tests', () => {
    // Basic success: check return shape
    test('Returns the correct questionId and a 200 status code on valid creation', () => {
      const res = reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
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
      expect(infoAfterRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
      const quizDetails = infoAfterRes.body as QuizInfo;

      // Check quiz-level properties have been updated
      expect(quizDetails.numQuestions).toStrictEqual(1);
      expect(quizDetails.timeLimit).toStrictEqual(VALID_QUESTION_BODY.timeLimit);
      expect(quizDetails.timeLastEdited).toBeGreaterThanOrEqual(timeBeforeCreation);

      // Check the created question details are correct
      expect(quizDetails.questions).toHaveLength(1);
      const createdQuestion = quizDetails.questions[0];

      // Sort answer options alphabetically to ensure it matches test order
      // We do not sort by answerId because we can't assume answerId is generated in ascending order
      createdQuestion.answerOptions.sort((a, b) => a.answer.localeCompare(b.answer));

      expect(createdQuestion).toStrictEqual({
        questionId: questionId,
        question: VALID_QUESTION_BODY.question,
        timeLimit: VALID_QUESTION_BODY.timeLimit,
        points: VALID_QUESTION_BODY.points,
        thumbnailUrl: VALID_QUESTION_BODY.thumbnailUrl,
        answerOptions: [
          { answerId: expect.any(Number), answer: 'Canberra', correct: true, colour: expect.any(String) },
          { answerId: expect.any(Number), answer: 'Melbourne', correct: false, colour: expect.any(String) },
          { answerId: expect.any(Number), answer: 'Sydney', correct: false, colour: expect.any(String) },
        ]
      });
    });

    test('Successfully creates a second question in a quiz', () => {
      // Create the first question
      reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

      // Create a different second question
      const secondQuestionBody = {
        question: 'Is water wet?',
        timeLimit: 5,
        points: 1,
        thumbnailUrl: 'http://example.com/water.jpg',
        answerOptions: [{ answer: 'Yes', correct: true }, { answer: 'No', correct: false }],
      };
      const createRes = reqQuizQuestionCreate(session, quizId, secondQuestionBody);
      expect(createRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // Verify the quiz state after adding the second question
      const infoAfterRes = reqQuizInfo(session, quizId);
      const quizDetails = infoAfterRes.body as QuizInfo;

      expect(quizDetails.numQuestions).toStrictEqual(2);
      expect(quizDetails.timeLimit).toStrictEqual(VALID_QUESTION_BODY.timeLimit + secondQuestionBody.timeLimit);
    });
  });

  // Error Case Tests
  describe('Error Case Tests', () => {
    // Missing session header should return UNAUTHORISED
    test('Returns UNAUTHORISED when session header is missing', () => {
      const response = reqQuizQuestionCreate('', quizId, VALID_QUESTION_BODY);

      expect(response.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(response.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    // Authentication Errors (401 UNAUTHORISED)
    test('Returns 401 UNAUTHORISED error for an invalid session', () => {
      const invalidSession = 'this-is-not-a-real-session';
      const res = reqQuizQuestionCreate(invalidSession, quizId, VALID_QUESTION_BODY);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(res.body).toStrictEqual({ error: ERROR_TYPES.UNAUTHORISED, message: expect.any(String) });
    });

    // Authorisation Errors (403 INVALID_QUIZ_ID)
    describe('Authorisation Errors (403)', () => {
      test('Returns 403 INVALID_QUIZ_ID error for a non-existent quizId', () => {
        const invalidQuizId = -999;
        const res = reqQuizQuestionCreate(session, invalidQuizId, VALID_QUESTION_BODY);

        expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
        expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_QUIZ_ID, message: expect.any(String) });
      });

      test('Returns 403 INVALID_QUIZ_ID error when quiz is not owned by the user', () => {
        const res = reqQuizQuestionCreate(session, otherQuizId, VALID_QUESTION_BODY);

        expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
        expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_QUIZ_ID, message: expect.any(String) });
      });
    });

    // Input Validation Errors (400)
    describe('Input Validation Errors (400)', () => {
      // Test cases for invalid question string or points
      test.each([
        ['question string is less than 5 characters', { ...VALID_QUESTION_BODY, question: 'abcd' }],
        ['question string is more than 50 characters', { ...VALID_QUESTION_BODY, question: 'a'.repeat(51) }],
        ['points are less than 1', { ...VALID_QUESTION_BODY, points: 0 }],
        ['points are greater than 10', { ...VALID_QUESTION_BODY, points: 11 }],
      ])('Returns 400 INVALID_QUESTION when %s', (desc, body) => {
        const res = reqQuizQuestionCreate(session, quizId, body);

        expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
        expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_QUESTION, message: expect.any(String) });
      });

      // Test cases for invalid answerOptions
      test.each([
        ['less than 2 answers are provided', { ...VALID_QUESTION_BODY, answerOptions: [{ answer: 'A', correct: true }] }],
        ['more than 6 answers are provided', {
          ...VALID_QUESTION_BODY,
          answerOptions: [
            { answer: 'A', correct: true }, { answer: 'B', correct: false }, { answer: 'C', correct: false },
            { answer: 'D', correct: false }, { answer: 'E', correct: false }, { answer: 'F', correct: false },
            { answer: 'G', correct: false },
          ]
        }],
        ['no correct answer is provided', { ...VALID_QUESTION_BODY, answerOptions: VALID_QUESTION_BODY.answerOptions.map(a => ({ ...a, correct: false })) }],
        ['answer strings are duplicates', { ...VALID_QUESTION_BODY, answerOptions: [{ answer: 'Same', correct: true }, { answer: 'Same', correct: false }] }],
        ['an answer string is less than 1 character', { ...VALID_QUESTION_BODY, answerOptions: [{ answer: '', correct: true }, { answer: 'B', correct: false }] }],
        ['an answer string is more than 30 characters', { ...VALID_QUESTION_BODY, answerOptions: [{ answer: 'a'.repeat(31), correct: true }, { answer: 'B', correct: false }] }],
      ])('Returns 400 INVALID_ANSWERS when %s', (desc, body) => {
        const res = reqQuizQuestionCreate(session, quizId, body);
        
        expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
        expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_ANSWERS, message: expect.any(String) });
      });

      // Test cases for invalid timeLimit
      test.each([
        ['timeLimit is not a positive number', { ...VALID_QUESTION_BODY, timeLimit: 0 }],
        ['total quiz timeLimit would exceed 3 minutes', { ...VALID_QUESTION_BODY, timeLimit: 181 }],
      ])('Returns 400 INVALID_TIMELIMIT when %s', (desc, body) => {
        const res = reqQuizQuestionCreate(session, quizId, body);

        expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
        expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_TIMELIMIT, message: expect.any(String) });
      });

      // Test cases for invalid thumbnail URL
      test.each([
        ['thumbnailUrl is an empty string', { ...VALID_QUESTION_BODY, thumbnailUrl: '' }],
        ['thumbnailUrl does not end with a valid filetype', { ...VALID_QUESTION_BODY, thumbnailUrl: 'http://example.com/image.gif' }],
        ['thumbnailUrl does not start with a valid protocol', { ...VALID_QUESTION_BODY, thumbnailUrl: 'ftp://example.com/image.png' }],
      ])('Returns 400 INVALID_THUMBNAIL when %s', (desc, body) => {
        const res = reqQuizQuestionCreate(session, quizId, body);

        expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
        expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_THUMBNAIL, message: expect.any(String) });
      });
    });
  });
});
