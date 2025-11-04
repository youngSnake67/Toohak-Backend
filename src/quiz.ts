import { getData } from './dataStore';
import {
  DataStore,
  ErrorObject,
  QuizInfo,
  QuizIdReturn,
  EmptyObject,
  StoredQuiz,
  QuizListReturn,
  QuestionIdReturn,
  StoredQuestion,
  QuestionBody,
  StoredGame,
  GameIdReturn
} from './interfaces';
import {
  createError,
  findUserById,
  findAndVerifyQuizOwner,
  validateQuizName,
  validateQuizDescription,
  validateQuestionBody,
  getRandomColours,
  getCurrentUnixTimestamp,
  hasError,
} from './helpers';
import {
  ERROR_MESSAGES,
  ERROR_TYPES,
  VALIDATION,
} from './constants';

/**
 * Removes a specified question from a given quiz.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The numeric identifier of the quiz.
 * @param {number} questionId - The ID of the question to remove.
 *
 * @returns {EmptyObject | ErrorObject} - An empty object on success, otherwise an error object.
 */
function adminQuizQuestionRemove(userId: number, quizId: number, questionId: number): EmptyObject | ErrorObject {
  // Verify existence of user and quiz and the owner of the quiz
  const quizResult = findAndVerifyQuizOwner(userId, quizId);

  // Error handling after verification
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Otherwise on success
  const { quiz } = quizResult;

  // Ensure question exists in the quiz
  const questionIndex = quiz.questions.findIndex(currQues => currQues.questionId === questionId);
  if (questionIndex === -1) {
    return createError(ERROR_TYPES.INVALID_QUESTION_ID, ERROR_MESSAGES.QUESTION_ID_NOT_IN_QUIZ);
  };

  // Delete the question from the quiz list of questions
  quiz.questions.splice(questionIndex, 1);
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  return {};
}

/**
 * Updates the name of a quiz for an authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The numeric identifier of the quiz.
 * @param {string} name - The new name for the quiz.
 *
 * @returns {EmptyObject | ErrorObject} - An empty object on success, otherwise an error object.
 */
