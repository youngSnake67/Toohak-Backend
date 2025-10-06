import { getData } from './dataStore';

import { getData } from './dataStore.js';

/**
  * Updates the name of the quiz with the given quizId
  *
  * @param {number} userId - user numeric identifier
  * @param {number} quizId - quiz numeric identifier
  * @param {string} name - the new name of the quiz
  *
  * @returns {object} - empty object
*/

function adminQuizNameUpdate(userId, quizId, name) {
    let data = getData();

    //check if the user exists
    const user = data.users.find(currUser => currUser.userId === userId);
    if (!user) {
      return {
        error: 'UNAUTHORISED', 
        message: 'No user was found with that Id'
      }
    }
    // check if the quiz name has any special characters
    let hasInvalidChar = /[^a-zA-Z0-9 ]/.test(name);
    if (hasInvalidChar) {
      return {
        error: 'INVALID_QUIZ_NAME',
        message: 'Only use alphanumeric characters and space in the name'
      }
    }
    // ensure quiz exists
    const quiz = data.quizzes.find(currQuiz => currQuiz.quizId === quizId);
    if (!quiz) {
      return {
        error: 'INVALID_QUIZ_ID', 
        message: 'Could not find that quiz'
      }
    };
    
    // check if the quiz belongs to the given user
    if (quiz.ownerId !== userId) {
      return {
        error: 'INVALID_QUIZ_ID',
        message: 'The quiz does not belong to this user'
      }
    };

    // check that the new quiz name does not already exist in the user's quizzes
    const existingName = data.quizzes.find(
      aQuiz => aQuiz.name === name && 
      aQuiz.ownerId === userId &&
      aQuiz.quizId !== quizId
    );

    if (existingName) {
      return {
        error: 'DUPLICATE_QUIZ_NAME',
        message: 'This name is already taken by another quiz owned by the same user'
      }
    }
    
    // check that the new quiz name is the correct length
    if (name.length < 3 || name.length > 30) {
      return {
        error: 'INVALID_QUIZ_NAME',
        message: 'The new quiz name must be between 3 to 30 characters long inclusive'
      }
    }

    // update quiz name and time of last edit.
    quiz.name = name;
    quiz.timeLastEdited = Math.floor(Date.now()/1000);

    return {};
}

/** 
  * Takes a quiz and deletes it permanently
  *
  * @param {number} userId - the identifier for the user
  * @param {number} quizId - the identifier for the quiz
  *
  * @returns {object} - an empty object
*/

function adminQuizRemove(userId, quizId) { 
  let data = getData();

  //check if the user exists
  const user = data.users.find(currUser => currUser.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED', 
      message: 'No user was found with that Id'
    }
  }

  // ensure quiz exists
  const quiz = data.quizzes.find(currQuiz => currQuiz.quizId === quizId);
  if (!quiz) {
    return {
      error: 'INVALID_QUIZ_ID', 
      message: 'Could not find that quiz'
    }
  };
    
  // check if the quiz belongs to the given user
  if (quiz.ownerId !== userId) {
    return {
      error: 'INVALID_QUIZ_ID',
      message: 'The quiz does not belong to this user'
    }
  };
  
  //find the quiz index and remove it from the array of quizzes in data
  const quizIndex = data.quizzes.findIndex(quiz => quiz.quizId === quizId);
  data.quizzes.splice(quizIndex, 1);

  return {};
}


/** 
  * Given basic details about a new quiz, create one for the logged in user.
  *
  * @param {number} userId - The unique identifier of the logged in user
  * @param {string} name - The name of the quiz
  * @param {string} description - The description of the quiz
  *
  * @returns {object} - Returns the quizId value of the newly created quiz
*/
function adminQuizCreate(userId, name, description) {
  // Fetch data for users and quizzes in dataStore
  const data = getData();
  const userData = getData().users;
  const quizData = getData().quizzes;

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
  }
  else if (!/^[a-zA-Z0-9 ]+$/.test(name)) {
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

  // Main function logic for creating a new quiz

  // Calculate the quizIndex for the new unique quizId
  const quizIndex = data.quizIdCounter;

  // Get the current Unix timestamp in seconds
  const createdTimestamp = Math.floor(Date.now() / 1000);

  // Create new quiz object
  const newQuiz = {
    quizId: quizIndex,
    ownerId: userId,
    name: name,
    description: description,
    timeCreated: createdTimestamp,
    timeLastEdited: createdTimestamp,
  };

  // Update dataStore quizzes and quizIdTracker
  quizData.push(newQuiz);
  data.quizIdCounter += 1;

  // Return the new quizId
  return {
      quizId: quizIndex
  };
}


/**
  * Returns a list of all the quizzes the current user owns.
  *
  * @param {number} userId - A numeric identifier for the user
  *
  * @returns {object} quizzes - An object which contains the list of quizzes of the user, each including the quizId and name
*/

function adminQuizList(userId) {
  const data = getData();
    
  // checks if the user exists
  const user = data.users.find(currUser => currUser.userId === userId);
  if (!user) {
      return {
      error: 'UNAUTHORISED', 
      message: 'No user was found with that Id'
    }
  }
    
  // adds each quiz that the owner owns to the quiz list
  let quizList = {quizzes: []};
  for (const quiz of data.quizzes) {
    if (quiz.ownerId === userId) {
      quizList.quizzes.push({
        quizId: quiz.quizId,
        name: quiz.name
      });
    }
  }
    
  return quizList;
}

/** 
  * Retrieves all relevant information about a quiz for a given user
  *
  * @param {number} userId - The unique ID of the user requesting the quiz info
  * @param {number} quizId - The unique ID of the quiz
  *
  * @returns {object} - Object containing quiz details:
  * @returns {number} - quizId - The ID of the quiz
  * @returns {string} - name - The name of the quiz
  * @returns {number} - timeCreated - The timestamp when the quiz was created
  * @returns {number} - timeLastEdited - The timestamp when the quiz was last edited
  * @returns {string} - description - The description of the quiz
*/

function adminQuizInfo(userId, quizId) {
    const data = getData();

    // Check userId is a valid user
    const user = data.users.find(u => u.userId === userId)
    if (!user) {
        return {
            error: 'UNAUTHORISED',
            message: 'userId is not valid'
        };
    }

    // Check quizId refers to a valid quiz
    const quiz = data.quizzes.find(q => q.quizId === quizId) 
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

    // Success case
    return {
        quizId: quiz.quizId,
        name: quiz.name,
        timeCreated: quiz.timeCreated,
        timeLastEdited: quiz.timeLastEdited,
        description: quiz.description
    };
}


/**
  * Updates the description of the relevant quiz.
  *
  * @param {number} userId - The unique identifier for the user.
  * @param {number} quizId - The unique identifier for the quiz.
  * @param {string} description - The new description for the quiz.
  *
  * @returns {object} - Returns an empty object.
*/
function adminQuizDescriptionUpdate(userId, quizId, description) {
  // Fetch latest user and quiz data
  const data = getData();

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

export { adminQuizNameUpdate, adminQuizRemove, adminQuizCreate, adminQuizList, adminQuizInfo, adminQuizDescriptionUpdate };