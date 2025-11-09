import { getData } from './dataStore';
import { ToohakError } from './toohakError';
import { ERROR_TYPES, VALIDATION, GAME_STATES, ERROR_MESSAGES } from './constants';
import { Player, DataStore, PlayerQuestionInfo, StoredGame, StoredQuestion, PublicAnswerOption, EmptyObject, PlayerAnswer, FinalResults, QuestionResult, UserRank } from './interfaces';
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

/**
 * Retrieves the results for a specific question within a game
 *
 * @param {number} playerId - The id of the player making the request
 * @param {number} questionPosition - The indexed position of the question in the quiz
 *
 * @throws {ToohakError} INVALID_PLAYER_ID - If the player ID is invalid.
 * @throws {ToohakError} INVALID_POSITION - If the question position is invalid for the game.
 * @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If the game is not in the ANSWER_SHOW state.
 * @throws {ToohakError} INVALID_POSITION - If the game is not currently on the specified question.
 *
 * @returns {QuestionResult} -  object containing the total results for the question
 */
function playerQuestionResults(playerId: number, questionPosition: number): QuestionResult {
  // Fetch data
  const data = getData();

  // Initialise validitiy variables
  let gameWithPlayer = null;
  let player = null;

  // Find the game and the player within that game
  for (const game of data.games) {
    const foundPlayer = game.players.find(p => p.playerId === playerId);

    if (foundPlayer) {
      gameWithPlayer = game;
      player = foundPlayer;
      // Error handling for player id does not exist
    }
  }
  if (!gameWithPlayer || !player) {
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, ERROR_MESSAGES.PLAYER_ID_INVALID);
  }

  const questionIndex = questionPosition - 1;

  // Error handling for question position is not valid for the game
  if (questionPosition < 1 || questionIndex >= gameWithPlayer.questions.length) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, ERROR_MESSAGES.POSITION_INVALID);
  }

  // Error handling for game is not in ANSWER_SHOW state
  if (gameWithPlayer.state !== GAME_STATES.ANSWER_SHOW) {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_GAME_STATE);
  }

  // Error handling for game is not currently on this question
  if (gameWithPlayer.atQuestion !== questionPosition) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, ERROR_MESSAGES.POSITION_NOT_CURRENT);
  }

  // Create an array of correct answers based on current question
  const currentQuestion = gameWithPlayer.questions[questionIndex];
  const correctIds = currentQuestion.answerOptions.filter(ans => ans.correct).map(ans => ans.answerId).sort();

  // Calculate whether players in game were correct in answering or not
  const playersCorrect: string[] = [];
  let totalAnswerTime = 0;
  let numAnswersSubmitted = 0;

  for (const p of gameWithPlayer.players) {
    const playerAnswer = p.answers.find(ans => ans.questionPosition === questionPosition);

    if (playerAnswer) {
      // Calculate average time
      const timeTaken = playerAnswer.submittedAt - gameWithPlayer.questionOpenTime;
      totalAnswerTime += timeTaken;
      numAnswersSubmitted++;

      // Check for correctness
      const submittedIds = [...playerAnswer.answerIds].sort();
      if (JSON.stringify(submittedIds) === JSON.stringify(correctIds)) {
        playersCorrect.push(p.name);
      }
    }
  }

  // Score and time calculations
  const totalPlayers = gameWithPlayer.players.length;

  let percentCorrect;
  if (totalPlayers > 0) {
    percentCorrect = Math.round((playersCorrect.length / totalPlayers) * 100);
  } else {
    percentCorrect = 0;
  }

  let averageAnswerTime;
  if (numAnswersSubmitted > 0) {
    averageAnswerTime = Math.round(totalAnswerTime / numAnswersSubmitted);
  } else {
    averageAnswerTime = 0;
  }

  // Success case
  // names are sorted lexicographically
  return {
    questionId: currentQuestion.questionId,
    playersCorrect: playersCorrect.sort(),
    averageAnswerTime: averageAnswerTime,
    percentCorrect: percentCorrect,
  };
}
/*
 * Retrieves the final results for a completed game session for a player
 *
 * @param {number} playerId - The ID of the player requesting the results
 *
 * @throws {ToohakError} INVALID_PLAYER_ID - If the player ID is invalid.
 * @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If the game is not in the FINAL_RESULTS state.
 *
 * @returns {FinalResults} - object containing the final ranked scores and question summaries
 */
