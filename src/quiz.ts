import { getData } from './dataStore';
import { DataStore, ErrorObject, QuizInfo, QuizIdReturn, EmptyObject, StoredQuiz, StoredUser, QuizListItem, QuizListReturn } from './interfaces';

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
  const quizIndex: number = data.quizzes.findIndex(quiz => quiz.quizId === quizId);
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

  // Update dataStore quizIdCounter BEFORE assigning it
  data.quizIdCounter += 1;

  // Calculate the quizIndex for the new unique quizId
  const quizIndex = data.quizIdCounter;

  // Get the current Unix timestamp in seconds
  const createdTimestamp = Math.floor(Date.now() / 1000);

  // Create new quiz object with new fields for Iteration 2
  const newQuiz: StoredQuiz = {
    quizId: quizIndex,
    ownerId: userId,
    name: name,
    description: description,
    timeCreated: createdTimestamp,
    timeLastEdited: createdTimestamp,
    thumbnailUrl: '',
    questions: [],
  };

  // Update dataStore with the newQuiz
  quizData.push(newQuiz);

  // Return the new quizId
  return {
    quizId: quizIndex
  };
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

export { adminQuizNameUpdate, adminQuizRemove, adminQuizCreate, adminQuizList, adminQuizInfo, adminQuizDescriptionUpdate, adminQuizThumbnailUpdate };
