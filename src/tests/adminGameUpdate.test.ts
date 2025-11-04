import { adminAuthRegister } from '../auth';
import { ToohakError } from '../toohakError';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { adminQuizCreate } from '../quiz';
import { AuthSuccess, QuizIdReturn, GameIdReturn, EmptyObject } from '../interfaces';
import { ERROR_TYPES } from '../constants';


// Test data variables
const USER_ONE = {
  email: 'john.doe@email.com',
  password: 'iMaPassword1',
  nameFirst: 'John',
  nameLast: 'Doe',
};

const USER_TWO = {
  email: 'jane.doe@email.com',
  password: 'iMNOTaPassword1',
  nameFirst: 'Jane',
  nameLast: 'Doe',
};

// Quiz data
const QUIZ_ONE = {
  name: 'Test Quiz',
  description: 'A quiz for testing game updates',
};

// Valid question body for creating quiz questions
const QUESTION_ONE = {
  question: 'What is 2 + 2?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: '4', correct: true },
    { answer: '3', correct: false },
    { answer: '5', correct: false }
  ],
  thumbnailUrl: 'http://example.com/image.jpg'
};

const QUESTION_TWO = {
  question: 'What is 3 + 3?',
  timeLimit: 10,
  points: 5,
  answerOptions: [
    { answer: '6', correct: true },
    { answer: '5', correct: false },
    { answer: '7', correct: false }
  ],
  thumbnailUrl: 'http://example.com/image2.jpg'
};

// Valid actions
const ACTION_NEXT_QUESTION = 'NEXT_QUESTION';
const ACTION_SKIP_COUNTDOWN = 'SKIP_COUNTDOWN';
const ACTION_GO_TO_ANSWER = 'GO_TO_ANSWER';
const ACTION_GO_TO_FINAL_RESULTS = 'GO_TO_FINAL_RESULTS';
const ACTION_END = 'END';

// Invalid action
const INVALID_ACTION = 'DO_SOMETHING_WRONG';

// Invalid IDs
const INVALID_USER_ID = -1;
const INVALID_GAME_ID = 999999;


