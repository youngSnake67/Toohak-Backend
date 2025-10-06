import { adminQuizNameUpdate, adminQuizInfo, adminQuizCreate } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';
const NON_EXISTENT_USER_ID = 1231231324;


const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const QUIZ_NAME3 = 'Yuva quiz3';
const VALID_DESCRIPTION = 'a very nice description';
const NEW_NAME = 'A better name';
const NON_EXISTENT_QUIZ_ID = 1234431342;
const OVERLY_LONG_NAME = 'This quiz name is very much way too longgggg';
const TOO_SHORT_NAME = 'ha';
const INVALID_QUIZ_NAME = '#21 %31w';
const INVALID_QUIZ_NAME2 = '543@!*';

describe('Tests for adminQuizNameUpdate', () => {
    let newUserId, newQuizId, secondQuizId, secondQuizId2, secondUserID;

    // define the data that the tests will use
    beforeEach(() => {
        clear();
        newUserId = adminAuthRegister(
            VALID_EMAIL, 
            VALID_PASSWORD, 
            VALID_USER_NAME, 
            VALID_USER_LAST_NAME
        ).userId;

        newQuizId = adminQuizCreate(
            newUserId, 
            QUIZ_NAME,
            VALID_DESCRIPTION
        ).quizId;

        secondUserID = adminAuthRegister(
            ANOTHER_VALID_EMAIL, 
            VALID_PASSWORD, 
            VALID_USER_NAME, 
            VALID_USER_LAST_NAME
        ).userId;

        secondQuizId = adminQuizCreate(
            secondUserID, 
            QUIZ_NAME2,
            VALID_DESCRIPTION
        ).quizId;

        secondQuizId2 = adminQuizCreate(
            secondUserID, 
            QUIZ_NAME3,
            VALID_DESCRIPTION
        ).quizId;

        // newUserId has quizzes: newQuizId
        // secondUserQuiz has quizzes: secondQuizId, secondQuizId2
    }); 

    describe('Success cases', () => {
        // checks that the function returns an empty object on success
        test('The function returns an empty object', () => {
            expect(adminQuizNameUpdate(newUserId, newQuizId, NEW_NAME)).toStrictEqual({});
        });

        // checks that the function's name has been updated in data 
        test('Updated name to "a better name"', () => {
            const BEFORE_UPDATE = Math.floor(Date.now()/1000);
            adminQuizNameUpdate(newUserId, newQuizId, NEW_NAME);
            const quizInfo = adminQuizInfo(newUserId, newQuizId);
            expect(quizInfo).toStrictEqual({
                quizId: newQuizId,
                name: NEW_NAME,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: VALID_DESCRIPTION
            });
            // check that the timeLastEdited was updated
            expect(quizInfo.timeLastEdited).toBeGreaterThanOrEqual(BEFORE_UPDATE);
        });

        // checks that multiple updates to the same quiz works as expected
        test('Updated to new name, then updated back to old name', () => {
            // updates the quiz to the new name
            adminQuizNameUpdate(newUserId, newQuizId, NEW_NAME);
            expect(adminQuizInfo(newUserId, newQuizId)).toStrictEqual({
                quizId: newQuizId,
                name: NEW_NAME,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: VALID_DESCRIPTION
            });
            // updates the quiz back to the original name
            adminQuizNameUpdate(newUserId, newQuizId, QUIZ_NAME);
            expect(adminQuizInfo(newUserId, newQuizId)).toStrictEqual({
                quizId: newQuizId,
                name: QUIZ_NAME,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: VALID_DESCRIPTION
            });

        });
        test('No error when a quiz has the same name, owner and quizId', () => {
            expect(adminQuizNameUpdate(secondUserID, secondQuizId, QUIZ_NAME2)).toStrictEqual({});
        });
    });
    
    
    describe('Fail cases', () => {
        // test the case that the userId given does not exist, expecting an error
        test('UserId does not exist', () => {
            expect(adminQuizNameUpdate(NON_EXISTENT_USER_ID, secondQuizId, NEW_NAME)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });

        // test the case that the name has non-alphanumeric characters other than a space
        test('Name has invalid characters', () => {
            expect(adminQuizNameUpdate(newUserId, secondQuizId, INVALID_QUIZ_NAME)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME', 
                message: expect.any(String)
            });
            expect(adminQuizNameUpdate(newUserId, secondQuizId, INVALID_QUIZ_NAME2)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME', 
                message: expect.any(String)
            });
        });

        // test the case that the quizId does not match a quiz which exists
        test('QuizId does not match an existing quiz', () => {
            expect(adminQuizNameUpdate(newUserId, NON_EXISTENT_QUIZ_ID, NEW_NAME)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        // test the case that the quizId does not belong to a quiz which the user owns
        test('QuizId does not match the given userId', () => {
            expect(adminQuizNameUpdate(newUserId, secondQuizId, NEW_NAME)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        // test the case that a quiz which the user owns already has the name to be updated to
        test('Returns an error because the new name already exists in the quizzes of the owner', () => {
            expect(adminQuizNameUpdate(secondUserID, secondQuizId, QUIZ_NAME3)).toStrictEqual({
                error: 'DUPLICATE_QUIZ_NAME',
                message: expect.any(String)
            });
        });

        // If the name is less than 3 characters it is invalid
        test('Name too short', () => {
            expect(adminQuizNameUpdate(secondUserID, secondQuizId, TOO_SHORT_NAME)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME',
                message: expect.any(String)
            });
        });

        // if the name is more than 30 characters it is invalid
        test('Name too long', () => {
            expect(adminQuizNameUpdate(secondUserID, secondQuizId, OVERLY_LONG_NAME)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME',
                message: expect.any(String)
            });
        });
    });
})