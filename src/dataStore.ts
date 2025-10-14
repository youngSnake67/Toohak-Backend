import { DataStore } from './interfaces';

// YOU MAY MODIFY THIS OBJECT BELOW
const data: DataStore = {
  users: [],
  quizzes: [],
  sessions: [],
  quizIdCounter: 0
  /* Follows this structure
    users: [
        {
            userId: 1,
            nameFirst: 'Hayden',
            nameLast: 'Smith',
            email: 'hayden.smith@gmail.com',
            password: 'currentPassword123', // Active password will be hashed,
            passwordHistory: [ // An array of previously used passwords
                'somePassword123',
                'anotherOldPassword456'
            ],
            numSuccessfulLogins: 1,
            numFailedPasswordsSinceLastLogin: 0
        }
    ],
    quizzes: [
        {
            quizId: 1,
            ownerId: 1, // Links the quiz to the user with userId: 1
            name: 'COMP1531 Trivia',
            description: 'Quiz about software engineering principles.',
            timeCreated: 1758686463, // Using Date.now() / 1000 for seconds;
            timeLastEdited: 1758686464
        }
    ],
    sessions: [
        {
            sessionId: 'a-long-unique-session-token-string', // A unique token generated upon login
            userId: 1 // Links this session back to the user with userId: 1
        }
    ],
    quizIdCounter: 0 // Counter to get the latest quizId to create a new quiz

  */
};

// YOU MAY MODIFY THIS OBJECT ABOVE

// YOU SHOULDNT NEED TO MODIFY THE FUNCTIONS BELOW IN ITERATION 1

/*
Example usage
  let store = getData()
  console.log(store) # Prints { 'names': ['Hayden', 'Tam', 'Rani', 'Giuliana', 'Rando'] }

  store.names.pop() // Removes the last name from the names array
  store.names.push('Jake') // Adds 'Jake' to the end of the names array

  console.log(store) # Prints { 'names': ['Hayden', 'Tam', 'Rani', 'Giuliana', 'Jake'] }
*/

/**
 * Returns the entire data object for the application.
 * The return value is typed with the DataStore interface,
 * ensuring any code that uses this function knows the exact shape of the data.
 *
 * @returns {DataStore} - The application's data object.
 */
function getData(): DataStore {
  return data;
}

export { getData };
