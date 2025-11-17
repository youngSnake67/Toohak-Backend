import { getData } from './dataStore';
import validator from 'validator';
import { StoredUser, StoredQuiz, StoredGame, Player, UserRank, FinalResults, QuestionResult, PlayerAnswer } from './interfaces';
import { ToohakError } from './toohakError';
import { ERROR_TYPES, ERROR_MESSAGES, VALIDATION, VALID_COLOURS, NameType, GAME_ACTIONS } from './constants';
import randomInteger from 'random-int';
import { saveData } from './other';

/**
 * Clears any active timers for a game.
 * Should be called when ending a game or transitioning to states where timers are not needed.
 *
 * @param {StoredGame} game - The game object whose timers should be cleared
 */
export function clearGameTimers(game: StoredGame): void {
  if (game.countdownTimer) {
    clearTimeout(game.countdownTimer);
    game.countdownTimer = undefined;
  }
  if (game.questionTimer) {
    clearTimeout(game.questionTimer);
    game.questionTimer = undefined;
  }
}

/**
 * Returns the current time as a Unix timestamp in seconds.
 *
 * @returns {number} - The current Unix timestamp.
 */
export function getCurrentUnixTimestamp(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * Generates a random player name with 5 unique letters and 3 unique digits.
 * Ensures the generated name is unique among existing player names.
 *
 * @param {string[]} existingNames - Array of existing player names to avoid duplicates.
 * @returns {string} - A unique random name in the format [5 letters][3 numbers].
 */
export function generateRandomName(existingNames: string[]): string {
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
 * Generates a specified number of unique, random colours from the valid set.
 *
 * @param {number} count - The number of unique colours to generate.
 *
 * @returns {string[]} An array of unique colour strings.
 */
export function getRandomColours(count: number): string[] {
  const shuffled = [...VALID_COLOURS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

/**
 * Finds a user by their userId.
 *
 * @param {number} userId - The ID of the user to find.
 *
 * @returns {StoredUser | undefined} - if found, otherwise undefined.
 */
export function findUserById(userId: number): StoredUser | undefined {
  return getData().users.find(user => user.userId === userId);
}

/**
 * Finds a user by their email.
 *
 * @param {string} email - The email of the user to find.
 *
 * @returns {StoredUser | undefined} - if found, otherwise undefined.
 */
export function findUserByEmail(email: string): StoredUser | undefined {
  return getData().users.find(user => user.email === email);
}

/**
 * Finds a quiz by its quizId and verifies whether the user owns that quiz.
 *
 * @param {number} userId - The ID of the user who should own the quiz.
 * @param {number} quizId - The ID of the quiz to find.
 *
 * @throws {ToohakError} If the quiz is not found or not owned by the user.
 * @returns {{ quiz: StoredQuiz }} - An object containing the quiz if found and verified.
 */
export function findAndVerifyQuizOwner(userId: number, quizId: number): { quiz: StoredQuiz } {
  const data = getData();
  const quiz = data.quizzes.find(q => q.quizId === quizId);

  if (!quiz || quiz.ownerId !== userId) {
    throw new ToohakError(ERROR_TYPES.INVALID_QUIZ_ID, ERROR_MESSAGES.QUIZ_ID_INVALID);
  }
  return { quiz };
}

/**
 * Validates the format of an email address and whether it is available.
 *
 * @param {string} email - The email to validate.
 * @param {number} [currentUserId] - ID of the user being updated, to exclude their own email from the availability check.
 *
 * @throws {ToohakError} If validation fails.
 */
export function validateEmail(email: string, currentUserId?: number): void {
  if (!validator.isEmail(email)) {
    throw new ToohakError(ERROR_TYPES.INVALID_EMAIL, ERROR_MESSAGES.EMAIL_INVALID_FORMAT);
  }

  const emailTaken = getData().users.some(user => user.email === email && user.userId !== currentUserId);
  if (emailTaken) {
    throw new ToohakError(ERROR_TYPES.INVALID_EMAIL, ERROR_MESSAGES.EMAIL_TAKEN);
  }
}

/**
 * Validates the format of a user's first or last name.
 *
 * @param {string} name - The name string to validate.
 * @param {string} nameType - A string to customise error message, e.g. 'first' or 'last'.
 *
 * @throws {ToohakError} If validation fails.
 */
export function validateName(name: string, nameType: string): void {
  const errorType = nameType === NameType.FIRST ? ERROR_TYPES.INVALID_FIRST_NAME : ERROR_TYPES.INVALID_LAST_NAME;

  if (name.length < VALIDATION.USER.NAME_MIN_LENGTH || name.length > VALIDATION.USER.NAME_MAX_LENGTH) {
    throw new ToohakError(errorType, `${nameType} name has invalid length`);
  }

  if (!VALIDATION.USER.NAME_REGEX.test(name)) {
    throw new ToohakError(errorType, `${nameType} name contains invalid characters`);
  }
}

/**
 * Validates the format of a password.
 *
 * @param {string} password - The password string to validate.
 *
 * @throws {ToohakError} If validation fails.
 */
export function validatePassword(password: string): void {
  if (password.length < VALIDATION.USER.PASSWORD_MIN_LENGTH) {
    throw new ToohakError(ERROR_TYPES.INVALID_PASSWORD, ERROR_MESSAGES.PASSWORD_TOO_SHORT);
  }

  if (!VALIDATION.USER.PASSWORD_LETTER_REGEX.test(password) || !VALIDATION.USER.PASSWORD_NUMBER_REGEX.test(password)) {
    throw new ToohakError(ERROR_TYPES.INVALID_PASSWORD, ERROR_MESSAGES.PASSWORD_FORMAT);
  }
}

/**
 * Validates the format and uniqueness of a quiz name for a specific user.
 *
 * @param {string} name - The quiz name to validate.
 * @param {number} userId - The ID of the user who owns the quiz.
 * @param {number} [quizId] - The ID of the quiz being updated, for exclusion from the duplicate check.
 *
 * @throws {ToohakError} If validation fails.
 */
export function validateQuizName(name: string, userId: number, quizId?: number): void {
  if (name.length < VALIDATION.QUIZ.NAME_MIN_LENGTH || name.length > VALIDATION.QUIZ.NAME_MAX_LENGTH) {
    throw new ToohakError(ERROR_TYPES.INVALID_QUIZ_NAME, ERROR_MESSAGES.INVALID_QUIZ_NAME);
  }

  if (!VALIDATION.QUIZ.NAME_REGEX.test(name)) {
    throw new ToohakError(ERROR_TYPES.INVALID_QUIZ_NAME, ERROR_MESSAGES.INVALID_QUIZ_NAME);
  }

  const isDuplicate = getData().quizzes.some(quiz => quiz.ownerId === userId && quiz.name === name && quiz.quizId !== quizId);
  if (isDuplicate) {
    throw new ToohakError(ERROR_TYPES.DUPLICATE_QUIZ_NAME, ERROR_MESSAGES.DUPLICATE_QUIZ_NAME);
  }
}

/**
 * Validates the length of a quiz description.
 *
 * @param {string} description - The description string to validate.
 *
 * @throws {ToohakError} If validation fails.
 */
export function validateQuizDescription(description: string): void {
  if (description.length > VALIDATION.QUIZ.DESC_MAX_LENGTH) {
    throw new ToohakError(ERROR_TYPES.INVALID_DESCRIPTION, ERROR_MESSAGES.INVALID_DESCRIPTION);
  }
}

/**
 * Validates all properties of a question body object for creating or updating a question.
 *
 * @param {object} questionBody - The question object from the request.
 * @param {StoredQuiz} quiz - The parent quiz object, needed to check total timeLimit.
 * @param {number} [existingQuestionId] - ID of the question being updated, for timeLimit calculation.
 *
 * @throws {ToohakError} If any validation fails.
 */
export function validateQuestionBody(
  questionBody: {
    question: string;
    timeLimit: number;
    points: number;
    thumbnailUrl: string;
    answerOptions: { answer: string; correct: boolean }[];
  },
  quiz: StoredQuiz,
  existingQuestionId?: number
): void {
  // INVALID_QUESTION validation
  if (questionBody.question.length < VALIDATION.QUESTION.TEXT_MIN_LENGTH || questionBody.question.length > VALIDATION.QUESTION.TEXT_MAX_LENGTH) {
    throw new ToohakError(ERROR_TYPES.INVALID_QUESTION, ERROR_MESSAGES.INVALID_QUESTION_LENGTH);
  }
  if (questionBody.points < VALIDATION.QUESTION.POINTS_MIN || questionBody.points > VALIDATION.QUESTION.POINTS_MAX) {
    throw new ToohakError(ERROR_TYPES.INVALID_QUESTION, ERROR_MESSAGES.INVALID_QUESTION_POINTS);
  }

  // INVALID_ANSWERS validation
  const { answerOptions } = questionBody;
  if (answerOptions.length < VALIDATION.QUESTION.ANSWERS_MIN_COUNT || answerOptions.length > VALIDATION.QUESTION.ANSWERS_MAX_COUNT) {
    throw new ToohakError(ERROR_TYPES.INVALID_ANSWERS, ERROR_MESSAGES.INVALID_ANSWERS_COUNT);
  }
  if (!answerOptions.some(answer => answer.correct)) {
    throw new ToohakError(ERROR_TYPES.INVALID_ANSWERS, ERROR_MESSAGES.INVALID_ANSWERS_NO_CORRECT);
  }
  const answerStrings = answerOptions.map(answer => answer.answer);
  if (new Set(answerStrings).size !== answerStrings.length) {
    throw new ToohakError(ERROR_TYPES.INVALID_ANSWERS, ERROR_MESSAGES.INVALID_ANSWERS_DUPLICATE);
  }
  for (const answer of answerOptions) {
    if (answer.answer.length < VALIDATION.QUESTION.ANSWER_TEXT_MIN_LENGTH || answer.answer.length > VALIDATION.QUESTION.ANSWER_TEXT_MAX_LENGTH) {
      throw new ToohakError(ERROR_TYPES.INVALID_ANSWERS, ERROR_MESSAGES.INVALID_ANSWERS_LENGTH);
    }
  }

  // INVALID_TIMELIMIT validation
  const otherQuestionsTime = quiz.questions.filter(q => q.questionId !== existingQuestionId).reduce((sum, q) => sum + q.timeLimit, 0);

  if (questionBody.timeLimit <= 0) {
    throw new ToohakError(ERROR_TYPES.INVALID_TIMELIMIT, ERROR_MESSAGES.INVALID_TIMELIMIT_POSITIVE);
  }
  if (otherQuestionsTime + questionBody.timeLimit > VALIDATION.QUIZ.TOTAL_TIME_LIMIT_SECONDS) {
    throw new ToohakError(ERROR_TYPES.INVALID_TIMELIMIT, ERROR_MESSAGES.INVALID_TIMELIMIT_TOTAL);
  }

  // INVALID_THUMBNAIL validation
  const { thumbnailUrl } = questionBody;
  if (thumbnailUrl === '') {
    throw new ToohakError(ERROR_TYPES.INVALID_THUMBNAIL, ERROR_MESSAGES.INVALID_THUMBNAIL_EMPTY);
  }
  if (!VALIDATION.THUMBNAIL.VALID_PROTOCOLS.some(proto => thumbnailUrl.toLowerCase().startsWith(proto))) {
    throw new ToohakError(ERROR_TYPES.INVALID_THUMBNAIL, ERROR_MESSAGES.THUMBNAIL_INVALID_FORMAT);
  }
  if (!VALIDATION.THUMBNAIL.URL_REGEX.test(thumbnailUrl)) {
    throw new ToohakError(ERROR_TYPES.INVALID_THUMBNAIL, ERROR_MESSAGES.THUMBNAIL_INVALID_FORMAT);
  }
}

/**
 * Finds a player and the game they belong to based on their player ID.
 *
 * @param {number} playerId - The ID of the player to find.
 *
 * @throws {ToohakError} If the player ID does not correspond to any player in any game.
 *
 * @returns {{ game: StoredGame, player: Player }} - An object containing the game and player.
 */
export function findGameAndPlayer(playerId: number): { game: StoredGame; player: Player } {
  // Fetch data
  const data = getData();

  for (const game of data.games) {
    const player = game.players.find(p => p.playerId === playerId);

    if (player) {
      return { game, player };
    }
  }
  // If the loop completes without finding the player
  throw new ToohakError(ERROR_TYPES.INVALID_PLAYER_ID, ERROR_MESSAGES.PLAYER_ID_INVALID);
}

/**
 * Automatically transitions from QUESTION_OPEN to QUESTION_CLOSE when time expires.
 * This is the second of only two automatic transitions in the game.
 * After this transition, the game WAITS for manual admin action (GO_TO_ANSWER).
 *
 * @param {number} gameId - The ID of the game to transition
 */
export function autoTransitionToQuestionClose(gameId: number): void {
  const data = getData();
  const game = data.games.find(g => g.gameId === gameId);

  if (!game || game.state !== 'QUESTION_OPEN') {
    // Game was ended or state changed before timer fired
    return;
  }

  game.state = 'QUESTION_CLOSE';
  game.questionTimer = undefined;
  // Game now waits indefinitely at QUESTION_CLOSE until admin sends GO_TO_ANSWER
  saveData();
}

/**
 * Automatically transitions from QUESTION_COUNTDOWN to QUESTION_OPEN after 3 seconds.
 * This is one of only two automatic transitions in the game.
 *
 * @param {number} gameId - The ID of the game to transition
 */
export function autoTransitionToQuestionOpen(gameId: number): void {
  const data = getData();
  const game = data.games.find(g => g.gameId === gameId);

  if (!game || game.state !== 'QUESTION_COUNTDOWN') {
    // Game was ended or state changed before timer fired
    return;
  }

  game.state = 'QUESTION_OPEN';
  game.questionOpenTimes.push(getCurrentUnixTimestamp());
  game.countdownTimer = undefined;

  // Now set up the automatic transition to QUESTION_CLOSE
  const currentQuestion = game.questions[game.atQuestion - 1];
  if (currentQuestion) {
    game.questionTimer = setTimeout(() => {
      autoTransitionToQuestionClose(gameId);
    }, currentQuestion.timeLimit * 1000);
  }

  saveData();
}

/**
 * Applies a state transition to a game based on the current state and action.
 *
 * This helper function implements the game state machine logic following these rules:
 * - Only TWO transitions are automatic (timer-based):
 *   1. QUESTION_COUNTDOWN -> QUESTION_OPEN (3 seconds)
 *   2. QUESTION_OPEN -> QUESTION_CLOSE (question timeLimit)
 * - ALL other transitions require manual admin actions
 * - QUESTION_CLOSE is a hard stop that requires GO_TO_ANSWER action
 *
 * @param {StoredGame} game - The game object to update
 * @param {string} action - The action to apply
 *
 * @throws {ToohakError} INCOMPATIBLE_GAME_STATE - If the action cannot be applied in the current state
 */
export function applyStateTransition(game: StoredGame, action: string): void {
  const currentState = game.state;

  // END action can be applied from any state - clear all timers
  if (action === GAME_ACTIONS.END) {
    clearGameTimers(game);
    game.state = 'END';
    return;
  }

  // GO_TO_FINAL_RESULTS can be applied from any state except END - clear all timers
  if (action === GAME_ACTIONS.GO_TO_FINAL_RESULTS) {
    if (currentState === 'END') {
      throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
    }
    clearGameTimers(game);
    game.state = 'FINAL_RESULTS';
    game.atQuestion = 0;
    return;
  }

  // Handle state-specific transitions
  switch (currentState) {
    case 'LOBBY':
      // Manual transition: LOBBY -> QUESTION_COUNTDOWN
      if (action === GAME_ACTIONS.NEXT_QUESTION) {
        game.state = 'QUESTION_COUNTDOWN';
        game.atQuestion = 1;

        // Set up automatic 3-second timer to QUESTION_OPEN
        game.countdownTimer = setTimeout(() => {
          autoTransitionToQuestionOpen(game.gameId);
        }, 3000);
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'QUESTION_COUNTDOWN':
      // Manual transition: SKIP_COUNTDOWN cancels timer and goes immediately to QUESTION_OPEN
      if (action === GAME_ACTIONS.SKIP_COUNTDOWN) {
        // Clear the countdown timer
        if (game.countdownTimer) {
          clearTimeout(game.countdownTimer);
          game.countdownTimer = undefined;
        }

        game.state = 'QUESTION_OPEN';
        game.questionOpenTimes.push(getCurrentUnixTimestamp());

        // Set up automatic timer for question timeLimit to QUESTION_CLOSE
        const currentQuestion = game.questions[game.atQuestion - 1];
        if (currentQuestion) {
          game.questionTimer = setTimeout(() => {
            autoTransitionToQuestionClose(game.gameId);
          }, currentQuestion.timeLimit * 1000);
        }
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'QUESTION_OPEN':
      // Manual transition: GO_TO_ANSWER cancels question timer and goes to ANSWER_SHOW
      if (action === GAME_ACTIONS.GO_TO_ANSWER) {
        // Clear the question timer
        if (game.questionTimer) {
          clearTimeout(game.questionTimer);
          game.questionTimer = undefined;
        }
        game.state = 'ANSWER_SHOW';
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'QUESTION_CLOSE':
      // Manual transition: GO_TO_ANSWER is the ONLY way to proceed from QUESTION_CLOSE
      // This is the critical manual stop after automatic timer expiration
      if (action === GAME_ACTIONS.GO_TO_ANSWER) {
        game.state = 'ANSWER_SHOW';
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'ANSWER_SHOW':
      // Manual transition: NEXT_QUESTION goes to next question or final results
      if (action === GAME_ACTIONS.NEXT_QUESTION) {
        // Check if there are more questions
        if (game.atQuestion < game.questions.length) {
          // Move to the next question
          game.state = 'QUESTION_COUNTDOWN';
          game.atQuestion += 1;

          // Set up automatic 3-second timer to QUESTION_OPEN
          game.countdownTimer = setTimeout(() => {
            autoTransitionToQuestionOpen(game.gameId);
          }, 3000);
        } else {
          // No more questions, go to final results
          game.state = 'FINAL_RESULTS';
          game.atQuestion = 0;
        }
      } else {
        throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
      }
      break;

    case 'FINAL_RESULTS':
      // From FINAL_RESULTS, only END action is valid (already handled above)
      throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);

    case 'END':
      // No transitions allowed from END state
      throw new ToohakError(ERROR_TYPES.INCOMPATIBLE_GAME_STATE, ERROR_MESSAGES.INCOMPATIBLE_STATE_TRANSITION);
  }
}

/**
 * Converts a map of player scores into a sorted array of ranked users as said in the task spec.
 *
 * @param { Map<string, number> } playerScores - A map where keys are player names and values are their scores
 *
 * @returns { UserRank[] } - A sorted array of players with their final scores.
 */
export function calculateFinalRankings(playerScores: Map<string, number>): UserRank[] {
  const usersRankedByScore: UserRank[] = Array.from(playerScores.entries()).map(([name, score]) => ({
    playerName: name,
    score: Math.round(score)
  }));

  // Sort users by score in descending order
  usersRankedByScore.sort((a, b) => b.score - a.score);

  return usersRankedByScore;
}

/**
 * Calculates the complete final results for a game, including ranked scores and question stats.
 *
 * @param {StoredGame} game - The game object that is in the FINAL_RESULTS state.
 *
 * @returns - An object containing the ranked user scores and question-by-question results.
 */
export function calculateGameResults(game: StoredGame): FinalResults {
  // Calculate Scores and Question Results
  const playerScores: Map<string, number> = new Map(game.players.map(player => [player.name, 0]));
  const questionResults: QuestionResult[] = [];

  game.questions.forEach((question, index) => {
    const questionPosition = index + 1;
    const questionPoints = question.points;
    const correctAnsIds = question.answerOptions.filter(a => a.correct).map(a => a.answerId).sort((a, b) => a - b);

    // Find all player submissions for the current question
    const submissions: { player: Player; answer: PlayerAnswer }[] = [];
    game.players.forEach((player) => {
      const answer = player.answers.find(answer => answer.questionPosition === questionPosition);
      if (answer) {
        submissions.push({ player, answer });
      }
    });

    // Determine who answered correctly and calculate scores
    const correctSubmissions = submissions.filter((sub) => {
      const submittedAnsIds = [...sub.answer.answerIds].sort((a, b) => a - b);
      return JSON.stringify(submittedAnsIds) === JSON.stringify(correctAnsIds);
    });

    // Sort correct submissions by time to determine rank for scoring
    correctSubmissions.sort((a, b) => a.answer.submittedAt - b.answer.submittedAt);

    correctSubmissions.forEach((sub, rankIndex) => {
      const rank = rankIndex + 1;
      const score = questionPoints * (1 / rank);
      const currentScore = playerScores.get(sub.player.name) || 0;
      playerScores.set(sub.player.name, currentScore + score);
    });

    // Calculate question-specific results for the final report
    const playersCorrectList = correctSubmissions.map(sub => sub.player.name).sort();
    const percentCorrect = Math.round((playersCorrectList.length / game.players.length) * 100);

    // Calculate averageAnswerTime
    let averageAnswerTime = 0;
    if (submissions.length > 0 && game.questionOpenTimes[index]) {
      const totalAnswerTime = submissions.reduce((sum, s) => sum + (s.answer.submittedAt - game.questionOpenTimes[index]), 0);
      averageAnswerTime = Math.round(totalAnswerTime / submissions.length);
    }

    questionResults.push({
      questionId: question.questionId,
      playersCorrect: playersCorrectList,
      averageAnswerTime: averageAnswerTime,
      percentCorrect: percentCorrect,
    });
  });

  // Format final player ranking - final scores are rounded
  const usersRankedByScore: UserRank[] = Array.from(playerScores.entries()).map(([playerName, score]) => ({
    playerName,
    score: Math.round(score)
  }));

  // Sort by score then by name
  usersRankedByScore.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.playerName.localeCompare(b.playerName);
  });

  return {
    usersRankedByScore,
    questionResults,
  };
}

/**
 * Calculates the complete results for a player for playerResults.
 *
 * Note: This helper is very different to GameResults because PlayerREsults
 *       wants scores awarded. There are also different sorting requirements
 *       as per the swagger file.
 *
 * @param {StoredGame} gameWithPlayer - The game object that the player is found in.
 *
 * @returns - an object containing the ranked user scores and question-by-question results.
 */
export function calculatePlayerResults(gameWithPlayer: StoredGame): FinalResults {
  // Score and rank calculations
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
        const timeTaken = playerAnswer.submittedAt - gameWithPlayer.questionOpenTimes[index];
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
  const usersRankedByScore = calculateFinalRankings(playerScores);

  return {
    usersRankedByScore,
    questionResults,
  };
}
