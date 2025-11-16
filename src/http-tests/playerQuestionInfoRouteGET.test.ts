import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizQuestionCreate,
  reqQuizGameStart,
  reqQuizGameStateUpdate,
  reqPlayerJoin,
  reqPlayerQuestionInfo
} from './wrappers';
import {
  AuthSuccess,
  GameIdReturn,
  PlayerIdReturn,
  PlayerQuestionInfo,
  ErrorObject,
  QuizIdReturn
} from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES, GAME_ACTIONS } from '../constants';

// Test constants
const GUEST_USER = 'Guest';
const INVALID_PLAYER_ID = -999;
const INVALID_QUESTION_POSITION = 99;
const ZERO_QUESTION_POSITION = 0;
const FIRST_QUESTION_POSITION = 1;
const SECOND_QUESTION_POSITION = 2;

const USER_ONE = {
  email: 'john.doe@email.com',
  password: 'iMaPassword1',
  nameFirst: 'John',
  nameLast: 'Doe',
};

const QUIZ_ONE = {
  name: 'Math Quiz',
  description: 'A simple math quiz',
};

const QUESTION_ONE = {
  question: 'What is 2 + 2?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: '4', correct: true, colour: 'red' },
    { answer: '3', correct: false, colour: 'blue' }
  ],
  thumbnailUrl: 'http://example.com/image1.jpg'
};
const QUESTION_TWO = {
  question: 'What is 3 + 3?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: '6', correct: true, colour: 'green' },
    { answer: '5', correct: false, colour: 'yellow' }
  ],
  thumbnailUrl: 'http://example.com/image2.jpg'
};

describe('GET /v1/player/{playerid}/question/{questionposition}', () => {
  let session: string;
  let quizId: number;
  let gameId: number;
  let playerId: number;

  beforeEach(() => {
    reqClear();

    // Register user
    const reg = reqAuthRegister(USER_ONE.email, USER_ONE.password, USER_ONE.nameFirst, USER_ONE.nameLast);
    session = (reg.body as AuthSuccess).session;

    // Create quiz
    const quiz = reqQuizCreate(session, QUIZ_ONE.name, QUIZ_ONE.description);
    quizId = (quiz.body as QuizIdReturn).quizId;

    // Add questions
    reqQuizQuestionCreate(session, quizId, QUESTION_ONE);
    reqQuizQuestionCreate(session, quizId, QUESTION_TWO);

    // Start game
    const game = reqQuizGameStart(session, quizId, { autoStartNum: 0 });
    gameId = (game.body as GameIdReturn).gameId;

    // Join player
    const player = reqPlayerJoin(gameId, GUEST_USER);
    playerId = (player.body as PlayerIdReturn).playerId;
  });

  // Success Path
  test('Returns HTTP_STATUS.OK and correct question info for valid player and question position', () => {
    // Move game to QUESTION_COUNTDOWN for first question
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    const result = reqPlayerQuestionInfo(playerId, FIRST_QUESTION_POSITION);
    expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);

    const body = result.body as PlayerQuestionInfo;

    expect(body.questionId).toStrictEqual(expect.any(Number));
    expect(body.question).toStrictEqual(QUESTION_ONE.question);
    expect(body.timeLimit).toStrictEqual(QUESTION_ONE.timeLimit);
    expect(body.points).toStrictEqual(QUESTION_ONE.points);
    expect(body.thumbnailUrl).toStrictEqual(QUESTION_ONE.thumbnailUrl);
    expect(Array.isArray(body.answerOptions)).toStrictEqual(true);
    expect(body.answerOptions.length).toStrictEqual(QUESTION_ONE.answerOptions.length);
  });

  // INVALID_PLAYER_ID
  test('Returns HTTP_STATUS.BAD_REQUEST for invalid playerId', () => {
    const result = reqPlayerQuestionInfo(INVALID_PLAYER_ID, FIRST_QUESTION_POSITION);
    expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INVALID_PLAYER_ID);
  });

  // INVALID_POSITION
  test('Returns HTTP_STATUS.BAD_REQUEST for invalid question position (too high)', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    const result = reqPlayerQuestionInfo(playerId, INVALID_QUESTION_POSITION);
    expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INVALID_POSITION);
  });

  test('Returns HTTP_STATUS.BAD_REQUEST for questionPosition < 1', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    const result = reqPlayerQuestionInfo(playerId, ZERO_QUESTION_POSITION);

    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INVALID_POSITION);
  });

  test('Returns HTTP_STATUS.BAD_REQUEST for invalid question position (game not on this question yet)', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.SKIP_COUNTDOWN);

    const result = reqPlayerQuestionInfo(playerId, SECOND_QUESTION_POSITION);

    expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INVALID_POSITION);
  });

  // INCOMPATIBLE_GAME_STATE
  test('Returns HTTP_STATUS.BAD_REQUEST if game is in LOBBY', () => {
    const result = reqPlayerQuestionInfo(playerId, FIRST_QUESTION_POSITION);
    expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
  });

  test('Returns HTTP_STATUS.BAD_REQUEST if game is in QUESTION_COUNTDOWN', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.NEXT_QUESTION);

    const result = reqPlayerQuestionInfo(playerId, FIRST_QUESTION_POSITION);
    expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
  });

  test('Returns HTTP_STATUS.BAD_REQUEST if game is in FINAL_RESULTS', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.GO_TO_FINAL_RESULTS);

    const result = reqPlayerQuestionInfo(playerId, FIRST_QUESTION_POSITION);
    expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
  });

  test('Returns HTTP_STATUS.BAD_REQUEST if game is in END', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, GAME_ACTIONS.END);

    const result = reqPlayerQuestionInfo(playerId, FIRST_QUESTION_POSITION);
    expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);

    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
  });
});
