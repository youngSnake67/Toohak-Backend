import { getData } from './dataStore.js';

/**
  * Given a user's registered email and password the function
  * returns userId value
  * @param {string} email - A string containing the user's email
  * @param {string} password - A string containing the user's password
  * 
  * @returns {object} - Returns the object containing the user's userId value
*/
function adminAuthLogin(email, password) {
    return {
        userId: 1 
    }
}
/**
  * When given an admin user's updated userId, email, first and last name,
  * this function updates the properties of admin user
  *
  * @param {integer} userId - The admin user's user ID
  * @param {string} email - The admin user's email 
  * @param {string} nameFirst - The admin user's first name
  * @param {string} nameLast - The admin user's last name
  * 
  * @returns {object} - returns empty object
*/
function adminUserDetailsUpdate(userId, email, nameFirst, nameLast ) {
  return {};
}
/**
  * Given details relating to a password change, update the password of a logged in user.
  *
  * @param {number} userId - Unique identifier for the logged in user
  * @param {string} oldPassword - The user's current password they wish to change
  * @param {string} newPassword - The user's new updated password they wish to change to
  *
  * @returns {object} - Returns an empty object
*/
function adminUserPasswordUpdate(userId, oldPassword, newPassword) {
    // Fetch data from dataStore
    const userData = getData().users;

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
    user.password = newPassword;
    user.passwordHistory.push(newPassword);

    return {};
}

/**
  * Registers a new user with the given email, password, first name and last name
  *
  * @param {string} email - The email of the user to register
  * @param {string} password - The password of the user to register
  * @param {string} nameFirst - The first name of the user
  * @param {string} nameLast - The last name of the user
  *
  * @returns {object} - Object containing the userId of the newly registered user
*/

function adminAuthRegister(email, password, nameFirst, nameLast) {
    return {
        userId: 1
    };
}

/**
  * Returns details about a user given their userId
  *
  * @param {number} userId - The unique ID of the user
  *
  * @returns {object} - Object containing a user object with:
  * @returns {number} - userId - The user's ID
  * @returns {string} - name - The user's full name (first and last)
  * @returns {string} - email - The user's email
  * @returns {number} - numSuccessfulLogins - Number of successful logins
  * @returns {number} - numFailedPasswordsSinceLastLogin - Number of failed password attempts since last login
*/

function adminUserDetails(userId) {
    return {
        user: {
            userId: 1,
            name: 'Hayden Smith',
            email: 'hayden.smith@unsw.edu.au',
            numSuccessfulLogins: 3,
            numFailedPasswordsSinceLastLogin: 1,
        }
    };
}

export { adminAuthLogin, adminUserDetailsUpdate, adminUserPasswordUpdate, adminAuthRegister, adminUserDetails };