import { getData } from './dataStore';
import validator from 'validator';
import { DataStore, StoredUser, EmptyObject, ErrorObject, AuthSuccess, UserDetails } from './interfaces';
import { generateSessionId, getUserIdFromSession, removeSession } from './sessions';
import {
  createError,
  findUserById,
  findUserByEmail,
  findAndVerifyQuizOwner,
  validateEmail,
  validateName,
  validatePassword
} from './helpers';

/**
 * Given a registered user's email and password, returns their sessionId.
 *
 * @param {string} email - A string containing the user's email.
 * @param {string} password - A string containing the user's password.
 *
 * @returns {object} - Returns an object containing the user's sessionId.
 */
function adminAuthLogin(email: string, password: string): ErrorObject | AuthSuccess {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Find the relevant user in dataStore using the email and error handling
  const user = data.users.find(userName => userName.email === email);

  if (!user) {
    return {
      error: 'INVALID_CREDENTIALS',
      message: 'Email address does not exist'
    };
  }

  // Error handling for incorrect given password when attempting to login
  // Increment numFailedPasswordsSinceLastLogin in dataStore as required
  if (user.password !== password) {
    user.numFailedPasswordsSinceLastLogin++;
    return {
      error: 'INVALID_CREDENTIALS',
      message: 'Wrong password for provided email'
    };
  }

  // Main successful login logic
  user.numSuccessfulLogins++;
  user.numFailedPasswordsSinceLastLogin = 0;

  // Generate new, random sessionId
  const sessionId = generateSessionId();

  // Store the new session in the dataStore
  data.sessions.push({
    sessionId: sessionId,
    userId: user.userId
  });

  // Return the sessionId to the user
  return {
    session: sessionId
  };
}

/**
 * Given an active session, logs the user out.
 *
 * @param {string} session - A string containing the user's session.
 *
 * @returns {EmptyObject} - Returns an empty object indicating successful logout of session.
 */
function adminAuthLogout(session: string) {
  // Only remove a session that exists
  const userId = getUserIdFromSession(session);

  if (!userId) {
    return {
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid',
    };
  }

  // remove the session
  removeSession(session);

  // return empty object
  return {};
}

/**
 * Given a valid userId for an admin user and a set of properties,
 * updates the properties of this logged in admin user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {string} email - The new email for the user.
 * @param {string} nameFirst - The new first name for the user.
 * @param {string} nameLast - The new last name for the user.
 *
 * @returns {object} - Returns an empty object on success.
 */
function adminUserDetailsUpdate(userId: number, email: string, nameFirst: string, nameLast: string): EmptyObject | ErrorObject {
  // Fetch data from dataStore.js
  const data: DataStore = getData();

  // Find the relevant user in dataStore using the userId and error handling
  const user = data.users.find(user => user.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'This UserId does not exist'
    };
  }

  // Error handling for a invalid given email
  if (!validator.isEmail(email)) {
    return {
      error: 'INVALID_EMAIL',
      message: 'The email is not valid'
    };
  }

  // Error handling an email update to an email that already exists
  const emailTaken = data.users.find(userEmail => userEmail.email === email && userEmail.userId !== userId);
  if (emailTaken) {
    return {
      error: 'INVALID_EMAIL',
      message: 'Email is already used by another user'
    };
  }

  // Error handling for invalid firstname character lengths
  if (nameFirst.length < 2 || nameFirst.length > 20) {
    return {
      error: 'INVALID_FIRST_NAME',
      message: 'First name has invalid length'
    };
  }

  // Error handling for invalid firstname due to an invalid character.
  // VALID characters include:
  // - Characters in the alphabet
  // - Spaces
  // - Hyphens
  // - Apostrophes
  for (const letter of nameFirst) {
    if (
      !(letter >= 'a' && letter <= 'z')
      && !(letter >= 'A' && letter <= 'Z')
      && letter !== ' '
      && letter !== '-'
      && letter !== '\''
    ) {
      return {
        error: 'INVALID_FIRST_NAME',
        message: 'First name contains invalid character'
      };
    }
  }

  // Error handling for invalid lastname character lengths
  if (nameLast.length < 2 || nameLast.length > 20) {
    return {
      error: 'INVALID_LAST_NAME',
      message: 'Last name has invalid length'
    };
  }

  // Error handling for invalid lastname due to an invalid character.
  // VALID characters include:
  // - Characters in the alphabet
  // - Spaces
  // - Hyphens
  // - Apostrophes
  for (const letter of nameLast) {
    if (
      !(letter >= 'a' && letter <= 'z')
      && !(letter >= 'A' && letter <= 'Z')
      && letter !== ' '
      && letter !== '-'
      && letter !== '\''
    ) {
      return {
        error: 'INVALID_LAST_NAME',
        message: 'Last name contains invalid character'
      };
    }
  }

  // Main logic for updating user details
  user.email = email;
  user.nameFirst = nameFirst;
  user.nameLast = nameLast;

  return {};
}

