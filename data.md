```javascript
let data = {
    // TODO: insert your data structure that contains 
    // users + quizzes here

    users: [
        userId: 1,
        nameFirst: 'Hayden',
        nameLast: 'Smith',
        email: 'hayden.smith@gmail.com',
        password: 'somePassword123', // Password will be hashed
        numSuccessfulLogins: 1,
        numFailedPasswordsSinceLastLogin: 0
    ],
    quizzes: [
        quizId: 1,
        ownerId: 1, // Links the quiz to the user with userId: 1
        name: 'COMP1531 Trivia',
        description: 'Quiz about software engineering principles.',
        timeCreated: 1758686463292, // Using Date.now();
        timeLastEdited: 1758686463293
    ]
}
```

[Optional] short description: 
