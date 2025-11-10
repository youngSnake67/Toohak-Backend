import { reqClear, reqAuthRegister, reqQuizCreate, reqQuizQuestionCreate, reqQuizGameStart, reqQuizGameStateUpdate, reqQuizGameInfo } from './wrappers';
import slync from 'slync';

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
  timeLimit: 2,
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
  timeLimit: 2,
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
const INVALID_SESSION = 'invalid-session-token';
const INVALID_GAME_ID = 999999;

// Test cases for adminGameUpdate function
describe('PUT /v1/admin/quiz/{quizid}/game/{gameid} - adminGameUpdate', () => {
  beforeEach(() => {
    reqClear();
  });

  // Authentication/Authorisation Tests
  describe('Authentication/Authorisation Tests', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add at least one question to the quiz
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE);

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;
    });

    // Fails with a 401 UNAUTHORISED error if the session token is missing or invalid
    test('Returns 401 for an invalid session', () => {
      const result = reqQuizGameStateUpdate(INVALID_SESSION, quizIdOne, gameIdOne, ACTION_END);

      expect(result.statusCode).toBe(401);
      expect(result.body).toHaveProperty('error');
    });

    // Fails with a 403 FORBIDDEN error if the user provides a valid session but tries to update a game for a quiz they do not own
    test('Returns 403 when user does not own the quiz', () => {
      // Create a second user
      const registrationResultTwo = reqAuthRegister(
        USER_TWO.email,
        USER_TWO.password,
        USER_TWO.nameFirst,
        USER_TWO.nameLast
      );
      const sessionTwo = (registrationResultTwo.body as { session: string }).session;

      const result = reqQuizGameStateUpdate(sessionTwo, quizIdOne, gameIdOne, ACTION_END);

      expect(result.statusCode).toBe(403);
      expect(result.body).toHaveProperty('error');
    });
  });

  // Input Validation Tests
  describe('Input Validation Tests', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add at least one question to the quiz
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE);

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;
    });

    // Fails with a 400 BAD REQUEST (INVALID_GAME_ID) error if the gameid does not exist for the given quizid
    test('Returns 400 for invalid gameId', () => {
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, INVALID_GAME_ID, ACTION_END);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });

    // Fails with a 400 BAD REQUEST (INVALID_ACTION) error if the action string is not valid
    test('Returns 400 for invalid action', () => {
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, INVALID_ACTION);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });
  });

  // State Transition Logic Tests
  describe('State Transition Logic Tests (INCOMPATIBLE_GAME_STATE)', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add at least two questions to the quiz for testing navigation
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE);
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_TWO);

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;
    });

    // Fails if you try to SKIP_COUNTDOWN when the state is LOBBY
    test('Returns 400 for SKIP_COUNTDOWN from LOBBY state', () => {
      // Game should start in LOBBY state
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });

    // Fails if you try to NEXT_QUESTION when the state is QUESTION_OPEN
    test('Returns 400 for NEXT_QUESTION from QUESTION_OPEN state', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });

    // Fails if you try to GO_TO_ANSWER when the state is FINAL_RESULTS
    test('Returns 400 for GO_TO_ANSWER from FINAL_RESULTS state', () => {
      // Move to FINAL_RESULTS by using GO_TO_FINAL_RESULTS action
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_FINAL_RESULTS);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });

    // Fails if you try to SKIP_COUNTDOWN when the state is ANSWER_SHOW
    test('Returns 400 for SKIP_COUNTDOWN from ANSWER_SHOW state', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      // Move to ANSWER_SHOW
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });

    // Fails if you try to GO_TO_ANSWER when the state is END
    test('Returns 400 for GO_TO_ANSWER from END state', () => {
      // Move directly to END state
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });

    // Fails if you try to GO_TO_FINAL_RESULTS when the state is END
    test('Returns 400 for GO_TO_FINAL_RESULTS from END state', () => {
      // Move directly to END state
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_FINAL_RESULTS);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });

    // Fails if you try to use invalid action from QUESTION_COUNTDOWN state
    test('Returns 400 for GO_TO_ANSWER from QUESTION_COUNTDOWN state', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      // Try invalid action from QUESTION_COUNTDOWN (only SKIP_COUNTDOWN is valid)
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    });
  });

  // Success Path Tests
  describe('Success Path Tests', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add at least two questions to the quiz for testing navigation
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE);
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_TWO);

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;
    });

    // A call with NEXT_QUESTION from LOBBY successfully changes the state to QUESTION_COUNTDOWN
    test('Transitions from LOBBY to QUESTION_COUNTDOWN with NEXT_QUESTION', () => {
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to QUESTION_COUNTDOWN
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('QUESTION_COUNTDOWN');
      expect(gameData.atQuestion).toStrictEqual(1);
    });

    // A call with SKIP_COUNTDOWN from QUESTION_COUNTDOWN successfully changes the state to QUESTION_OPEN
    test('Transitions from QUESTION_COUNTDOWN to QUESTION_OPEN with SKIP_COUNTDOWN', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to QUESTION_OPEN
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('QUESTION_OPEN');
      expect(gameData.atQuestion).toStrictEqual(1);
    });

    // A call with GO_TO_ANSWER from QUESTION_OPEN successfully changes the state to ANSWER_SHOW
    test('Transitions from QUESTION_OPEN to ANSWER_SHOW with GO_TO_ANSWER', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to ANSWER_SHOW
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('ANSWER_SHOW');
      expect(gameData.atQuestion).toStrictEqual(1);
    });

    // A call with NEXT_QUESTION from ANSWER_SHOW successfully moves to the next question's QUESTION_COUNTDOWN
    test('Transitions from ANSWER_SHOW to next question QUESTION_COUNTDOWN with NEXT_QUESTION', () => {
      // Move to QUESTION_COUNTDOWN (question 1)
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      // Move to ANSWER_SHOW
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to QUESTION_COUNTDOWN for question 2
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('QUESTION_COUNTDOWN');
      expect(gameData.atQuestion).toStrictEqual(2);
    });

    // A call with NEXT_QUESTION from the last question's ANSWER_SHOW successfully changes the state to FINAL_RESULTS
    test('Transitions from last question ANSWER_SHOW to FINAL_RESULTS with NEXT_QUESTION', () => {
      // Move through first question
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION); // QUESTION_COUNTDOWN Q1
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN); // QUESTION_OPEN Q1
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER); // ANSWER_SHOW Q1

      // Move through second (last) question
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION); // QUESTION_COUNTDOWN Q2
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN); // QUESTION_OPEN Q2
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER); // ANSWER_SHOW Q2

      // Now at ANSWER_SHOW of last question
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to FINAL_RESULTS
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('FINAL_RESULTS');
      expect(gameData.atQuestion).toStrictEqual(0); // atQuestion should be 0 in FINAL_RESULTS
    });

    // A call with END from any state successfully changes the state to END
    test('Transitions from LOBBY to END with END action', () => {
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to END
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');
    });

    test('Transitions from QUESTION_COUNTDOWN to END with END action', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to END
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');
    });

    test('Transitions from ANSWER_SHOW to END with END action', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Move to QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      // Move to ANSWER_SHOW
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to END
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');
    });

    test('Transitions from FINAL_RESULTS to END with END action', () => {
      // Move directly to FINAL_RESULTS
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_FINAL_RESULTS);

      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      expect(result.statusCode).toBe(200);
      expect(result.body).toStrictEqual({});

      // Verify the state changed to END
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');
    });
  });

  // Automatic Timer Transition Tests
  describe('Automatic Timer Transition Tests', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      reqClear();
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add questions with specific durations
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE); // 2 seconds
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_TWO); // 2 seconds

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;
    });

    afterEach(() => {
      reqClear();
    });

    // Automatic transition: QUESTION_COUNTDOWN -> QUESTION_OPEN after 3 seconds
    test('Automatically transitions from QUESTION_COUNTDOWN to QUESTION_OPEN after 3 seconds', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      // Verify we're in QUESTION_COUNTDOWN
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('QUESTION_COUNTDOWN');
      expect(gameData.atQuestion).toStrictEqual(1);

      // Wait for 3 seconds for automatic transition (add buffer for timing)
      slync(3100);

      // Verify the state automatically changed to QUESTION_OPEN
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('QUESTION_OPEN');
      expect(gameData.atQuestion).toStrictEqual(1);
    }, 15000);

    // Automatic transition: QUESTION_OPEN -> QUESTION_CLOSE after question duration
    test('Automatically transitions from QUESTION_OPEN to QUESTION_CLOSE after question duration', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Skip countdown to immediately enter QUESTION_OPEN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Verify we're in QUESTION_OPEN
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('QUESTION_OPEN');
      expect(gameData.atQuestion).toStrictEqual(1);

      // Wait for question duration (2 seconds for QUESTION_ONE) (add buffer for timing)
      slync(2100);

      // Verify the state automatically changed to QUESTION_CLOSE
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string; atQuestion: number };
      expect(gameData.state).toStrictEqual('QUESTION_CLOSE');
      expect(gameData.atQuestion).toStrictEqual(1);
    }, 10000);

    // Test that SKIP_COUNTDOWN cancels the countdown timer and sets up question timer
    test('SKIP_COUNTDOWN cancels countdown timer and immediately sets up question timer', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      // Verify we're in QUESTION_COUNTDOWN
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_COUNTDOWN');

      // Wait 1 second (less than 3 seconds)
      slync(1000);

      // Skip countdown
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Verify we're in QUESTION_OPEN
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_OPEN');

      // Wait for the question duration (2 seconds) (add buffer for timing)
      slync(2100);

      // Verify the state automatically changed to QUESTION_CLOSE
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_CLOSE');
    }, 10000);

    // Test that automatic countdown transition also sets up question timer
    test('Automatic countdown transition sets up question timer correctly', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      // Wait for automatic transition to QUESTION_OPEN (3 seconds) (add buffer for timing)
      slync(3100);

      // Verify we're in QUESTION_OPEN
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_OPEN');

      // Wait for question duration (2 seconds) (add buffer for timing)
      slync(2100);

      // Verify the state automatically changed to QUESTION_CLOSE
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_CLOSE');
    }, 10000);
  });

  // QUESTION_CLOSE State Tests
  describe('QUESTION_CLOSE State Tests', () => {
    let sessionOne: string;
    let quizIdOne: number;
    let gameIdOne: number;

    beforeEach(() => {
      reqClear();
      // Register user and create quiz with questions
      const registrationResult = reqAuthRegister(
        USER_ONE.email,
        USER_ONE.password,
        USER_ONE.nameFirst,
        USER_ONE.nameLast
      );
      sessionOne = (registrationResult.body as { session: string }).session;

      const quizResult = reqQuizCreate(sessionOne, QUIZ_ONE.name, QUIZ_ONE.description);
      quizIdOne = (quizResult.body as { quizId: number }).quizId;

      // Add questions with specific durations
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_ONE); // 2 seconds
      reqQuizQuestionCreate(sessionOne, quizIdOne, QUESTION_TWO); // 2 seconds

      // Start a game
      const gameResult = reqQuizGameStart(sessionOne, quizIdOne, { autoStartNum: 0 });
      gameIdOne = (gameResult.body as { gameId: number }).gameId;
    });

    afterEach(() => {
      reqClear();
    });

    // QUESTION_CLOSE is a hard stop - can only transition with GO_TO_ANSWER
    test('QUESTION_CLOSE requires GO_TO_ANSWER to transition to ANSWER_SHOW', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Skip countdown
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Wait for question to close automatically (2 seconds) (add buffer for timing)
      slync(2100);

      // Verify we're in QUESTION_CLOSE
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_CLOSE');

      // Transition to ANSWER_SHOW
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
      expect(result.statusCode).toBe(200);

      // Verify we're in ANSWER_SHOW
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('ANSWER_SHOW');
    }, 10000);

    // Test that invalid actions fail from QUESTION_CLOSE
    test('Returns 400 for NEXT_QUESTION from QUESTION_CLOSE state', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Skip countdown
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Wait for question to close automatically (2 seconds) (add buffer for timing)
      slync(2100);

      // Verify we're in QUESTION_CLOSE
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_CLOSE');

      // Try invalid NEXT_QUESTION action
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    }, 10000);

    test('Returns 400 for SKIP_COUNTDOWN from QUESTION_CLOSE state', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Skip countdown
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Wait for question to close automatically (2 seconds) (add buffer for timing)
      slync(2100);

      // Verify we're in QUESTION_CLOSE
      const gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      const gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('QUESTION_CLOSE');

      // Try invalid SKIP_COUNTDOWN action
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);
      expect(result.statusCode).toBe(400);
      expect(result.body).toHaveProperty('error');
    }, 10000);

    // Test that GO_TO_ANSWER cancels the question timer when called before automatic close
    test('GO_TO_ANSWER cancels question timer before automatic close', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Skip countdown
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Wait 1 second (less than 2 second question duration)
      slync(1000);

      // Manually go to answer
      const result = reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_GO_TO_ANSWER);
      expect(result.statusCode).toBe(200);

      // Verify we're in ANSWER_SHOW
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('ANSWER_SHOW');

      // Wait past when the timer would have fired (additional 1.5 seconds = total 2.5 seconds > 2)
      slync(1500);

      // Verify we're still in ANSWER_SHOW (timer was cancelled)
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('ANSWER_SHOW');
    }, 10000);

    // Test that END action cancels all timers
    test('END action cancels all timers from QUESTION_COUNTDOWN', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);

      // Immediately end the game
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      // Verify we're in END state
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');

      // Wait past when countdown timer would have fired (4 seconds > 3)
      slync(4000);

      // Verify we're still in END state (timer was cancelled)
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');
    }, 15000);

    test('END action cancels all timers from QUESTION_OPEN', () => {
      // Move to QUESTION_COUNTDOWN
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_NEXT_QUESTION);
      // Skip countdown
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_SKIP_COUNTDOWN);

      // Immediately end the game
      reqQuizGameStateUpdate(sessionOne, quizIdOne, gameIdOne, ACTION_END);

      // Verify we're in END state
      let gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      let gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');

      // Wait past when question timer would have fired (3 seconds > 2)
      slync(3000);

      // Verify we're still in END state (timer was cancelled)
      gameInfo = reqQuizGameInfo(sessionOne, quizIdOne, gameIdOne);
      gameData = gameInfo.body as { state: string };
      expect(gameData.state).toStrictEqual('END');
    }, 10000);
  });
});
