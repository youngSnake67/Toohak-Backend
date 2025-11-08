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

// Test Data
const USER_ONE = {
  email: 'test.owner@email.com',
  password: 'Password123!',
  nameFirst: 'Test',
  nameLast: 'Owner',
};

const QUIZ = {
  name: 'General Knowledge Quiz',
  description: 'A fun trivia quiz',
};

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

// --- TEST SUITE ---
describe('POST /v1/player/join: reqPlayerJoin', () => {
  let session: string;
  let quizId: number;
  let gameId: number;

  beforeEach(() => {
    reqClear();

    const userRes = reqAuthRegister(USER_ONE.email, USER_ONE.password, USER_ONE.nameFirst, USER_ONE.nameLast);
    session = (userRes.body as AuthSuccess).session;

    const quizRes = reqQuizCreate(session, QUIZ.name, QUIZ.description);
    quizId = (quizRes.body as QuizIdReturn).quizId;

    reqQuizQuestionCreate(session, quizId, VALID_QUESTION_BODY);

    const gameRes = reqQuizGameStart(session, quizId, { autoStartNum: 1 });
    gameId = (gameRes.body as GameIdReturn).gameId;
  });

  // --- SUCCESS CASES ---
  describe('Success Case Tests (200 OK)', () => {
    test('Player joins with a valid custom name', () => {
      const res = reqPlayerJoin(gameId, 'Alice');
      expect(res.statusCode).toBe(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({ playerId: expect.any(Number) });
    });

    test('Player joins with empty name → auto-generated "[5 letters][3 numbers]"', () => {
      const res = reqPlayerJoin(gameId, '');
      expect(res.statusCode).toBe(HTTP_STATUS.OK);

      const playerName = (res.body as any).playerName; // if returned
      expect(res.body).toHaveProperty('playerId', expect.any(Number));

      // If your API returns the generated name, validate pattern
      if (playerName) {
        expect(playerName).toMatch(/^[a-zA-Z]{5}[0-9]{3}$/);
        // Check uniqueness of letters and numbers within the same name
        const letters = playerName.slice(0, 5).split('');
        const numbers = playerName.slice(5).split('');
        expect(new Set(letters).size).toBe(5);
        expect(new Set(numbers).size).toBe(3);
      }
    });
  });

  // --- ERROR CASES ---
  describe('Error Case Tests', () => {
    test('Returns 400 INVALID_PLAYER_NAME for invalid characters', () => {
      const res = reqPlayerJoin(gameId, 'Alice@123');
      expect(res.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_PLAYER_NAME,
        message: expect.any(String),
      });
    });

    test('Returns 400 INVALID_PLAYER_NAME for duplicate name', () => {
      reqPlayerJoin(gameId, 'Bob');
      const res = reqPlayerJoin(gameId, 'Bob'); // duplicate
      expect(res.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_PLAYER_NAME,
        message: expect.any(String),
      });
    });

    test('Returns 400 INVALID_GAME_ID when game does not exist', () => {
      const res = reqPlayerJoin(-999, 'Charlie');
      expect(res.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_GAME_ID,
        message: expect.any(String),
      });
    });

    test('Returns 400 INCOMPATIBLE_GAME_STATE when game is not in LOBBY', async () => {
  const startRes = await reqQuizGameStart(session, quizId, { autoStartNum: 1 });
  const gameId = (startRes.body as GameIdReturn).gameId;

  await reqQuizGameStateUpdate(session, quizId, gameId, 'NEXT_QUESTION');

  const res = await reqPlayerJoin(gameId, 'Dave');

  expect(res.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
  expect(res.body).toStrictEqual({
    error: ERROR_TYPES.INCOMPATIBLE_GAME_STATE,
    message: expect.any(String),
  });
    });
  });
});