/**
 * Given a valid userId and details relating to a password change,
 * updates the password of the logged in user.
 *
 * @param {number} userId - The ID of the authenticated user.
 * @param {string} oldPassword - The user's current password they wish to change.
 * @param {string} newPassword - The user's new password.
 *
 * @returns {object} - Returns an empty object on success.
 */
function adminUserPasswordUpdate(userId: number, oldPassword: string, newPassword: string): EmptyObject | ErrorObject {
  // Fetch data from dataStore
  const data: DataStore = getData();
  const userData = data.users;

  // Find the given user and error handle UNAUTHORISED
  const user = userData.find(user => user.userId === userId);
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'userId is not a valid user'
    };
  }

  // Error handle if oldPassword is invalid
  if (user.password !== oldPassword) {
    return {
      error: 'INVALID_OLD_PASSWORD',
      message: 'Old Password is not the correct old password.'
    };
  }

  // Error handle if newPassword is the same as oldPassword
  if (oldPassword === newPassword) {
    return {
      error: 'INVALID_NEW_PASSWORD',
      message: 'Old Password and New Password match exactly.'
    };
  }

  // Error handle newPassword has been used before by the user
  if (user.passwordHistory.includes(newPassword)) {
    return {
      error: 'INVALID_NEW_PASSWORD',
      message: 'New Password has already been used before by this user.'
    };
  }

  // Error handle newPassword being less than 8 characters long
  if (newPassword.length < 8) {
    return {
      error: 'INVALID_NEW_PASSWORD',
      message: 'New Password is less than 8 characters'
    };
  }

  // Error handle newPassword not containing at least one letter and one number
  const hasLetter = /[a-zA-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);

  if (!hasLetter || !hasNumber) {
    return {
      error: 'INVALID_NEW_PASSWORD',
      message: 'New Password does not contain at least one number and at least one letter.'
    };
  }

  // If there are no errors, proceed to main logic and update the user's password
  // Add the new password to passwordHistory for future error handling
  user.passwordHistory.push(oldPassword);
  user.password = newPassword;

  return {};
}

/**
 * Registers a new user with the given email, password, first name and last name,
 * and returns a sessionId.
 *
 * @param {string} email - The email of the user to register.
 * @param {string} password - The password of the user to register.
 * @param {string} nameFirst - The first name of the user.
 * @param {string} nameLast - The last name of the user.
 *
 * @returns {object} - Object containing the sessionId of the newly registered user.
 */
