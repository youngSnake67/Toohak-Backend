import { getData } from './dataStore';
import {
  DataStore,
  ErrorObject,
  QuizInfo,
  QuizIdReturn,
  EmptyObject,
  StoredQuiz,
  StoredUser,
  QuizListItem,
  QuizListReturn,
  QuestionIdReturn,
  StoredQuestion,
} from './interfaces';

// Helper Functions
const VALID_COLOURS = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];

/**
 * Generates a specified number of unique, random colors from the valid set.
 *
 * @param {number} count - The number of unique colors to generate.
 * @returns {string[]} An array of unique color strings.
 */
function getRandomColors(count: number): string[] {
  const shuffled = [...VALID_COLOURS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

/**
 * Removes a question from a given quiz.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The numeric identifier of the quiz.
 * @param {number} questionId - The new name of the quiz.
 *
 * @returns {object} - Returns an empty object if successful, otherwise an error object.
 */
function adminQuizQuestionRemove(userId: number, quizId: number, questionId: number): EmptyObject | ErrorObject {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Check if the user exists
  const user: StoredUser | undefined = data.users.find(currUser => currUser.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'No user was found with that Id'
    };
  }

  // Ensure quiz exists
  const quiz: StoredQuiz | undefined = data.quizzes.find(currQuiz => currQuiz.quizId === quizId);
  if (!quiz) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'Could not find that quiz'
    };
  };

  // ensure quiz belongs to user
  if (quiz.ownerId !== userId) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'Quiz does not belong to the user'
    };
  }

  // Ensure question exists in the quiz
  const questionIndex = quiz.questions.findIndex(currQues => currQues.questionId === questionId);
  if (questionIndex === -1) {
    return {
      error: 'INVALID_QUESTION_ID',
      message: 'Could not find that question in the quiz'
    };
  };

  // Delete the question from the quiz list of questions
  quiz.questions.splice(questionIndex, 1);
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Updates the name of a quiz for an authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The numeric identifier of the quiz.
 * @param {string} name - The new name of the quiz.
 *
 * @returns {object} - Returns an empty object if successful, otherwise an error object.
 */
function adminQuizNameUpdate(userId: number, quizId: number, name: string): EmptyObject | ErrorObject {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Check if the user exists
  const user: StoredUser | undefined = data.users.find(currUser => currUser.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'No user was found with that Id'
    };
  }

  // Check if the quiz name has any special characters
  const hasInvalidChar: boolean = /[^a-zA-Z0-9 ]/.test(name);
  if (hasInvalidChar) {
    return {
      error: 'INVALID_QUIZ_NAME',
      message: 'Only use alphanumeric characters and space in the name'
    };
  }

  // Ensure quiz exists
  const quiz: StoredQuiz | undefined = data.quizzes.find(currQuiz => currQuiz.quizId === quizId);
  if (!quiz) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'Could not find that quiz'
    };
  };

  // Check if the quiz belongs to the given user
  if (quiz.ownerId !== userId) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'The quiz does not belong to this user'
    };
  };

  // Check that the new quiz name does not already exist in the user's quizzes
  const existingName: StoredQuiz | undefined = data.quizzes.find(
    aQuiz => aQuiz.name === name
      && aQuiz.ownerId === userId
      && aQuiz.quizId !== quizId
  );

  if (existingName) {
    return {
      error: 'DUPLICATE_QUIZ_NAME',
      message: 'This name is already taken by another quiz owned by the same user'
    };
  }

  // Check that the new quiz name is the correct length
  if (name.length < 3 || name.length > 30) {
    return {
      error: 'INVALID_QUIZ_NAME',
      message: 'The new quiz name must be between 3 to 30 characters long inclusive'
    };
  }

  // Update quiz name and time of last edit.
  quiz.name = name;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Deletes a quiz permanently for an authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The quiz indentifier.
 *
 * @returns {object} - Returns an empty object if successful, otherwise an error object.
 */
