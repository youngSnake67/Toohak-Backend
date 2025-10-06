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
  
  const data = getData();
  const user = data.users.find(userName => userName.email === email);

  if (!user) {
    return {
      error: "INVALID_CREDENTIALS",
      message: "Email address does not exist"
    };
  }

  //if above worked means the email address exists

  //Case where password is wrong
  if (user.password !== password) {
    user.numFailedPasswordsSinceLastLogin++;
    return {
      error: "INVALID_CREDENTIALS",
      message: "Wrong password for provided email"
    }
  }

  user.numSuccessfulLogins++;
  user.numFailedPasswordsSinceLastLogin = 0;


  //otherwise return the correct userID sicne email and password matches
  return {
    userId: user.userId
  };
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

  const data = getData();

  //find the user ID of the person
  const user = data.users.find(user => user.userId === userId);
  
  //case where the userID doesnt no exist
  if (!user) {
    return {
      error: "UNAUTHORISED",
      message: "This UserId does not exist"
    };
  }
  //If here it means that userID exists

  //case where the email is not legit
  if(!validator.isEmail(email)) {
    return {
      error: "INVALID_EMAIL",
      message: "The email is not valid"
    };
  }

  //case where the email is taken by someone else with exception its not us
  const emailTaken = data.users.find(userEmail => userEmail.email === email && userEmail.userId !== userId);
  if (emailTaken) {
    return {
      error: "INVALID_EMAIL",
      message: "Email is already used by another user"
    };
  }


  // First Name Validation
  if (nameFirst.length < 2 || nameFirst.length > 20) {
    return { error: "INVALID_FIRST_NAME", message: 'First name is invalid length' };
  }

  //NameFirst contains characters other than lowercase 
  // letters, uppercase letters, spaces, hyphens, or apostrophes
  for (let letter of nameFirst) {
      if (
          !(letter >= 'a' && letter <= 'z') &&
          !(letter >= 'A' && letter <= 'Z') &&
          letter !== ' ' &&
          letter !== '-' &&
          letter !== '\''
      ) {
          return {error: 'INVALID_FIRST_NAME', message: 'First name contains invalid character' };
          
      }
  }

  // Last Name Validation
  if (nameLast.length < 2 || nameLast.length > 20) {
    return { error: "INVALID_LAST_NAME", message: 'Last name is invalid length' };
  }

  //nameLast contains characters other than lowercase 
  // letters, uppercase letters, spaces, hyphens, or apostrophes
  for (let letter of nameLast) {
      if (
          !(letter >= 'a' && letter <= 'z') &&
          !(letter >= 'A' && letter <= 'Z') &&
          letter !== ' ' &&
          letter !== '-' &&
          letter !== '\''
      ) {
          return {error: 'INVALID_LAST_NAME', message: 'Last name contains invalid character' };
          
      }
  }

  //all correct so now update details

  user.email = email;
  user.nameFirst = nameFirst;
  user.nameLast = nameLast;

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
    user.passwordHistory.push(oldPassword);
    user.password = newPassword;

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
        passwordHistory: [],
        numSuccessfulLogins: 1,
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
  * Returns details about a user given their userId.
  *
  * @param {number} userId - The unique ID of the user.
  *
  * @returns {{user: object}|{error: string}} - On success, an object containing the user's details.
  *                                             On failure, an object containing an error message.
  * @property {number} user.userId - The user's ID.
  * @property {string} user.name - The user's full name (first and last).
  * @property {string} user.email - The user's email.
  * @property {number} user.numSuccessfulLogins - Number of successful logins.
  * @property {number} user.numFailedPasswordsSinceLastLogin - Number of failed attempts since last login.
*/

function adminUserDetails(userId) {
  // Fetch current data for users
  const userData = getData().users;

  // Check if the user with the given userId exists
  const user = userData.find(user => user.userId === userId);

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

export { adminAuthLogin, adminUserDetailsUpdate, adminUserPasswordUpdate, adminAuthRegister, adminUserDetails };