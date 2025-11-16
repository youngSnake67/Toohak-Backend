import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizQuestionCreate,
  reqQuizQuestionUpdate,
  reqQuizInfo
} from './wrappers';
import {
  AuthSuccess,
  QuizIdReturn,
  ErrorObject,
  QuizInfo,
} from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// --- User setup constants ---
const USER_EMAIL = 'kim@unsw.edu.au';
const USER_PASSWORD = 'Password123!';
const NAME_FIRST = 'Kim';
const NAME_LAST = 'Chhoeu';

// --- Quiz setup constants ---
const QUIZ_NAME = 'Sample Quiz';
const QUIZ_DESC = 'Quiz for question update tests';

// --- Question setup constants ---
const VALID_QUESTION_BODY = {
  question: 'What is 2 + 2?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: '4', correct: true },
    { answer: '3', correct: false },
  ],
  thumbnailUrl: 'https://example.com/thumb.jpg',
};

const UPDATED_QUESTION_BODY = {
  question: 'What is 3 + 3?',
  timeLimit: 15,
  points: 10,
  answerOptions: [
    { answer: '6', correct: true },
    { answer: '5', correct: false },
  ],
  thumbnailUrl: 'https://example.com/newthumb.jpg',
};

// --- Invalid test constants ---
const INVALID_SESSION = 'invalid-session';
const INVALID_QUIZ_ID = 999;
const INVALID_QUESTION_ID = 999;

