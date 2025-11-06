```javascript
let data = {
    // TODO: insert your data structure that contains 
    // users + quizzes here

    users: [
        {
            userId: 1,
            nameFirst: 'Hayden',
            nameLast: 'Smith',
            email: 'hayden.smith@gmail.com',
            password: 'somePassword123', // Password will be hashed
            passwordHistory: [password],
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
            timeCreated: 1758686463292, // Using Date.now();
            timeLastEdited: 1758686463293
        }
    ]
}
```

[Optional] short description:
Our data will be stored in a single global object called 'data'. This object will contain arrays for users and quizzes, allowing us to store multiple entries for each.

The 'users' array contains the objects for all registered users with a unique Id, personal details, password for authentication, and login statistics.

The 'quizzes' array contains the objects for all quizzes with a unique quizId, ownerId which corresponds to a userId from the 'users' array, a description, and time statistics.