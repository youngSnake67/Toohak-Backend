import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizInfo,
  reqQuizQuestionCreate,
  reqQuizGameStart,
  reqPlayerJoin,
  reqQuizGameStateUpdate,
  reqPlayerSubmitAnswer,
  reqPlayerQuestionResults,
} from './wrappers';
import {
  AuthSuccess,
  QuizIdReturn,
  GameIdReturn,
  PlayerIdReturn,
  ErrorObject,
  QuizInfo,
  QuestionResult,
} from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES, GAME_ACTIONS } from '../constants';

// Main user variables
const USER_EMAIL = 'z5476687@unsw.edu.au';
const USER_PASSWORD = 'Iamkimchhoeu123';
const NAME_FIRST = 'Kim';
const NAME_LAST = 'Chhoeu';

// Test specific variables
const PLAYER_NAME_1 = 'Gapesh';
const PLAYER_NAME_2 = 'Singh';
const VALID_QUIZ_NAME = 'Quiz name';
const VALID_QUIZ_DESC = 'Quiz description';
const VALID_QUESTION_BODY = {
  question: 'What is capital of Australia?',
  timeLimit: 5,
  points: 10,
  thumbnailUrl: 'http://google.com/some/image/path.jpg',
  answerOptions: [
    { answer: 'Sydney', correct: false },
    { answer: 'Canberra', correct: true },
    { answer: 'Melbourne', correct: false },
  ],
};
const INVALID_PLAYER_ID = -1;
const INVALID_POSITION = -1;

/**
 * Helper function to advance a game to the ANSWER_SHOW state for the first question
 *
 * @param session - Admin's session id
 * @param quizId - Quiz id
 * @param gameId - Game id
 *
 * @returns - nothing, is a void function
 */
const advanceGameToAnswerShow = (session: string, quizId: number, gameId: number) => {
  reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);
  reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);
};

describe('Success test cases', () => {
  // Define universal variables
  let session: string;
  let quizId: number;
  let gameId: number;
  let questionId: number;
  let playerId1: number;
  let correctAnswerId: number;
  let incorrectAnswerId: number;

  // Set up a game before each test
  beforeEach(() => {
    // Clear application state
    reqClear();

    // Register admin user
    const adminRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    session = (adminRes.body as AuthSuccess).session;

    // Create a quiz
    const quizRes = reqQuizCreate(session, VALID_QUIZ_NAME, VALID_QUIZ_DESC);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create a question
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    // Fetch quiz info
    const quizInfoRes = reqQuizInfo(session, quizId);
    const quizInfo = quizInfoRes.body as QuizInfo;

    // Fetch the the id of correct and incorrect answers
    questionId = quizInfo.questions[0].questionId;
    correctAnswerId = (quizInfo.questions[0].answerOptions.find(a => a.correct)!).answerId;
    incorrectAnswerId = (quizInfo.questions[0].answerOptions.find(a => !a.correct)!).answerId;

    // Start the game
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
    gameId = (gameRes.body as GameIdReturn).gameId;

    // Make gapesh player 1 join
    const player1Res = reqPlayerJoin(gameId, PLAYER_NAME_1);
    playerId1 = (player1Res.body as PlayerIdReturn).playerId;
  });

  test('Successfully returns results when not all players are correct', () => {
    // Player 2 joins and answers incorrectly
    const player2Res = reqPlayerJoin(gameId, PLAYER_NAME_2);
    const playerId2 = (player2Res.body as PlayerIdReturn).playerId;

    // Advance to QUESTION_OPEN state
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Player 1 answers correctly, Player 2 answers incorrectly
    reqPlayerSubmitAnswer(playerId1, 1, [correctAnswerId]);
    reqPlayerSubmitAnswer(playerId2, 1, [incorrectAnswerId]);

    // Advance to ANSWER_SHOW state
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);

    // Call main function
    const res = reqPlayerQuestionResults(playerId1, 1);
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = res.body as QuestionResult;

    expect(resultsBody).toStrictEqual({
      questionId: questionId,
      playersCorrect: [PLAYER_NAME_1],
      averageAnswerTime: expect.any(Number),
      percentCorrect: 50,
    });
    expect(resultsBody.averageAnswerTime).toBeGreaterThanOrEqual(0);
  });

  test('Successfully returns results when all players are correct', () => {
    // Make a 2nd player join
    const player2Res = reqPlayerJoin(gameId, PLAYER_NAME_2);
    const playerId2 = (player2Res.body as PlayerIdReturn).playerId;

    // Move state forward
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Both players answer correctly
    reqPlayerSubmitAnswer(playerId1, 1, [correctAnswerId]);
    reqPlayerSubmitAnswer(playerId2, 1, [correctAnswerId]);

    // Move state forward
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);

    // Request results from main function
    const res = reqPlayerQuestionResults(playerId1, 1);
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = res.body as QuestionResult;

    // playersCorrect alphabetically sorted
    expect(resultsBody).toStrictEqual({
      questionId: questionId,
      playersCorrect: [PLAYER_NAME_2, PLAYER_NAME_1].sort(),
      averageAnswerTime: expect.any(Number),
      percentCorrect: 100,
    });
    expect(resultsBody.averageAnswerTime).toBeGreaterThanOrEqual(0);
  });

  test('Successfully returns results when no players are correct', () => {
    // Move game forward
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    // Player 1 submits incorrect answer
    reqPlayerSubmitAnswer(playerId1, 1, [incorrectAnswerId]);

    // Update to ANSWER_SHOW
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);

    // Request player results
    const res = reqPlayerQuestionResults(playerId1, 1);
    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    const resultsBody = res.body as QuestionResult;

    expect(resultsBody).toStrictEqual({
      questionId: questionId,
      playersCorrect: [],
      averageAnswerTime: expect.any(Number),
      percentCorrect: 0,
    });
  });

  test('Successfully returns 0 for averageAnswerTime if no one answers', () => {
    // Game starts but no one answers
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_ANSWER);

    const res = reqPlayerQuestionResults(playerId1, 1);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
    expect((res.body as QuestionResult).averageAnswerTime).toStrictEqual(0);
  });
});

