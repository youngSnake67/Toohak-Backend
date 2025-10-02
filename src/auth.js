import { getData } from './dataStore.js';
import validator from 'validator';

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
    const data = getData();

    // Email Validation
    if (!validator.isEmail(email)) {
        return { error: 'INVALID_EMAIL', message: 'Email format is invalid' }
    }

    if (data.users.find(user => user.email === email)) {
        return { error: 'INVALID_EMAIL', message: 'Email is already registered' }
    }

    // Password Validation
    if (password.length < 8) {
        return { error: 'INVALID_PASSWORD', message: 'Password must be at least 8 characters long' };
    }

    let hasLetter = false;
    let hasNumber = false;
    for (let char of password) {
        if (char >= '0' && char <= '9') {
            hasNumber = true;
        }
        if ((char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z')) {
            hasLetter = true;
        }
    }
    if (!hasLetter || !hasNumber) {
        return { error: 'INVALID_PASSWORD', message: 'Password must contain at least one letter and one number' };
    }

    // First Name Validation
    if (nameFirst.length < 2 || nameFirst.length > 20) {
        return { error: 'INVALID_FIRST_NAME', message: 'First name has invalid length' };
    }

    for (let char of nameFirst) {
        if (
            !(char >= 'a' && char <= 'z') &&
            !(char >= 'A' && char <= 'Z') &&
            char !== ' ' &&
            char !== '-' &&
            char !== '\''
        ) {
            return { error: 'INVALID_FIRST_NAME', message: 'First name contains invalid character' };
            
        }
    }

     // Last Name Validation
    if (nameLast.length < 2 || nameLast.length > 20) {
        return { error: 'INVALID_LAST_NAME', message: 'Last name has invalid length' };
    }

    for (let char of nameLast) {
        if (
            !(char >= 'a' && char <= 'z') &&
            !(char >= 'A' && char <= 'Z') &&
            char !== ' ' &&
            char !== '-' &&
            char !== '\''
        ) {
            return { error: 'INVALID_LAST_NAME', message: 'Last name contains invalid character' };
            
        }
    }

    // Create new user
    const newUser = {
        userId: data.users.length + 1,
        email,
        password,
        nameFirst,
        nameLast,
        passwordHistory: [password],
        numSuccessfulLogins: 0,
        numFailedPasswordsSinceLastLogin: 0, 
    };

    // Add new user to users array
    data.users.push(newUser)

    // Return userId
    return {
        userId: newUser.userId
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

export { adminAuthRegister };