function adminQuizRemove(userId: number, quizId: number): EmptyObject | ErrorObject {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Check if the user exists
  const user: StoredUser | undefined = data.users.find(currUser => currUser.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'No user was found with that Id'
    };
  }

  // Ensure quiz exists
  const quiz: StoredQuiz | undefined = data.quizzes.find(currQuiz => currQuiz.quizId === quizId);
  if (!quiz) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'Could not find that quiz'
    };
  };

  // Check if the quiz belongs to the given user
  if (quiz.ownerId !== userId) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'The quiz does not belong to this user'
    };
  };

  // Find the quiz index and remove it from the array of quizzes in data
  const quizIndex: number = data.quizzes.findIndex(q => q.quizId === quizId);
  data.quizzes.splice(quizIndex, 1);

  return {};
}

/**
 * Given basic details about a new quiz, creates one for the authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {string} name - The name of the quiz.
 * @param {string} description - The description of the quiz.
 *
 * @returns {object} - Returns the quizId value of the newly created quiz.
 */
function adminQuizCreate(userId: number, name: string, description: string): QuizIdReturn | ErrorObject {
  // Fetch data for users and quizzes in dataStore
  const data: DataStore = getData();
  const userData = data.users;
  const quizData = data.quizzes;

  // Check if the user with the given userId exists
  const user = userData.find(user => user.userId === userId);

  // Error handling for UNAUTHORISED user
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'userId is not a valid user.'
    };
  }

  // Error handling for INVALID_QUIZ_NAME
  if (name.length < 3 || name.length > 30) {
    return {
      error: 'INVALID_QUIZ_NAME',
      message: 'Name is either less than 3 characters long or more than 30 characters long.'
    };
  } else if (!/^[a-zA-Z0-9 ]+$/.test(name)) {
    return {
      error: 'INVALID_QUIZ_NAME',
      message: 'Name contains invalid characters. Valid characters are alphanumeric and spaces.'
    };
  }

  // Error handling DUPLICATE_QUIZ_NAME
  const isDuplicate = quizData.some(quiz => quiz.ownerId === userId && quiz.name === name);
  if (isDuplicate) {
    return {
      error: 'DUPLICATE_QUIZ_NAME',
      message: 'Name is already used by the current logged in user for another quiz.'
    };
  }

  // Error handling INVALID_DESCRIPTION
  if (description.length > 100) {
    return {
      error: 'INVALID_DESCRIPTION',
      message: 'Description is more than 100 characters in length (note: empty strings are OK).'
    };
  }

  // Increment and assign the new unique quizId
  data.quizIdCounter += 1;
  const newQuizId = data.quizIdCounter;

  // Get the current Unix timestamp in seconds
  const createdTimestamp = Math.floor(Date.now() / 1000);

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
  quizData.push(newQuiz);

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
 * @param {object} questionBody - An object containing the new question's details.
 * @param {string} questionBody.question - The question text.
 * @param {number} questionBody.duration - The question's duration in seconds.
 * @param {number} questionBody.points - The points awarded for the question.
 * @param {string} questionBody.thumbnailUrl - URL for the question's thumbnail image.
 * @param {object[]} questionBody.answers - An array of possible answers.
 *
 * @returns {QuestionIdReturn | ErrorObject} - The new question's ID or an error object.
 */