describe('Error test cases', () => {
  // Define universal variables
  let session: string;
  let quizId: number;
  let gameId: number;
  let playerId1: number;

  beforeEach(() => {
    // Clear application state
    reqClear();

    // Register a user
    const adminRes = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    session = (adminRes.body as AuthSuccess).session;

    // Create a quiz
    const quizRes = reqQuizCreate(session, VALID_QUIZ_NAME, VALID_QUIZ_DESC);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    // Create a question
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    // Start game
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
    gameId = (gameRes.body as GameIdReturn).gameId;

    // Make player join
    const player1Res = reqPlayerJoin(gameId, PLAYER_NAME_1);
    playerId1 = (player1Res.body as PlayerIdReturn).playerId;
  });

  test('Fails due to invalid player ID', () => {
    const res = reqPlayerQuestionResults(INVALID_PLAYER_ID, 1);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_PLAYER_ID,
      message: expect.any(String),
    });
  });

  test('Fails due to invalid question position', () => {
    advanceGameToAnswerShow(session, quizId, gameId);

    const res = reqPlayerQuestionResults(playerId1, INVALID_POSITION);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_POSITION,
      message: expect.any(String),
    });
  });

  test('Fails because game is not on the specified question', () => {
    // Add second question
    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    advanceGameToAnswerShow(session, quizId, gameId);

    // Try to get results for question 2 while game is on question 1
    const res = reqPlayerQuestionResults(playerId1, 2);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INVALID_POSITION,
      message: expect.any(String),
    });
  });

  test('Fails because game is in LOBBY state', () => {
    const res = reqPlayerQuestionResults(playerId1, 1);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
      message: expect.any(String),
    });
  });

  test('Fails because game is in QUESTION_OPEN state', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    const res = reqPlayerQuestionResults(playerId1, 1);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
      message: expect.any(String),
    });
  });

  test('Fails because game is in FINAL_RESULTS state', () => {
    advanceGameToAnswerShow(session, quizId, gameId);

    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_FINAL_RESULTS);

    const res = reqPlayerQuestionResults(playerId1, 1);

    expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    expect(res.body as ErrorObject).toStrictEqual({
      error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
      message: expect.any(String),
    });
  });
});
