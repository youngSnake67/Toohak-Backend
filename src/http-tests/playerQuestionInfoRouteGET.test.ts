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

// Test data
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
    const player = reqPlayerJoin(gameId, 'GuestPlayer');
    playerId = (player.body as PlayerIdReturn).playerId;
  });

  // Success Path
  test('Returns 200 and correct question info for valid player and question position', () => {
    // Move game to QUESTION_COUNTDOWN for first question
    reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');
    reqQuizGameStateUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN');

    const result = reqPlayerQuestionInfo(playerId, 1);
    expect(result.statusCode).toStrictEqual(200);

    const body = result.body as PlayerQuestionInfo;
    expect(body.questionId).toBeDefined();
    expect(body.question).toStrictEqual('What is 2 + 2?');
    expect(body.timeLimit).toStrictEqual(10);
    expect(body.points).toStrictEqual(5);
    expect(body.thumbnailUrl).toStrictEqual('http://example.com/image1.jpg');
    expect(Array.isArray(body.answerOptions)).toStrictEqual(true);
    expect(body.answerOptions.length).toStrictEqual(2);
  });

  // INVALID_PLAYER_ID
  test('Returns 400 for invalid playerId', () => {
    const result = reqPlayerQuestionInfo(99999, 1);
    expect(result.statusCode).toStrictEqual(400);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INVALID_PLAYER_ID');
  });

  // INVALID_POSITION
  test('Returns 400 for invalid question position (too high)', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');
    reqQuizGameStateUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN');
    const result = reqPlayerQuestionInfo(playerId, 99);
    expect(result.statusCode).toStrictEqual(400);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INVALID_POSITION');
  });

  test('Returns 400 for questionPosition < 1', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');
    reqQuizGameStateUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN');
    const result = reqPlayerQuestionInfo(playerId, 0);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INVALID_POSITION');
  });

  test('Returns 400 for invalid question position (game not on this question yet)', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');
    reqQuizGameStateUpdate(session, quizId, gameId, 'SKIP_COUNTDOWN');

    const result = reqPlayerQuestionInfo(playerId, 2);

    expect(result.statusCode).toStrictEqual(400);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INVALID_POSITION');
  });

  // INCOMPATIBLE_GAME_STATE
  test('Returns 400 if game is in LOBBY', () => {
    const result = reqPlayerQuestionInfo(playerId, 1);
    expect(result.statusCode).toStrictEqual(400);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INCOMPATIBLE_GAME_STATE');
  });

  test('Returns 400 if game is in QUESTION_COUNTDOWN', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');
    const result = reqPlayerQuestionInfo(playerId, 1);
    expect(result.statusCode).toStrictEqual(400);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INCOMPATIBLE_GAME_STATE');
  });

  test('Returns 400 if game is in FINAL_RESULTS', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, 'GO_TO_FINAL_RESULTS');
    const result = reqPlayerQuestionInfo(playerId, 1);
    expect(result.statusCode).toStrictEqual(400);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INCOMPATIBLE_GAME_STATE');
  });

  test('Returns 400 if game is in END', () => {
    reqQuizGameStateUpdate(session, quizId, gameId, 'END');
    const result = reqPlayerQuestionInfo(playerId, 1);
    expect(result.statusCode).toStrictEqual(400);
    const body = result.body as ErrorObject;
    expect(body.error).toStrictEqual('INCOMPATIBLE_GAME_STATE');
  });
});
