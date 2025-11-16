import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizInfo,
  reqQuizQuestionCreate
} from './wrappers';

import { AuthSuccess, QuizIdReturn, QuizInfo, ErrorObject, QuestionIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Reusable test data variables
const VALID_EMAIL = 'test@gmail.com';
const VALID_PASSWORD = 'Password123#';
const VALID_FIRST_NAME = 'Mahd';
const VALID_LAST_NAME = 'Zahid';

const VALID_EMAIL_USER1 = 'test1@gmail.com';
const VALID_FIRST_NAME_USER1 = 'George';
const VALID_LAST_NAME_USER1 = 'Jacob';
const VALID_EMAIL_USER2 = 'test2@gmail.com';
const VALID_FIRST_NAME_USER2 = 'Hyder';
const VALID_LAST_NAME_USER2 = 'Shah';

const QUIZ_NAME = 'Sample Quiz';
const QUIZ_DESCRIPTION = 'This is a sample quiz description';
const QUIZ_NAME1 = 'Quiz 1';
const QUIZ_DESCRIPTION1 = 'Sample quiz 1 description';
const QUIZ_NAME2 = 'Quiz 2';
const QUIZ_DESCRIPTION2 = 'Sample quiz 2 description';
const QUIZ_DESCRIPTION_EMPTY = '';

const INVALID_QUIZ_ID = 9999;

// TEST SUITE: GET /v1/admin/quiz/:quizid
describe('GET /v1/admin/quiz/:quizid', () => {
  // Reset state before each test
  beforeEach(() => {
    const res = reqClear();
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
  });

  // Success Cases
  test('Returns correct quiz info for a valid user and quiz', () => {
    const userRes = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
    const session = (userRes.body as AuthSuccess).session as string;

    const quizRes = reqQuizCreate(session, QUIZ_NAME, QUIZ_DESCRIPTION);
    const quizId = (quizRes.body as QuizIdReturn).quizId as number;

    const resultRes = reqQuizInfo(session, quizId);
    const result = resultRes.body as QuizInfo;

    expect(resultRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(result).toStrictEqual({
      quizId,
      name: QUIZ_NAME,
      description: QUIZ_DESCRIPTION,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      numQuestions: 0,
      questions: [],
      thumbnailUrl: '',
      timeLimit: 0,
    });
  });

  test('Returns correct quiz info even if description is empty', () => {
    const userRes = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
    const session = (userRes.body as AuthSuccess).session as string;

    const quizRes = reqQuizCreate(session, QUIZ_NAME, QUIZ_DESCRIPTION_EMPTY);
    const quizId = (quizRes.body as QuizIdReturn).quizId as number;

    const resultRes = reqQuizInfo(session, quizId);
    const result = resultRes.body as QuizInfo;

    expect(resultRes.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(result).toStrictEqual({
      quizId,
      name: QUIZ_NAME,
      description: QUIZ_DESCRIPTION_EMPTY,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      numQuestions: 0,
      questions: [],
      thumbnailUrl: '',
      timeLimit: 0,
    });
  });

  test('Multiple quizzes for same user can be retrieved correctly', () => {
    const userRes = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
    const session = (userRes.body as AuthSuccess).session as string;

    const quizRes1 = reqQuizCreate(session, QUIZ_NAME1, QUIZ_DESCRIPTION1);
    const quizRes2 = reqQuizCreate(session, QUIZ_NAME2, QUIZ_DESCRIPTION2);
    const quizId1 = (quizRes1.body as QuizIdReturn).quizId as number;
    const quizId2 = (quizRes2.body as QuizIdReturn).quizId as number;

    const resultRes1 = reqQuizInfo(session, quizId1);
    const resultRes2 = reqQuizInfo(session, quizId2);
    const result1 = resultRes1.body as QuizInfo;
    const result2 = resultRes2.body as QuizInfo;

    expect(resultRes1.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect(resultRes2.statusCode).toStrictEqual(HTTP_STATUS.OK);

    expect(result1).toStrictEqual({
      quizId: quizId1,
      name: QUIZ_NAME1,
      description: QUIZ_DESCRIPTION1,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      numQuestions: 0,
      questions: [],
      thumbnailUrl: '',
      timeLimit: 0,
    });

    expect(result2).toStrictEqual({
      quizId: quizId2,
      name: QUIZ_NAME2,
      description: QUIZ_DESCRIPTION2,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      numQuestions: 0,
      questions: [],
      thumbnailUrl: '',
      timeLimit: 0,
    });
  });

  // New test for a quiz with multiple questions
  test('Returns correct quiz info for a quiz with multiple questions', () => {
    const userRes = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
    const session = (userRes.body as AuthSuccess).session as string;

    const quizRes = reqQuizCreate(session, QUIZ_NAME, QUIZ_DESCRIPTION);
    const quizId = (quizRes.body as QuizIdReturn).quizId as number;

    // Create two questions for the quiz
    const questionBody1 = {
      question: 'What is the capital of France?',
      timeLimit: 20,
      points: 5,
      thumbnailUrl: 'http://example.com/paris.jpg',
      answerOptions: [{ answer: 'Paris', correct: true }, { answer: 'London', correct: false }]
    };
    const questionBody2 = {
      question: 'Which planet is known as the Red Planet?',
      timeLimit: 15,
      points: 4,
      thumbnailUrl: 'http://example.com/mars.jpg',
      answerOptions: [{ answer: 'Mars', correct: true }, { answer: 'Jupiter', correct: false }]
    };
    const question1Res = reqQuizQuestionCreate(session, quizId, questionBody1);
    const question2Res = reqQuizQuestionCreate(session, quizId, questionBody2);
    const question1Id = (question1Res.body as QuestionIdReturn).questionId;
    const question2Id = (question2Res.body as QuestionIdReturn).questionId;

    const resultRes = reqQuizInfo(session, quizId);
    const result = resultRes.body as QuizInfo;

    expect(resultRes.statusCode).toStrictEqual(HTTP_STATUS.OK);

    // Sort questions by question text and answers by answer text to ensure deterministic test
    result.questions.sort((a, b) => a.question.localeCompare(b.question));
    result.questions.forEach(q => q.answerOptions.sort((a, b) => a.answer.localeCompare(b.answer)));

    expect(result).toStrictEqual({
      quizId,
      name: QUIZ_NAME,
      description: QUIZ_DESCRIPTION,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      numQuestions: 2,
      timeLimit: 35, // 20 + 15
      thumbnailUrl: '',
      questions: [
        {
          questionId: question1Id,
          question: 'What is the capital of France?',
          timeLimit: 20,
          points: 5,
          thumbnailUrl: 'http://example.com/paris.jpg',
          answerOptions: [
            { answerId: expect.any(Number), answer: 'London', colour: expect.any(String), correct: false },
            { answerId: expect.any(Number), answer: 'Paris', colour: expect.any(String), correct: true },
          ]
        },
        {
          questionId: question2Id,
          question: 'Which planet is known as the Red Planet?',
          timeLimit: 15,
          points: 4,
          thumbnailUrl: 'http://example.com/mars.jpg',
          answerOptions: [
            { answerId: expect.any(Number), answer: 'Jupiter', colour: expect.any(String), correct: false },
            { answerId: expect.any(Number), answer: 'Mars', colour: expect.any(String), correct: true },
          ]
        },
      ]
    });
  });

  // Error Cases
  test('Returns UNAUTHORISED if session is invalid', () => {
    const resultRes = reqQuizInfo('invalid-session', INVALID_QUIZ_ID);
    const result = resultRes.body as ErrorObject;

    expect(resultRes.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
    expect(result).toStrictEqual({
      error: ERROR_TYPES.UNAUTHORISED,
      message: expect.any(String)
    });
  });

  test('Returns INVALID_QUIZ_ID if quiz does not exist', () => {
    const userRes = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
    const session = (userRes.body as AuthSuccess).session as string;

    const resultRes = reqQuizInfo(session, INVALID_QUIZ_ID);
    const result = resultRes.body as ErrorObject;

    expect(resultRes.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_ID,
      message: expect.any(String)
    });
  });

  test('Returns INVALID_QUIZ_ID if quiz exists but belongs to another user', () => {
    const user1Res = reqAuthRegister(VALID_EMAIL_USER1, VALID_PASSWORD, VALID_FIRST_NAME_USER1, VALID_LAST_NAME_USER1);
    const session1 = (user1Res.body as AuthSuccess).session as string;

    const user2Res = reqAuthRegister(VALID_EMAIL_USER2, VALID_PASSWORD, VALID_FIRST_NAME_USER2, VALID_LAST_NAME_USER2);
    const session2 = (user2Res.body as AuthSuccess).session as string;

    const quizRes = reqQuizCreate(session1, QUIZ_NAME, QUIZ_DESCRIPTION);
    const quizId = (quizRes.body as QuizIdReturn).quizId as number;

    const resultRes = reqQuizInfo(session2, quizId);
    const result = resultRes.body as ErrorObject;

    expect(resultRes.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
    expect(result).toStrictEqual({
      error: ERROR_TYPES.INVALID_QUIZ_ID,
      message: expect.any(String)
    });
  });
});