function playerResults(playerId: number): FinalResults {
  // Fetch data
  const data = getData();

  // Find the game containing the player with the given playerId
  let gameWithPlayer = null;
  for (const game of data.games) {
    if (game.players.some(p => p.playerId === playerId)) {
      gameWithPlayer = game;
      break;
    }
  }
  // Error handling for valid or invalid Player id
  if (!gameWithPlayer) {
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, ERROR_MESSAGES.PLAYER_ID_INVALID);
  }

  // Error handling, validate game state
  if (gameWithPlayer.state !== GAME_STATES.FINAL_RESULTS) {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_GAME_STATE);
  }

  // Score and rank calculations - will probs put in helper function soon
  const playerScores = new Map<string, number>();
  gameWithPlayer.players.forEach(p => playerScores.set(p.name, 0));

  const questionResults: QuestionResult[] = [];

  gameWithPlayer.questions.forEach((question, index) => {
    const questionPosition = index + 1;
    const correctIds = question.answerOptions.filter(ans => ans.correct).map(ans => ans.answerId).sort();

    const correctSubmissions: { name: string; submittedAt: number }[] = [];
    const playersCorrectNames: string[] = [];
    let totalAnswerTime = 0;
    let numAnswersSubmitted = 0;

    gameWithPlayer.players.forEach((player) => {
      const playerAnswer = player.answers.find(ans => ans.questionPosition === questionPosition);

      if (playerAnswer) {
        numAnswersSubmitted++;
        const timeTaken = playerAnswer.submittedAt - (gameWithPlayer.questionOpenTime || playerAnswer.submittedAt);
        totalAnswerTime += timeTaken;

        const submittedIds = [...playerAnswer.answerIds].sort();
        if (JSON.stringify(submittedIds) === JSON.stringify(correctIds)) {
          correctSubmissions.push({ name: player.name, submittedAt: playerAnswer.submittedAt });
          playersCorrectNames.push(player.name);
        }
      }
    });

    // Award points
    // Done considering the ranks at which players submitted their answer
    correctSubmissions.sort((a, b) => a.submittedAt - b.submittedAt);
    correctSubmissions.forEach((submission, rankIndex) => {
      const rank = rankIndex + 1;
      const scoreToAdd = question.points * (1 / rank);
      playerScores.set(submission.name, playerScores.get(submission.name)! + scoreToAdd);
    });

    // Total results
    const totalPlayers = gameWithPlayer.players.length;
    questionResults.push({
      questionId: question.questionId,
      playersCorrect: playersCorrectNames.sort(),
      averageAnswerTime: numAnswersSubmitted > 0 ? Math.round(totalAnswerTime / numAnswersSubmitted) : 0,
      percentCorrect: totalPlayers > 0 ? Math.round((playersCorrectNames.length / totalPlayers) * 100) : 0,
    });
  });

  // Format the final user rankings
  const usersRankedByScore: UserRank[] = Array.from(playerScores.entries()).map(([name, score]) => ({
    playerName: name,
    score: Math.round(score)
  }));

  // Sort users by score in descending order
  usersRankedByScore.sort((a, b) => b.score - a.score);

  return {
    usersRankedByScore,
    questionResults,
  };
}

export {
  joinGame,
  adminPlayerQuestionInfo,
  adminPlayerSubmitAnswer,
  playerQuestionResults,
  playerResults,
};
