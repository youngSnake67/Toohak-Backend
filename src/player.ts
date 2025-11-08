import { getData } from './dataStore';
import { ToohakError } from './toohakError';
import { ERROR_TYPES, VALIDATION, GAME_STATES, ERROR_MESSAGES } from './constants';
import { Player, DataStore, PlayerQuestionInfo, StoredGame, StoredQuestion, PublicAnswerOption, EmptyObject, PlayerAnswer } from './interfaces';
import { saveData } from './other';
import { getCurrentUnixTimestamp } from './helpers';
import randomInteger from 'random-int';

/**
 * Generates a random player name with 5 unique letters and 3 unique digits.
 * Ensures the generated name is unique among existing player names.
 *
 * @param {string[]} existingNames - Array of existing player names to avoid duplicates.
 * @returns {string} - A unique random name in the format [5 letters][3 numbers].
 */
function generateRandomName(existingNames: string[]): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';

  let uniqueName = '';
  let found = false;

  while (!found) {
    // Pick unique letters
    const letterArr: string[] = [];

    while (letterArr.length < VALIDATION.PLAYER.NAME_LETTER_COUNT) {
      // get the random letter
      const alphabetNumber = randomInteger(
        VALIDATION.PLAYER.NAME_LETTER_MIN_INDEX,
        VALIDATION.PLAYER.NAME_LETTER_MAX_INDEX
      );
      const letter = letters[alphabetNumber];

      if (!letterArr.includes(String(letter))) {
        letterArr.push(String(letter));
      }
    }

    // Pick unique numbers
    const numArr: string[] = [];
    while (numArr.length < VALIDATION.PLAYER.NAME_DIGIT_COUNT) {
      const number = randomInteger(
        VALIDATION.PLAYER.NAME_DIGIT_MIN,
        VALIDATION.PLAYER.NAME_DIGIT_MAX
      );

      if (!numArr.includes(String(number))) {
        numArr.push(String(number));
      }
    }

    const name = letterArr.join('') + numArr.join('');
    if (!existingNames.includes(name)) {
      uniqueName = name;
      found = true;
    }
  }

  return uniqueName;
}

/**
 * Allow a guest player to join a game session.
 * If the name is empty, a random name is generated with 5 unique letters and 3 unique numbers.
 *
 * @param {number} gameId - The ID of the game session to join.
 * @param {string} playerName - The desired player name (can be empty for auto-generation).
 *
 * @throws {ToohakError} If game ID is invalid, game is not in LOBBY state, or player name is invalid.
 * @returns {{ playerId: number }} - Object containing the newly assigned player ID.
 */
function joinGame(gameId: number, playerName: string): { playerId: number } {
  const data = getData();

  // Find game given the code
  const game = data.games.find(g => g.gameId === gameId);

  // Game Id does not refer to a valid game
  if (!game) throw new ToohakError(ERROR_TYPES.INVALID_GAME_ID, ERROR_MESSAGES.GAME_ID_NOT_FOUND);

  // Game is not in LOBBY state
  if (game.state !== GAME_STATES.LOBBY) {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.GAME_NOT_IN_LOBBY);
  }

  // Collect existing names in this game
  const existingNames = game.players.map(player => player.name);

  // Validate / generate name
  if (!playerName) {
    playerName = generateRandomName(existingNames);
  } else if (playerName.trim() === '') {
    // all spaces -> throw error
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_NAME, ERROR_MESSAGES.PLAYER_NAME_EMPTY);
  } else {
    // Must be alphanumeric + spaces only
    if (!VALIDATION.USER.NAME_REGEX.test(playerName)) {
      throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_NAME, ERROR_MESSAGES.PLAYER_NAME_INVALID_CHARS);
    }

    // Must be unique
    if (existingNames.includes(playerName)) {
      throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_NAME, ERROR_MESSAGES.PLAYER_NAME_DUPLICATE);
    }
  }

  // Assign new playerId
  const playerId = data.playerIdCounter++;
  const newPlayer: Player = {
    playerId,
    name: playerName,
    answers: [],
    score: 0
  };

  game.players.push(newPlayer);

  return { playerId };
}

export function playerGuestStatus(playerid: number) {
  // access datastore
  const data = getData();

  let playerGame: StoredGame | undefined;
  let player: Player | undefined;

  for (const game of data.games) {
    player = game.players.find(p => p.playerId === playerid);

    if (player) {
      playerGame = game;
      break;
    }
  }

  if (!playerGame) {
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, `Player with ID ${playerid} does not exist`);
  }

  return {
    state: playerGame.state,
    numQuestions: (playerGame.questions)?.length,
    atQuestion: playerGame.atQuestion,
  };
}


/**
 * Retrieves the current question for a player in a game.
 * Returns question information without revealing correct answer information.
 *
 * @param {number} playerId - The ID of the player.
 * @param {number} questionPosition - The 1-based position of the question.
 *
 * @throws {ToohakError} INVALID_PLAYER_ID - If player does not exist.
 * @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If game is in LOBBY, QUESTION_COUNTDOWN, FINAL_RESULTS, or END.
 * @throws {ToohakError} INVALID_POSITION - If questionPosition is invalid or not the current question.
 *
 * @returns {PlayerQuestionInfo} - The question object with answer options (without correctness).
 */