function adminQuizNameUpdate(userId: number, quizId: number, name: string): EmptyObject | ErrorObject {
  // Check if the user with the given userId exists
  const user = findUserById(userId);

  // Error handling for UNAUTHORISED user
  if (!user) {
    return createError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // Verify existence of user and quiz and the owner of the quiz
  const quizResult = findAndVerifyQuizOwner(userId, quizId);

  // Error handling after verification
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Otherwise on success
  const { quiz } = quizResult;

  // Error handling for invalid quiz name
  const nameError = validateQuizName(name, userId, quizId);
  if (nameError) {
    return nameError;
  }

  // Update quiz name and time of last edit.
  quiz.name = name;
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  return {};
}

/**
 * Deletes a quiz permanently for an authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The identifier of the quiz to remove.
 *
 * @returns {EmptyObject | ErrorObject} - An empty object on success, otherwise an error object.
 */
function adminQuizRemove(userId: number, quizId: number): EmptyObject | ErrorObject {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Check if the user with the given userId exists
  const user = findUserById(userId);

  // Error handling for UNAUTHORISED user
  if (!user) {
    return createError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // Error handling for finding and verifying quiz ownership and existence
  const quizResult = findAndVerifyQuizOwner(userId, quizId);
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Find the quiz index and remove it from the array of quizzes in data
  const quizIndex: number = data.quizzes.findIndex(quiz => quiz.quizId === quizId);
  data.quizzes.splice(quizIndex, 1);

  return {};
}

/**
 * Creates a new quiz for the authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {string} name - The name of the new quiz.
 * @param {string} description - The description of the new quiz.
 *
 * @returns {QuizIdReturn | ErrorObject} - The quizId of the newly created quiz, or an error object.
 */
function adminQuizCreate(userId: number, name: string, description: string): QuizIdReturn | ErrorObject {
  // Fetch data for users and quizzes in dataStore
  const data: DataStore = getData();

  // Check if the user with the given userId exists
  const user = findUserById(userId);

  // Error handling for UNAUTHORISED user
  if (!user) {
    return createError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // Error handling for invalid quiz name due to invalid length or characters
  const nameError = validateQuizName(name, userId);
  if (nameError) {
    return nameError;
  }

  // Error handling for invalid quiz description due to invalid length
  const descError = validateQuizDescription(description);
  if (descError) {
    return descError;
  }

  // Increment and assign the new unique quizId
  data.quizIdCounter += 1;
  const newQuizId = data.quizIdCounter;

  // Get the current Unix timestamp in seconds
  const createdTimestamp = getCurrentUnixTimestamp();

  // Create new quiz object with new fields for Iteration 2
  const newQuiz: StoredQuiz = {
    quizId: newQuizId,
    ownerId: userId,
    name: name,
    description: description,
    timeCreated: createdTimestamp,
    timeLastEdited: createdTimestamp,
    questions: [],
  };

  // Update dataStore with the newQuiz
  data.quizzes.push(newQuiz);

  // Return the new quizId
  return {
    quizId: newQuizId
  };
}

/**
 * Creates a new question for a specified quiz.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The ID of the quiz to add the question to.
 * @param {QuestionBody} questionBody - An object containing the new question's details.
 *
 * @returns {QuestionIdReturn | ErrorObject} - The new question's ID or an error object.
 */
function adminQuizQuestionCreate(
  userId: number,
  quizId: number,
  questionBody: QuestionBody
): QuestionIdReturn | ErrorObject {
  // Fetch data from dataStore
  const data: DataStore = getData();

  // Verify existence and ownership of quiz
  const quizResult = findAndVerifyQuizOwner(userId, quizId);

  // Error handling
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Otherwise on a success case
  const { quiz } = quizResult;

  // Error handling for invalid or valid elements in question body
  const validationError = validateQuestionBody(questionBody, quiz);
  if (validationError) {
    return validationError;
  }

  // Success Logic
  // Generate a new unique questionId
  data.questionIdCounter += 1;
  const newQuestionId = data.questionIdCounter;

  // Generate unique random colors for the answerOptions
  const uniqueColors = getRandomColours(questionBody.answerOptions.length);

  // Construct the new StoredQuestion object
  const newQuestion: StoredQuestion = {
    questionId: newQuestionId,
    question: questionBody.question,
    timeLimit: questionBody.timeLimit,
    points: questionBody.points,
    thumbnailUrl: questionBody.thumbnailUrl,
    answerOptions: questionBody.answerOptions.map((ans, index) => {
      data.answerIdCounter += 1;
      return {
        answerId: data.answerIdCounter,
        answer: ans.answer,
        correct: ans.correct,
        colour: uniqueColors[index],
      };
    }),
  };

  // Update the quiz with the new question and update its last edited time
  quiz.questions.push(newQuestion);
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  // Return the new questionId
  return { questionId: newQuestionId };
}

/**
 * Updates the details of a specific question within a quiz.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The ID of the quiz containing the question.
 * @param {number} questionId - The ID of the question to update.
 * @param {QuestionBody} questionBody - The updated question details.
 *
 * @returns {EmptyObject | ErrorObject} - An empty object on success, or an error object.
 */
function adminQuizQuestionUpdate(
  userId: number,
  quizId: number,
  questionId: number,
  questionBody: QuestionBody
): EmptyObject | ErrorObject {
  // Fetch data
  const data: DataStore = getData();

  // Error handling for verification of ownership and existence of quiz
  const quizResult = findAndVerifyQuizOwner(userId, quizId);
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Otherwise success case
  const { quiz } = quizResult;

  // Error handling for invalid question ID
  const question = quiz.questions.find(quiz => quiz.questionId === questionId);
  if (!question) {
    return createError(ERROR_TYPES.INVALID_QUESTION_ID, ERROR_MESSAGES.QUESTION_ID_NOT_IN_QUIZ);
  }

  // Error handling for invalid or valid elements in question body
  const validationError = validateQuestionBody(questionBody, quiz, questionId);
  if (validationError) {
    return validationError;
  }

  // --- Success: Update Question ---
  const randomColors = getRandomColours(questionBody.answerOptions.length);

  question.question = questionBody.question;
  question.timeLimit = questionBody.timeLimit;
  question.points = questionBody.points;
  question.thumbnailUrl = questionBody.thumbnailUrl;
  question.answerOptions = questionBody.answerOptions.map((a, i) => ({
    answerId: question.answerOptions[i]?.answerId ?? ++data.answerIdCounter,
    answer: a.answer,
    correct: a.correct,
    colour: randomColors[i],
  }));

  quiz.timeLastEdited = getCurrentUnixTimestamp();

  return {};
}

/**
 * Returns a list of all the quizzes the authenticated user owns.
 *
 * @param {number} userId - The ID of the authenticated user.
 *
 * @returns {QuizListReturn | ErrorObject} - An object containing the user's quiz list, or an error object.
 */
function adminQuizList(userId: number): QuizListReturn | ErrorObject {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Checks if the user exists
  const user = findUserById(userId);
  if (!user) {
    return createError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // Main functionality to create new (not reference) an array to return with list of quizzes
  const quizList = data.quizzes.filter(quiz => quiz.ownerId === userId).map(quiz => ({ quizId: quiz.quizId, name: quiz.name }));

  return { quizzes: quizList };
}

/**
 * Retrieves all relevant information about a specific quiz for an authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The unique ID of the quiz.
 *
 * @returns {QuizInfo | ErrorObject} - A detailed object about the quiz or an error object.
 */
function adminQuizInfo(
  userId: number,
  quizId: number
): QuizInfo | ErrorObject {
  // Check if the user with the given userId exists
  const user = findUserById(userId);

  // Error handling for UNAUTHORISED user
  if (!user) {
    return createError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // Error handling for verification of ownership and existence of quiz
  const quizResult = findAndVerifyQuizOwner(userId, quizId);
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Otherwise success case
  const { quiz } = quizResult;

  // Calculate total quiz timeLimit by summing up the timeLimit of each question
  const totalTimeLimit = quiz.questions.reduce((sum, question) => sum + question.timeLimit, 0);

  // Success case: return the detailed quiz info object
  return {
    quizId: quiz.quizId,
    name: quiz.name,
    timeCreated: quiz.timeCreated,
    timeLastEdited: quiz.timeLastEdited,
    description: quiz.description,
    numQuestions: quiz.questions.length,
    questions: quiz.questions.map(q => ({
      questionId: q.questionId,
      question: q.question,
      timeLimit: q.timeLimit,
      thumbnailUrl: q.thumbnailUrl,
      points: q.points,
      answerOptions: q.answerOptions.map(a => ({
        answerId: a.answerId,
        answer: a.answer,
        colour: a.colour,
        correct: a.correct
      }))
    })),
    timeLimit: totalTimeLimit,
    thumbnailUrl: quiz.thumbnailUrl
  };
}

/**
 * Updates the description of a quiz for an authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The unique identifier for the quiz.
 * @param {string} description - The new description for the quiz.
 *
 * @returns {EmptyObject | ErrorObject} - An empty object on success, or an error object.
*/
function adminQuizDescriptionUpdate(userId: number, quizId: number, description: string): EmptyObject | ErrorObject {
  // Check if the user with the given userId exists
  const user = findUserById(userId);

  // Error handling for UNAUTHORISED user
  if (!user) {
    return createError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // Error handling for verification of ownership and existence of quiz
  const quizResult = findAndVerifyQuizOwner(userId, quizId);
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Otherwise success case
  const { quiz } = quizResult;

  // Error handling for invalid quiz description due to invalid length
  const descError = validateQuizDescription(description);
  if (descError) {
    return descError;
  }

  // Update quiz's description
  quiz.description = description;

  // Update timeLastEdited timestamp
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  return {};
}

/**
 * Updates the thumbnail URL for a quiz.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The ID of the quiz.
 * @param {string} thumbnailUrl - The URL of the updated thumbnail.
 *
 * @returns {EmptyObject | ErrorObject} - An empty object on success, or an error object.
 */
function adminQuizThumbnailUpdate(userId: number, quizId: number, thumbnailUrl: string): EmptyObject | ErrorObject {
  // Error handling for verification of ownership and existence of quiz
  const quizResult = findAndVerifyQuizOwner(userId, quizId);
  if (hasError(quizResult)) {
    return quizResult;
  }

  // Otherwise success case
  const { quiz } = quizResult;

  // Error handling for invalid extension or protocol in URL
  const lowercaseUrl = thumbnailUrl.toLowerCase();
  const hasValidExtension = VALIDATION.THUMBNAIL.VALID_EXTENSIONS.some((ext: string) => lowercaseUrl.endsWith(ext));
  const hasValidProtocol = VALIDATION.THUMBNAIL.VALID_PROTOCOLS.some((proto: string) => lowercaseUrl.startsWith(proto));

  if (!hasValidExtension || !hasValidProtocol) {
    return createError(ERROR_TYPES.INVALID_THUMBNAIL, ERROR_MESSAGES.THUMBNAIL_INVALID_FORMAT);
  }

  // Success case and main functionality
  quiz.thumbnailUrl = thumbnailUrl;
  quiz.timeLastEdited = getCurrentUnixTimestamp();

  return {};
}

/**
 * Starts a new game for a quiz.
 *
 * Copies the quiz so that edits during an active game do not affect the game.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The numeric identifier of the quiz.
 * @param {number} autoStartNum - Required number for auto-start logic (max 50).
 *
 * @returns {{ gameId: number } | ErrorObject} - Returns new gameId or an error object.
 */
function adminQuizGameStart(userId: number, quizId: number, autoStartNum: number): GameIdReturn | ErrorObject {
  const data = getData();

  // Check user exists
  const user = findUserById(userId);
  if (!user) {
    return createError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.USER_ID_INVALID);
  }

  // Verify quiz ownership
  const quizResult = findAndVerifyQuizOwner(userId, quizId);
  if (hasError(quizResult)) return quizResult;
  const { quiz } = quizResult;

  // Check quiz has questions
  if (!quiz.questions || quiz.questions.length === 0) {
    return createError(ERROR_TYPES.QUIZ_IS_EMPTY, ERROR_MESSAGES.QUIZ_IS_EMPTY);
  }

  // Validate autoStartNum (max 50)
  if (autoStartNum > 50) {
    return createError(ERROR_TYPES.INVALID_GAME, ERROR_MESSAGES.INVALID_GAME);
  }

  // Check max active games (10)
  const activeGames = data.games.filter(g => g.quizId === quizId && g.state !== 'END');
  if (activeGames.length >= 10) {
    return createError(ERROR_TYPES.MAX_ACTIVE_GAMES, ERROR_MESSAGES.MAX_ACTIVE_GAMES);
  }

  // Increment game counter
  data.gameIdCounter += 1;
  const newGameId = data.gameIdCounter;

  // Deep copy quiz questions
  const copiedQuestions = quiz.questions.map(q => ({
    ...q,
    answerOptions: q.answerOptions.map(a => ({ ...a })),
  }));

  // Create new game object
  const newGame: StoredGame = {
    gameId: newGameId,
    quizId: quiz.quizId,
    ownerId: userId,
    questions: copiedQuestions,
    state: 'LOBBY',
    currentQuestionIndex: 0,
    players: [],
  };

  data.games.push(newGame);

  return { gameId: newGame.gameId };
}

export {
  adminQuizNameUpdate,
  adminQuizRemove,
  adminQuizCreate,
  adminQuizList,
  adminQuizInfo,
  adminQuizDescriptionUpdate,
  adminQuizQuestionCreate,
  adminQuizQuestionRemove,
  adminQuizThumbnailUpdate,
  adminQuizQuestionUpdate,
  adminQuizGameStart
};