function adminQuizQuestionCreate(
  userId: number,
  quizId: number,
  questionBody: {
    question: string;
    duration: number;
    points: number;
    thumbnailUrl: string;
    answers: { answer: string; correct: boolean }[];
  }
): QuestionIdReturn | ErrorObject {
  const data: DataStore = getData();

  // Authorisation Checks (403)
  const quiz = data.quizzes.find(q => q.quizId === quizId);
  if (!quiz) {
    return { error: 'INVALID_QUIZ_ID', message: 'Quiz ID does not refer to a valid quiz.' };
  }
  if (quiz.ownerId !== userId) {
    return { error: 'INVALID_QUIZ_ID', message: 'User is not an owner of this quiz.' };
  }

  // Input Validation (400)
  // INVALID_QUESTION
  if (questionBody.question.length < 5 || questionBody.question.length > 50) {
    return { error: 'INVALID_QUESTION', message: 'Question string must be between 5 and 50 characters.' };
  }
  if (questionBody.points < 1 || questionBody.points > 10) {
    return { error: 'INVALID_QUESTION', message: 'Points must be between 1 and 10.' };
  }

  // INVALID_ANSWERS
  if (questionBody.answers.length < 2 || questionBody.answers.length > 6) {
    return { error: 'INVALID_ANSWERS', message: 'Must provide between 2 and 6 answers.' };
  }
  if (!questionBody.answers.some(a => a.correct)) {
    return { error: 'INVALID_ANSWERS', message: 'At least one answer must be correct.' };
  }
  const answerStrings = questionBody.answers.map(a => a.answer);
  if (new Set(answerStrings).size !== answerStrings.length) {
    return { error: 'INVALID_ANSWERS', message: 'Answer strings must not be duplicates.' };
  }
  for (const answer of questionBody.answers) {
    if (answer.answer.length < 1 || answer.answer.length > 30) {
      return { error: 'INVALID_ANSWERS', message: 'Each answer must be between 1 and 30 characters.' };
    }
  }

  // INVALID_TIMELIMIT
  const currentDuration = quiz.questions.reduce((sum, q) => sum + q.duration, 0);
  if (questionBody.duration <= 0) {
    return { error: 'INVALID_TIMELIMIT', message: 'Question duration must be a positive number.' };
  }
  if (currentDuration + questionBody.duration > 180) {
    return { error: 'INVALID_TIMELIMIT', message: 'Total quiz duration cannot exceed 3 minutes.' };
  }

  // INVALID_THUMBNAIL
  if (questionBody.thumbnailUrl === '') {
    return { error: 'INVALID_THUMBNAIL', message: 'Thumbnail URL cannot be an empty string.' };
  }
  if (!questionBody.thumbnailUrl.startsWith('http://') && !questionBody.thumbnailUrl.startsWith('https://')) {
    return { error: 'INVALID_THUMBNAIL', message: 'Thumbnail URL must start with http:// or https://.' };
  }
  if (!/\.(jpg|jpeg|png)$/i.test(questionBody.thumbnailUrl)) {
    return { error: 'INVALID_THUMBNAIL', message: 'Thumbnail URL must end with .jpg, .jpeg, or .png.' };
  }

  // Success Logic
  // Generate a new unique questionId
  data.questionIdCounter += 1;
  const newQuestionId = data.questionIdCounter;

  // Generate unique random colors for the answers
  const uniqueColors = getRandomColors(questionBody.answers.length);

  // Construct the new StoredQuestion object
  const newQuestion: StoredQuestion = {
    questionId: newQuestionId,
    question: questionBody.question,
    duration: questionBody.duration,
    points: questionBody.points,
    thumbnailUrl: questionBody.thumbnailUrl,
    answers: questionBody.answers.map((ans, index) => {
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
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  // Return the new questionId
  return { questionId: newQuestionId };
}

/**
* Updates the relevant details of a specific question within a quiz.
* When successful, updates the quiz's last edited time and randomly regenerates
* colours for all answers in that question.
*
* @param {number} userId - The ID of the authenticated user.
* @param {number} quizId - The ID of the quiz containing the question.
* @param {number} questionId - The ID of the question to update.
* @param {object} questionBody - The updated question details.
* @param {string} questionBody.question - The question text.
* @param {number} questionBody.duration - The time limit in seconds.
* @param {number} questionBody.points - The points for the question.
* @param {string} questionBody.thumbnailUrl - The thumbnail URL.
* @param {Array} questionBody.answerOptions - Array of answers with text and correctness.
*
* @returns {EmptyObject | ErrorObject} - Returns {} on success, or an error object on failure.
*/
function adminQuizQuestionUpdate(
  userId: number,
  quizId: number,
  questionId: number,
  questionBody: {
    question: string;
    duration: number;
    points: number;
    thumbnailUrl: string;
    answers: { answer: string; correct: boolean }[];
  }
): EmptyObject | ErrorObject {
  const data: DataStore = getData();

  // --- Authorisation & Ownership Checks ---
  const quiz = data.quizzes.find(q => q.quizId === quizId);
  if (!quiz) {
    return { error: 'INVALID_QUIZ_ID', message: 'Quiz does not exist.' };
  }
  if (quiz.ownerId !== userId) {
    return { error: 'INVALID_QUIZ_ID', message: 'User is not the owner of this quiz.' };
  }

  const question = quiz.questions.find(q => q.questionId === questionId);
  if (!question) {
    return { error: 'INVALID_QUESTION_ID', message: 'Question ID does not exist in this quiz.' };
  }

  // --- Validation Section ---
  // INVALID_QUESTION
  if (questionBody.question.length < 5 || questionBody.question.length > 50) {
    return { error: 'INVALID_QUESTION', message: 'Question text must be between 5 and 50 characters.' };
  }
  if (questionBody.points < 1 || questionBody.points > 10) {
    return { error: 'INVALID_QUESTION', message: 'Points must be between 1 and 10.' };
  }

  // INVALID_ANSWERS
  const answers = questionBody.answers;
  if (answers.length < 2 || answers.length > 6) {
    return { error: 'INVALID_ANSWERS', message: 'Number of answers must be between 2 and 6.' };
  }
  const answerStrings = answers.map(a => a.answer);
  if (new Set(answerStrings).size !== answers.length) {
    return { error: 'INVALID_ANSWERS', message: 'Duplicate answers are not allowed.' };
  }
  for (const a of answers) {
    if (a.answer.length < 1 || a.answer.length > 30) {
      return { error: 'INVALID_ANSWERS', message: 'Each answer must be between 1 and 30 characters.' };
    }
  }
  if (!answers.some(a => a.correct)) {
    return { error: 'INVALID_ANSWERS', message: 'At least one answer must be correct.' };
  }

  // INVALID_TIMELIMIT
  const otherQuestionsDuration = quiz.questions
    .filter(q => q.questionId !== questionId)
    .reduce((sum, q) => sum + q.duration, 0);

  if (questionBody.duration <= 0) {
    return { error: 'INVALID_TIMELIMIT', message: 'Time limit must be greater than 0.' };
  }
  if (otherQuestionsDuration + questionBody.duration > 180) {
    return { error: 'INVALID_TIMELIMIT', message: 'Total quiz duration cannot exceed 3 minutes (180 seconds).' };
  }

  // INVALID_THUMBNAIL
  const url = questionBody.thumbnailUrl.toLowerCase();
  if (url === '') {
    return { error: 'INVALID_THUMBNAIL', message: 'Thumbnail URL cannot be empty.' };
  }
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return { error: 'INVALID_THUMBNAIL', message: 'Thumbnail must start with http:// or https://.' };
  }
  if (!url.endsWith('.jpg') && !url.endsWith('.jpeg') && !url.endsWith('.png')) {
    return { error: 'INVALID_THUMBNAIL', message: 'Thumbnail must end with .jpg, .jpeg, or .png.' };
  }

  // --- Success: Update Question ---
  const randomColors = getRandomColors(answers.length);

  question.question = questionBody.question;
  question.duration = questionBody.duration;
  question.points = questionBody.points;
  question.thumbnailUrl = questionBody.thumbnailUrl;
  question.answers = answers.map((a, i) => ({
    answerId: question.answers[i]?.answerId ?? ++data.answerIdCounter,
    answer: a.answer,
    correct: a.correct,
    colour: randomColors[i],
  }));

  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Returns a list of all the quizzes the authenticated user owns.
 *
 * @param {number} userId - The ID of the authenticated user.
 *
 * @returns {object} - An object which contains the list of quizzes of the user, each including the quizId and name.
 */
function adminQuizList(userId: number): QuizListReturn | ErrorObject {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Checks if the user exists
  const user: StoredUser | undefined = data.users.find(currUser => currUser.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'No user was found with that Id'
    };
  }

  // Adds each quiz that the owner owns to the quiz list
  const quizList: Array<QuizListItem> = [];
  for (const quiz of data.quizzes) {
    if (quiz.ownerId === userId) {
      quizList.push({
        quizId: quiz.quizId,
        name: quiz.name
      });
    }
  }

  return { quizzes: quizList };
}

/**
 * Retrieves all relevant information about a quiz for an authenticated user.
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
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Check userId is a valid user
  const user = data.users.find(u => u.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'userId is not valid'
    };
  }

  // Check quizId refers to a valid quiz
  const quiz = data.quizzes.find(q => q.quizId === quizId);
  if (!quiz) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'quizId does not refer to a valid quiz'
    };
  }

  // Check quizId refers to a quiz that this user owns
  if (quiz.ownerId !== userId) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'quizId does not refer to a quiz that this user owns'
    };
  }

  // Calculate total quiz duration by summing up the duration of each question
  const totalDuration = quiz.questions.reduce((sum, question) => sum + question.duration, 0);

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
      duration: q.duration,
      thumbnailUrl: q.thumbnailUrl,
      points: q.points,
      answers: q.answers.map(a => ({
        answerId: a.answerId,
        answer: a.answer,
        colour: a.colour,
        correct: a.correct
      }))
    })),
    duration: totalDuration,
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
 * @returns {object} - Returns an empty object.
*/
function adminQuizDescriptionUpdate(userId: number, quizId: number, description: string): ErrorObject | EmptyObject {
  // Fetch latest user and quiz data
  const data: DataStore = getData();

  // Get user object that matches the userId parameter
  const user = data.users.find(user => user.userId === userId);
  // Get quiz object that matches the quiz
  const quiz = data.quizzes.find(quiz => quiz.quizId === quizId);

  // Error checking for user, quiz, description length
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'userId is not a valid user'
    };
  } else if (!quiz) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'quizId does not refer to a valid quiz'
    };
  } else if (quiz.ownerId !== userId) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'quizId does not refer to a quiz that this user owns'
    };
  } else if (description.length > 100) {
    return {
      error: 'INVALID_DESCRIPTION',
      message: 'Description is more than 100 characters in length'
    };
  }

  // Update quiz's description
  quiz.description = description;

  // Update timeLastEdited timestamp
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Given basic details about a new quiz, creates one for the authenticated user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {number} quizId - The ID of the quiz.
 * @param {string} thumbnailUrl - The URL of the updated thumbnail.
 *
 * @returns {object} - Returns the quizId value of the newly created quiz.
 */
