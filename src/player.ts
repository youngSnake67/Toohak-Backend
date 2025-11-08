import { getData } from './dataStore';
import {
  EmptyObject,
  DataStore,
  StoredGame,
  Player,
  PlayerAnswer,
} from './interfaces';
import {
  ERROR_TYPES,
  ERROR_MESSAGES,
} from './constants';
import { saveData } from './other';
import { ToohakError } from './toohakError';
import { getCurrentUnixTimestamp } from './helpers';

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
export function adminPlayerSubmitAnswer(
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
    throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, 'Player ID does not exist.');
  }

  // Validation 2: Check if question position is valid for the game
  if (questionPosition < 1 || questionPosition > targetGame.questions.length) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, 'Question position is not valid for this game.');
  }

  // Validation 3: Check if game is currently on this question
  if (targetGame.atQuestion !== questionPosition) {
    throw new ToohakError(ERROR_TYPES.INVALID_POSITION, 'Game is not currently on this question.');
  }

  // Validation 4: Check if game is in QUESTION_OPEN state
  if (targetGame.state !== 'QUESTION_OPEN') {
    throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, 'Game is not in QUESTION_OPEN state.');
  }

  // Get the current question based on position (convert 1-indexed to 0-indexed)
  const currentQuestion = targetGame.questions[questionPosition - 1];

  // Validation 5: Check if at least one answer ID is provided
  if (answerIds.length === 0) {
    throw new ToohakError(ERROR_TYPES.INVALID_ANSWER_IDS, 'At least one answer ID must be provided.');
  }

  // Validation 6: Check if there are duplicate answer IDs
  const uniqueAnswerIds = new Set(answerIds);
  if (uniqueAnswerIds.size !== answerIds.length) {
    throw new ToohakError(ERROR_TYPES.INVALID_ANSWER_IDS, 'Answer IDs must not contain duplicates.');
  }

  // Validation 7: Check if all answer IDs are valid for this question
  const validAnswerIds = currentQuestion.answerOptions.map(answer => answer.answerId);
  for (const answerId of answerIds) {
    if (!validAnswerIds.includes(answerId)) {
      throw new ToohakError(ERROR_TYPES.INVALID_ANSWER_IDS, 'One or more answer IDs are not valid for this question.');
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