function adminAuthRegister(
  email: string,
  password: string,
  nameFirst: string,
  nameLast: string
): ErrorObject | AuthSuccess {
  // Fetch data from dataStore
  const data: DataStore = getData();

  // Error handling for a invalid email
  if (!validator.isEmail(email)) {
    return {
      error: 'INVALID_EMAIL',
      message: 'Email format is invalid'
    };
  }

  // Error handling an email registration to an email that already exists
  if (data.users.find((user: StoredUser) => user.email === email)) {
    return {
      error: 'INVALID_EMAIL',
      message: 'Email is already registered'
    };
  }

  // Error handling for a invalid password length
  if (password.length < 8) {
    return {
      error: 'INVALID_PASSWORD',
      message: 'Password must be at least 8 characters long'
    };
  }

  // Error handling for a invalid password due to a missing letter or number
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /\d/.test(password);

  if (!hasLetter || !hasNumber) {
    return {
      error: 'INVALID_PASSWORD',
      message: 'Password must contain at least one letter and one number'
    };
  }

  // Error handling for invalid firstname character lengths
  if (nameFirst.length < 2 || nameFirst.length > 20) {
    return {
      error: 'INVALID_FIRST_NAME',
      message: 'First name has invalid length'
    };
  }

  // Error handling for invalid firstname due to an invalid character.
  // VALID characters include:
  // - Characters in the alphabet
  // - Spaces
  // - Hyphens
  // - Apostrophes
  for (const letter of nameFirst) {
    if (
      !(letter >= 'a' && letter <= 'z')
      && !(letter >= 'A' && letter <= 'Z')
      && letter !== ' '
      && letter !== '-'
      && letter !== '\''
    ) {
      return {
        error: 'INVALID_FIRST_NAME',
        message: 'First name contains invalid character'
      };
    }
  }

  // Error handling for invalid lastname character lengths
  if (nameLast.length < 2 || nameLast.length > 20) {
    return {
      error: 'INVALID_LAST_NAME',
      message: 'Last name has invalid length'
    };
  }

  // Error handling for invalid lastname due to an invalid character.
  // VALID characters include:
  // - Characters in the alphabet
  // - Spaces
  // - Hyphens
  // - Apostrophes
  for (const letter of nameLast) {
    if (
      !(letter >= 'a' && letter <= 'z')
      && !(letter >= 'A' && letter <= 'Z')
      && letter !== ' '
      && letter !== '-'
      && letter !== '\''
    ) {
      return {
        error: 'INVALID_LAST_NAME',
        message: 'Last name contains invalid character'
      };
    }
  }

  // Create new user main logic
  const newUser: StoredUser = {
    userId: data.users.length + 1,
    email,
    password,
    nameFirst,
    nameLast,
    passwordHistory: [],
    numSuccessfulLogins: 1,
    numFailedPasswordsSinceLastLogin: 0,
  };

  // Add new user to users array
  data.users.push(newUser);

  // Generate new, random sessionId
  const sessionId = generateSessionId();

  // Store the new session in the dataStore
  data.sessions.push({
    sessionId: sessionId,
    userId: newUser.userId
  });

  // Return the sessionid to the user
  return {
    session: sessionId
  };
}

/**
 * Returns details about the user associated with the given userId.
 *
 * @param {number} userId - The ID of the authenticated user.
 *
 * @returns {{user: object}|{error: string}} - On success, an object containing the user's details.
 *                                             On failure, an object containing an error message.
 * @property {number} user.userId - The user's ID.
 * @property {string} user.name - The user's full name (first and last).
 * @property {string} user.email - The user's email.
 * @property {number} user.numSuccessfulLogins - Number of successful logins.
 * @property {number} user.numFailedPasswordsSinceLastLogin - Number of failed attempts since last login.
 */
function adminUserDetails(userId: number): UserDetails | ErrorObject {
  // Fetch current data for users
  const data: DataStore = getData();

  // Check if the user with the given userId exists
  const user = data.users.find(user => user.userId === userId);

  // Handle invalid userId
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'userId is not a valid user'
    };
  }

  // On success, return the user's details in the specified format
  return {
    user: {
      userId: user.userId,
      name: `${user.nameFirst} ${user.nameLast}`,
      email: user.email,
      numSuccessfulLogins: user.numSuccessfulLogins,
      numFailedPasswordsSinceLastLogin: user.numFailedPasswordsSinceLastLogin
    }
  };
}

export { adminAuthLogin, adminAuthLogout, adminUserDetailsUpdate, adminUserPasswordUpdate, adminAuthRegister, adminUserDetails };
