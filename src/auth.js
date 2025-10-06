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