// Test cases for adminGameUpdate function
describe('adminGameUpdate', () => {
  beforeEach(() => {
    clear();
  });

  // Authentication/Authorization Tests
  describe('Authentication/Authorization Tests', () => {
    let userIdOne: number;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccess;
      userIdOne = getUserIdFromSession(registrationResult.session) as number;
      
      const quizResult = adminQuizCreate(userIdOne, QUIZ_ONE.name, QUIZ_ONE.description) as QuizIdReturn;
      quizIdOne = quizResult.quizId;
      
      // Add at least one question to the quiz
      adminQuizQuestionCreate(userIdOne, quizIdOne, QUESTION_ONE);
      
      // Start a game
      const gameResult = adminGameStart(userIdOne, quizIdOne, 0) as GameIdReturn;
      gameIdOne = gameResult.gameId;
    });

    // Fails with a 401 UNAUTHORISED error if the session token is missing or invalid
    test('Returns an UNAUTHORISED error for an invalid userId', () => {
      const invalidUserId = INVALID_USER_ID;
      
      try {
        adminGameUpdate(invalidUserId, quizIdOne, gameIdOne, ACTION_END);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Fails with a 403 FORBIDDEN error if the user provides a valid session but tries to update a game for a quiz they do not own
    test('Returns an INVALID_QUIZ_ID error when user does not own the quiz', () => {
      // Create a second user
      const registrationResultTwo = adminAuthRegister(
        USER_TWO.email,
        USER_TWO.password,
        USER_TWO.nameFirst,
        USER_TWO.nameLast
      ) as AuthSuccess;
      const userIdTwo = getUserIdFromSession(registrationResultTwo.session) as number;
      
      try {
        adminGameUpdate(userIdTwo, quizIdOne, gameIdOne, ACTION_END);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });

  // Input Validation Tests
  describe('Input Validation Tests', () => {
    let userIdOne: number;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccess;
      userIdOne = getUserIdFromSession(registrationResult.session) as number;
      
      const quizResult = adminQuizCreate(userIdOne, QUIZ_ONE.name, QUIZ_ONE.description) as QuizIdReturn;
      quizIdOne = quizResult.quizId;
      
      // Add at least one question to the quiz
      adminQuizQuestionCreate(userIdOne, quizIdOne, QUESTION_ONE);
      
      // Start a game
      const gameResult = adminGameStart(userIdOne, quizIdOne, 0) as GameIdReturn;
      gameIdOne = gameResult.gameId;
    });

    // Fails with a 400 BAD REQUEST (INVALID_GAME_ID) error if the gameid does not exist for the given quizid
    test('Returns an INVALID_GAME_ID error when gameId does not exist', () => {
      try {
        adminGameUpdate(userIdOne, quizIdOne, INVALID_GAME_ID, ACTION_END);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_GAME_ID);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Fails with a 400 BAD REQUEST (INVALID_ACTION) error if the action string is not valid
    test('Returns an INVALID_ACTION error when action is not valid', () => {
      try {
        adminGameUpdate(userIdOne, quizIdOne, gameIdOne, INVALID_ACTION);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_ACTION);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });

  // State Transition Logic Tests (INCOMPATIBLE_GAME_STATE)
  describe('State Transition Logic Tests (INCOMPATIBLE_GAME_STATE)', () => {
    let userIdOne: number;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccess;
      userIdOne = getUserIdFromSession(registrationResult.session) as number;
      
      const quizResult = adminQuizCreate(userIdOne, QUIZ_ONE.name, QUIZ_ONE.description) as QuizIdReturn;
      quizIdOne = quizResult.quizId;
      
      // Add at least two questions to the quiz for testing navigation
      adminQuizQuestionCreate(userIdOne, quizIdOne, QUESTION_ONE);
      adminQuizQuestionCreate(userIdOne, quizIdOne, QUESTION_TWO);
      
      // Start a game
      const gameResult = adminGameStart(userIdOne, quizIdOne, 0) as GameIdReturn;
      gameIdOne = gameResult.gameId;
    });

    // Fails if you try to SKIP_COUNTDOWN when the state is LOBBY
    test('Returns an INCOMPATIBLE_GAME_STATE error for SKIP_COUNTDOWN from LOBBY state', () => {
      // Game should start in LOBBY state
      try {
        adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Fails if you try to NEXT_QUESTION when the state is QUESTION_OPEN
    test('Returns an INCOMPATIBLE_GAME_STATE error for NEXT_QUESTION from QUESTION_OPEN state', () => {
      // Move to QUESTION_COUNTDOWN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      
      try {
        adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Fails if you try to GO_TO_ANSWER when the state is FINAL_RESULTS
    test('Returns an INCOMPATIBLE_GAME_STATE error for GO_TO_ANSWER from FINAL_RESULTS state', () => {
      // Move to FINAL_RESULTS by using GO_TO_FINAL_RESULTS action
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_FINAL_RESULTS);
      
      try {
        adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Fails if you try to SKIP_COUNTDOWN when the state is ANSWER_SHOW
    test('Returns an INCOMPATIBLE_GAME_STATE error for SKIP_COUNTDOWN from ANSWER_SHOW state', () => {
      // Move to QUESTION_COUNTDOWN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      // Move to ANSWER_SHOW
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
      
      try {
        adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });

    // Fails if you try to GO_TO_ANSWER when the state is END
    test('Returns an INCOMPATIBLE_GAME_STATE error for GO_TO_ANSWER from END state', () => {
      // Move directly to END state
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_END);
      
      try {
        adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
        fail('Expected error to be thrown');
      } catch (err) {
        expect(err).toBeInstanceOf(ToohakError);
        expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INCOMPATIBLE_GAME_STATE);
        expect((err as ToohakError).message).toStrictEqual(expect.any(String));
      }
    });
  });

  // Success Path Tests
  describe('Success Path Tests', () => {
    let userIdOne: number;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = adminAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      ) as AuthSuccess;
      userIdOne = getUserIdFromSession(registrationResult.session) as number;
      
      const quizResult = adminQuizCreate(userIdOne, QUIZ_ONE.name, QUIZ_ONE.description) as QuizIdReturn;
      quizIdOne = quizResult.quizId;
      
      // Add at least two questions to the quiz for testing navigation
      adminQuizQuestionCreate(userIdOne, quizIdOne, QUESTION_ONE);
      adminQuizQuestionCreate(userIdOne, quizIdOne, QUESTION_TWO);
      
      // Start a game
      const gameResult = adminGameStart(userIdOne, quizIdOne, 0) as GameIdReturn;
      gameIdOne = gameResult.gameId;
    });

    // A call with NEXT_QUESTION from LOBBY successfully changes the state to QUESTION_COUNTDOWN
    test('Transitions from LOBBY to QUESTION_COUNTDOWN with NEXT_QUESTION', () => {
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to QUESTION_COUNTDOWN
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('QUESTION_COUNTDOWN');
      expect(gameInfo.atQuestion).toStrictEqual(1);
    });

    // A call with SKIP_COUNTDOWN from QUESTION_COUNTDOWN successfully changes the state to QUESTION_OPEN
    test('Transitions from QUESTION_COUNTDOWN to QUESTION_OPEN with SKIP_COUNTDOWN', () => {
      // Move to QUESTION_COUNTDOWN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to QUESTION_OPEN
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('QUESTION_OPEN');
      expect(gameInfo.atQuestion).toStrictEqual(1);
    });

    // A call with GO_TO_ANSWER from QUESTION_OPEN successfully changes the state to ANSWER_SHOW
    test('Transitions from QUESTION_OPEN to ANSWER_SHOW with GO_TO_ANSWER', () => {
      // Move to QUESTION_COUNTDOWN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to ANSWER_SHOW
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('ANSWER_SHOW');
      expect(gameInfo.atQuestion).toStrictEqual(1);
    });

    // A call with NEXT_QUESTION from ANSWER_SHOW successfully moves to the next question's QUESTION_COUNTDOWN
    test('Transitions from ANSWER_SHOW to next question QUESTION_COUNTDOWN with NEXT_QUESTION', () => {
      // Move to QUESTION_COUNTDOWN (question 1)
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      // Move to ANSWER_SHOW
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
      
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to QUESTION_COUNTDOWN for question 2
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('QUESTION_COUNTDOWN');
      expect(gameInfo.atQuestion).toStrictEqual(2);
    });

    // A call with NEXT_QUESTION from the last question's ANSWER_SHOW successfully changes the state to FINAL_RESULTS
    test('Transitions from last question ANSWER_SHOW to FINAL_RESULTS with NEXT_QUESTION', () => {
      // Move through first question
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION); // QUESTION_COUNTDOWN Q1
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN); // QUESTION_OPEN Q1
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER); // ANSWER_SHOW Q1
      
      // Move through second (last) question
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION); // QUESTION_COUNTDOWN Q2
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN); // QUESTION_OPEN Q2
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER); // ANSWER_SHOW Q2
      
      // Now at ANSWER_SHOW of last question
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to FINAL_RESULTS
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('FINAL_RESULTS');
      expect(gameInfo.atQuestion).toStrictEqual(0); // atQuestion should be 0 in FINAL_RESULTS
    });

    // A call with END from any state successfully changes the state to END
    test('Transitions from LOBBY to END with END action', () => {
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_END) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to END
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('END');
    });

    test('Transitions from QUESTION_COUNTDOWN to END with END action', () => {
      // Move to QUESTION_COUNTDOWN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_END) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to END
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('END');
    });

    test('Transitions from ANSWER_SHOW to END with END action', () => {
      // Move to QUESTION_COUNTDOWN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      // Move to ANSWER_SHOW
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
      
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_END) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to END
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('END');
    });

    test('Transitions from FINAL_RESULTS to END with END action', () => {
      // Move directly to FINAL_RESULTS
      adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_GO_TO_FINAL_RESULTS);
      
      const result = adminGameUpdate(userIdOne, quizIdOne, gameIdOne, ACTION_END) as EmptyObject;
      
      expect(result).toStrictEqual({});
      
      // Verify the state changed to END
      const gameInfo = adminGameInfo(userIdOne, quizIdOne, gameIdOne);
      expect(gameInfo.state).toStrictEqual('END');
    });
  });
});