function adminPlayerQuestionInfo(playerId: number, questionPosition: number): PlayerQuestionInfo {
  const data: DataStore = getData();

  // Find the player and their game
  let playerGame: StoredGame | undefined;
  let playerObj: Player | undefined;

  for (const game of data.games) {
    playerObj = game.players.find(p => p.playerId === playerId);
    if (playerObj) {
      playerGame = game;
      break;
    }
  }

  if (!playerObj || !playerGame) {
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, ERROR_MESSAGES.PLAYER_ID_INVALID);
  }

  // Check game state
  const invalidStates = [
    GAME_STATES.LOBBY,
    GAME_STATES.QUESTION_COUNTDOWN,
    GAME_STATES.FINAL_RESULTS,
    GAME_STATES.END
  ];
  if (invalidStates.includes(playerGame.state)) {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.GAME_STATE_INVALID_FOR_QUESTION_INFO);
  }

  // Validate question position
  if (questionPosition < 1 || questionPosition > playerGame.questions.length || questionPosition !== playerGame.atQuestion) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, ERROR_MESSAGES.POSITION_INVALID);
  }

  // Get the current question
  const question: StoredQuestion = playerGame.questions[questionPosition - 1];

  // Return without correct answers
  const answerOptions: PublicAnswerOption[] = question.answerOptions.map(a => ({
    answerId: a.answerId,
    answer: a.answer,
    colour: a.colour
  }));

  const result: PlayerQuestionInfo = {
    questionId: question.questionId,
    question: question.question,
    timeLimit: question.timeLimit,
    thumbnailUrl: question.thumbnailUrl,
    points: question.points,
    answerOptions
  };

  return result;
}

/**
 * Allow a player to submit answer(s) to the currently active question.
 * Players can resubmit answers as long as the game is still in QUESTION_OPEN state.
 *
 * @param {number} playerId - The ID of the player submitting the answer.
 * @param {number} questionPosition - The position of the question (1-indexed).
 * @param {number[]} answerIds - Array of answer IDs the player is submitting.
 *
 * @throws {ToohakError} If player ID is invalid, question position is invalid,
 *                       game is not in QUESTION_OPEN state, or answer IDs are invalid.
 * @returns {EmptyObject} - An empty object on success.
 */
function adminPlayerSubmitAnswer(
  playerId: number,
  questionPosition: number,
  answerIds: number[]
): EmptyObject {
  const data: DataStore = getData();

  // Find the player across all games
  let targetGame: StoredGame | undefined;
  let targetPlayer: Player | undefined;

  for (const game of data.games) {
    const player = game.players.find(p => p.playerId === playerId);
    if (player) {
      targetGame = game;
      targetPlayer = player;
      break;
    }
  }

  // Validation 1: Check if player ID exists
  if (!targetPlayer || !targetGame) {
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, ERROR_MESSAGES.PLAYER_ID_INVALID);
  }

  // Validation 2: Check if game is in QUESTION_OPEN state (check state before position)
  if (targetGame.state !== GAME_STATES.QUESTION_OPEN) {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.GAME_STATE_INVALID_FOR_ANSWER);
  }

  // Validation 3: Check if question position is valid for the game
  if (questionPosition < VALIDATION.PLAYER.QUESTION_POSITION_MIN || questionPosition > targetGame.questions.length) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, ERROR_MESSAGES.POSITION_INVALID);
  }

  // Validation 4: Check if game is currently on this question
  if (targetGame.atQuestion !== questionPosition) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, ERROR_MESSAGES.POSITION_NOT_CURRENT);
  }

  // Get the current question based on position (convert 1-indexed to 0-indexed)
  const currentQuestion = targetGame.questions[questionPosition - VALIDATION.PLAYER.QUESTION_POSITION_MIN];

  // Validation 5: Check if at least one answer ID is provided
  if (answerIds.length < VALIDATION.PLAYER.MIN_ANSWER_COUNT) {
    throw new ToohakError(ERROR_TYPES.INVALID_ANSWER_IDS, ERROR_MESSAGES.ANSWER_IDS_EMPTY);
  }

  // Validation 6: Check if there are duplicate answer IDs
  const uniqueAnswerIds = new Set(answerIds);
  if (uniqueAnswerIds.size !== answerIds.length) {
    throw new ToohakError(ERROR_TYPES.INVALID_ANSWER_IDS, ERROR_MESSAGES.ANSWER_IDS_DUPLICATE);
  }

  // Validation 7: Check if all answer IDs are valid for this question
  const validAnswerIds = currentQuestion.answerOptions.map(answer => answer.answerId);
  for (const answerId of answerIds) {
    if (!validAnswerIds.includes(answerId)) {
      throw new ToohakError(ERROR_TYPES.INVALID_ANSWER_IDS, ERROR_MESSAGES.ANSWER_IDS_INVALID);
    }
  }

  // All validations passed, now record the answer submission
  const submittedAt = getCurrentUnixTimestamp();

  // Check if player has already submitted an answer for this question
  const existingAnswerIndex = targetPlayer.answers.findIndex(
    answer => answer.questionPosition === questionPosition
  );

  const newAnswer: PlayerAnswer = {
    questionPosition,
    answerIds,
    submittedAt,
  };

  if (existingAnswerIndex !== -1) {
    // Player is resubmitting, update the existing answer
    targetPlayer.answers[existingAnswerIndex] = newAnswer;
  } else {
    // First submission for this question
    targetPlayer.answers.push(newAnswer);
  }

  saveData();
  return {};
}

export {
  joinGame,
  adminPlayerQuestionInfo,
  adminPlayerSubmitAnswer,
};