function adminQuizThumbnailUpdate(userId: number, quizId: number, thumbnailUrl: string): EmptyObject | ErrorObject {
  // Fetch data from dataStore
  const data: DataStore = getData();
  const quizData = data.quizzes;

  // Find selected quiz in dataStore array
  const quiz = quizData.find(quiz => quiz.quizId === quizId);

  // Error handling for non-existent quiz or incorrect user owner
  if (!quiz || quiz.ownerId !== userId) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'Valid session is provided, but user is not an owner of this quiz, or quiz does not exist'
    };
  }

  // Error handling for invalid extension or protocol in URL
  const lowercaseUrl = thumbnailUrl.toLowerCase();
  const validExtension = lowercaseUrl.endsWith('.jpg') || lowercaseUrl.endsWith('.jpeg') || lowercaseUrl.endsWith('.png');
  const validProtocol = lowercaseUrl.startsWith('http://') || lowercaseUrl.startsWith('https://');

  if (!validExtension || !validProtocol) {
    return {
      error: 'INVALID_THUMBNAIL',
      message: 'The thumbnailUrl does not end with one of the following filetypes (case insensitive): jpg, jpeg, png OR oes not begin with http:// or https://'
    };
  }

  // Success case and main functionality
  quiz.thumbnailUrl = thumbnailUrl;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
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
  adminQuizQuestionUpdate
};