describe('PUT /v1/admin/quiz/:quizid/question/:questionid', () => {
  let session: string;
  let quizId: number;
  let questionId: number;

  beforeEach(() => {
    reqClear();

    const registerRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    session = (registerRes.body as AuthSuccess).session;

    const quizRes = reqQuizCreate(session, QUIZ_NAME, QUIZ_DESC);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    const questionRes = reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);
    expect(questionRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

    const infoRes = reqQuizInfo(session, quizId);
    questionId = (infoRes.body as QuizInfo).questions[0].questionId;
  });

  // --- SUCCESS CASE ---
  test('Successfully updates question with valid inputs', () => {
    const res = reqQuizQuestionUpdate(session, quizId, questionId, UPDATED_QUESTION_BODY);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(res.body).toStrictEqual({});

    const infoRes = reqQuizInfo(session, quizId);
    const updatedQuestion = (infoRes.body as QuizInfo).questions.find(q => q.questionId === questionId);

    // Ensure type safety for updatedQuestion
    expect(updatedQuestion).toBeDefined();
    if (updatedQuestion) {
      updatedQuestion.answerOptions.sort((a, b) => a.answer.localeCompare(b.answer));
    }

    expect(updatedQuestion).toStrictEqual({
      questionId: questionId,
      question: UPDATED_QUESTION_BODY.question,
      timeLimit: UPDATED_QUESTION_BODY.timeLimit,
      points: UPDATED_QUESTION_BODY.points,
      thumbnailUrl: UPDATED_QUESTION_BODY.thumbnailUrl,
      answerOptions: [
        {
          answerId: expect.any(Number),
          answer: '5',
          correct: false,
          colour: expect.any(String),
        },
        {
          answerId: expect.any(Number),
          answer: '6',
          correct: true,
          colour: expect.any(String),
        }
      ]
    });
  });

  // --- ERROR CASES ---

  // --- 401 UNAUTHORISED ---
  test('Returns UNAUTHORISED when session header is missing', () => {
    const response = reqQuizQuestionUpdate('', quizId, questionId, UPDATED_QUESTION_BODY);

    expect(response.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
    expect(response.body).toStrictEqual({
      error: ERROR_TYPES.UNAUTHORISED,
      message: expect.any(String),
    });
  });
  test('Fails with UNAUTHORISED when session is invalid', () => {
    const res = reqQuizQuestionUpdate(INVALID_SESSION, quizId, questionId, UPDATED_QUESTION_BODY);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.UNAUTHORISED,
      message: expect.any(String),
    });
  });

  // --- 403 INVALID_QUIZ_ID ---
  test('Fails with INVALID_QUIZ_ID when quiz does not exist', () => {
    const res = reqQuizQuestionUpdate(session, INVALID_QUIZ_ID, questionId, UPDATED_QUESTION_BODY);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_ID,
      message: expect.any(String),
    });
  });

  test('Fails when a user tries to update a question from another user’s quiz', () => {
    const otherRes = reqAuthRegister('other@unsw.edu.au', 'Password123!', 'Other', 'User');
    const otherSession = (otherRes.body as AuthSuccess).session;

    const res = reqQuizQuestionUpdate(otherSession, quizId, questionId, UPDATED_QUESTION_BODY);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_ID,
      message: expect.any(String),
    });
  });

  // --- 400 INPUT VALIDATION ERRORS ---
  describe('Input validation errors (400)', () => {
    // INVALID_QUESTION_ID
    test('Fails with INVALID_QUESTION_ID when question does not exist in the quiz', () => {
      const res = reqQuizQuestionUpdate(session, quizId, INVALID_QUESTION_ID, UPDATED_QUESTION_BODY);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body as ErrorObject).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUESTION_ID,
        message: expect.any(String),
      });
    });

    // INVALID_QUESTION
    test.each([
      ['question too short', { ...UPDATED_QUESTION_BODY, question: 'abcd' }],
      ['question too long', { ...UPDATED_QUESTION_BODY, question: 'a'.repeat(51) }],
      ['points too low', { ...UPDATED_QUESTION_BODY, points: 0 }],
      ['points too high', { ...UPDATED_QUESTION_BODY, points: 11 }],
    ])('Returns INVALID_QUESTION when %s', (desc, body) => {
      const res = reqQuizQuestionUpdate(session, quizId, questionId, body);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_QUESTION, message: expect.any(String) });
    });

    // INVALID_ANSWERS
    test.each([
      ['less than 2 answers', { ...UPDATED_QUESTION_BODY, answerOptions: [{ answer: 'A', correct: true }] }],
      ['more than 6 answers', {
        ...UPDATED_QUESTION_BODY,
        answerOptions: [
          { answer: 'A', correct: true }, { answer: 'B', correct: false },
          { answer: 'C', correct: false }, { answer: 'D', correct: false },
          { answer: 'E', correct: false }, { answer: 'F', correct: false },
          { answer: 'G', correct: false },
        ]
      }],
      ['no correct answers', {
        ...UPDATED_QUESTION_BODY,
        answerOptions: [
          { answer: 'A', correct: false }, { answer: 'B', correct: false }
        ]
      }],
      ['duplicate answer strings', {
        ...UPDATED_QUESTION_BODY,
        answerOptions: [
          { answer: 'Same', correct: true }, { answer: 'Same', correct: false }
        ]
      }],
      ['answer too short', {
        ...UPDATED_QUESTION_BODY,
        answerOptions: [
          { answer: '', correct: true }, { answer: 'B', correct: false }
        ]
      }],
      ['answer too long', {
        ...UPDATED_QUESTION_BODY,
        answerOptions: [
          { answer: 'a'.repeat(31), correct: true }, { answer: 'B', correct: false }
        ]
      }],
    ])('Returns INVALID_ANSWERS when %s', (desc, body) => {
      const res = reqQuizQuestionUpdate(session, quizId, questionId, body);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_ANSWERS, message: expect.any(String) });
    });

    // INVALID_TIMELIMIT
    test.each([
      ['timeLimit not positive', { ...UPDATED_QUESTION_BODY, timeLimit: 0 }],
      ['total timeLimit exceeds 180', { ...UPDATED_QUESTION_BODY, timeLimit: 181 }],
    ])('Returns INVALID_TIMELIMIT when %s', (desc, body) => {
      const res = reqQuizQuestionUpdate(session, quizId, questionId, body);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_TIMELIMIT, message: expect.any(String) });
    });

    // INVALID_THUMBNAIL
    test.each([
      ['empty thumbnail', { ...UPDATED_QUESTION_BODY, thumbnailUrl: '' }],
      ['invalid extension', { ...UPDATED_QUESTION_BODY, thumbnailUrl: 'http://example.com/img.gif' }],
      ['invalid protocol', { ...UPDATED_QUESTION_BODY, thumbnailUrl: 'ftp://example.com/img.jpg' }],
    ])('Returns INVALID_THUMBNAIL when %s', (desc, body) => {
      const res = reqQuizQuestionUpdate(session, quizId, questionId, body);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({ error: ERROR_TYPES.INVALID_THUMBNAIL, message: expect.any(String) });
    });
  });
});
