import {
  reqClear,
  reqAuthRegister,
  reqQuizCreate,
  reqQuizQuestionCreate,
  reqQuizGameStart,
  reqPlayerJoin,
  reqQuizGameStateUpdate
} from './wrappers';
import { AuthSuccess, QuizIdReturn, GameIdReturn } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test Constants
const VALID_EMAIL = 'wewin.iwe@email.com';
const VALID_PASSWORD = 'Password123badpassword!';
const VALID_NAME_FIRST = 'Tony';
const VALID_NAME_LAST = 'Stark';

// Valid player names
const PLAYER_ONE_NAME = 'Peter';
const PLAYER_TWO_NAME = 'Gwen';

// Not valid player names
const PLAYER_BAD_NAME = 'B@tm@n';

// bad ID
const BAD_GAME_ID = -6767;

const QUIZ = {
  name: 'Marvel IronMan Quiz',
  description: 'A fun IronMan quiz',
};

const VALID_QUESTION_BODY = {
  question: 'Does Tony have a heart',
  timeLimit: 10,
  points: 5,
  thumbnailUrl: 'http://example.com/image.png',
  answerOptions: [
    { answer: 'no', correct: false },
    { answer: 'yes', correct: true },
  ],
};

describe('POST /v1/player/join: reqPlayerJoin', () => {
  let session: string;
  let quizId: number;
  let gameId: number;

  beforeEach(() => {
    reqClear();
    // Register user
    const result = reqAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST);
    session = (result.body as AuthSuccess).session;

    // make quiz questions
    const quizRes = reqQuizCreate(session, QUIZ.name, QUIZ.description);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    // Start quiz
    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
    gameId = (gameRes.body as GameIdReturn).gameId;
  });

  // SUCCESS CASES
  describe('Success Case Tests', () => {
    test('Player joins with a valid custom name', () => {
      // join game with valid name
      const res = reqPlayerJoin(gameId, PLAYER_ONE_NAME);

      // success
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({ playerId: expect.any(Number) });
    });

    test('Player joins with empty name, check generated name is correct', () => {
      const res = reqPlayerJoin(gameId, '');
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      const resBody = res.body as { playerId: number; playerName?: string };
      const playerName = resBody.playerName;

      expect(resBody).toStrictEqual({
        playerId: expect.any(Number),
      });

      if (playerName) {
        expect(playerName).toStrictEqual(/^[a-zA-Z]{5}[0-9]{3}$/);

        // Check uniqueness of letters and numbers within the same name

        // get first 5 letters and ensure no duplicates
        const letters = playerName.slice(0, 5).split('');
        expect(new Set(letters).size).toStrictEqual(5);

        // last 3 numbers
        const numbers = playerName.slice(5).split('');
        expect(new Set(numbers).size).toStrictEqual(3);
      }
    });
  });

  // ERROR CASES
  describe('Error Case Tests', () => {
    test('INVALID_PLAYER_NAME due to name with only spaces', () => {
      // join with a name that's only spaces
      const res = reqPlayerJoin(gameId, '   ');

      // expect error
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_PLAYER_NAME,
        message: expect.any(String),
      });
    });

    test('INVALID_PLAYER_NAME due to invalid characters', () => {
      // join with bad name
      const res = reqPlayerJoin(gameId, PLAYER_BAD_NAME);

      // expect error
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_PLAYER_NAME,
        message: expect.any(String),
      });
    });

    test('Returns 400 INVALID_PLAYER_NAME for duplicate name', () => {
      // join with valid name
      reqPlayerJoin(gameId, PLAYER_TWO_NAME);

      // join with the same name
      const res = reqPlayerJoin(gameId, PLAYER_TWO_NAME);

      // expect error due to duplicates
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_PLAYER_NAME,
        message: expect.any(String),
      });
    });

    test('Game does not exist', () => {
      // Join a game that doesnt exist
      const res = reqPlayerJoin(BAD_GAME_ID, PLAYER_TWO_NAME);

      // fail case expect error
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_GAME_ID,
        message: expect.any(String),
      });
    });

    test('INCOMPATIBLE_GAME_STATE when game is not in LOBBY', () => {
      const startRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
      const gameId = (startRes.body as GameIdReturn).gameId;

      reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');

      const res = reqPlayerJoin(gameId, PLAYER_TWO_NAME);

      // fail case expect error
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
        message: expect.any(String),
      });
    });
  });
});
