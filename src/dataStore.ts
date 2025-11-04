import { DataStore } from './interfaces';

// YOU MAY MODIFY THIS OBJECT BELOW
const data: DataStore = {
  users: [],
  quizzes: [],
  sessions: [],
  games: [],
  quizIdCounter: 0,
  questionIdCounter: 0,
  answerIdCounter: 0,
  gameIdCounter: 0,
  playerIdCounter: 0,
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
            timeLastEdited: 1758686464,
            thumbnailUrl: 'http://example.com/software-engineering-thumbnail.jpg',
            questions: [
                {
                    questionId: 1,
                    question: 'What does the git command "git clone" do?',
                    duration: 20, // in seconds
                    points: 4,
                    thumbnailUrl: 'http://example.com/git-logo.png',
                    answers: [
                        {
                            answerId: 1,
                            answer: 'Copies a remote repository to your local machine',
                            correct: true,
                            colour: 'red'
                        },
                        {
                            answerId: 2,
                            answer: 'Creates a new branch',
                            correct: false,
                            colour: 'blue'
                        },
                        {
                            answerId: 3,
                            answer: 'Merges two branches together',
                            correct: false,
                            colour: 'green'
                        }
                    ]
                },
            ]
        }
    ],
    sessions: [
        {
            sessionId: 'a-long-unique-session-token-string', // A unique session generated upon login
            userId: 1 // Links this session back to the user with userId: 1
        }
    ],
    quizIdCounter: 0,
    questionIdCounter: 0,
    answerIdCounter: 0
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
