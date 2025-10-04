import { adminQuizRemove, adminQuizList, adminQuizCreate } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalid password3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';
const NON_EXISTENT_USER_ID = 1231231324;

const QUIZ_NAME = 'Yuva quiz';
const ANOTHER_QUIZ_NAME = 'A very nice quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const VALID_DESCRIPTION = 'a very nice description';
const NON_EXISTENT_QUIZ_ID = 1234431342;

describe('Tests for adminQuizRemove', () => {
    let newUserId, newUserQuiz, newUserQuiz2, secondUserId, secondUserQuiz;

    // define the data that the tests will use
    beforeEach(() => {
        clear();
        newUserId = adminAuthRegister(
            VALID_EMAIL, 
            VALID_PASSWORD, 
            VALID_USER_NAME, 
            VALID_USER_LAST_NAME
        ).userId;
            
        newUserQuiz = adminQuizCreate(
            newUserId, 
            QUIZ_NAME,
            VALID_DESCRIPTION
        ).quizId;

        newUserQuiz2 = adminQuizCreate(
            newUserId, 
            ANOTHER_QUIZ_NAME,
            VALID_DESCRIPTION
        ).quizId;

        secondUserId = adminAuthRegister(
            ANOTHER_VALID_EMAIL, 
            VALID_PASSWORD, 
            VALID_USER_NAME, 
            VALID_USER_LAST_NAME
        ).userId;
        secondUserQuiz = adminQuizCreate(
            secondUserId, 
            QUIZ_NAME2,
            VALID_DESCRIPTION
        ).quizId;

        // newUserId has quizzes: newUserQuiz, newUserQuiz2
        // secondUserQuiz has quizzes: secondUserQuiz
    }); 
    
    describe('Success cases', () => {
        // test that the return is correct after success
        test('check that adminQuizRemove returns empty object', () => {
            expect(adminQuizRemove(secondUserId, secondUserQuiz)).toStrictEqual({});
        });
        
        // When a user has one quiz and it is removed the QuizList should be empty
        test('Remove the only quiz so QuizList shows an empty list', () => {
            adminQuizRemove(secondUserId, secondUserQuiz);
            expect(adminQuizList(secondUserId)).toStrictEqual({
                quizzes: []
            });
        });

        // Remove the first quiz added, the last quiz should still exist
        test('Remove first quiz so Quizlist shows 1 quiz left', () => {
            adminQuizRemove(newUserId, newUserQuiz);
            expect(adminQuizList(newUserId)).toStrictEqual({
                quizzes: [{
                    quizId: newUserQuiz2,
                    name: ANOTHER_QUIZ_NAME
                }]
            });
        });

        // Remove the last quiz added so the QuizList should include the first quiz
        test('Remove last quiz so Quizlist shows 1 quiz left', () => {
            adminQuizRemove(newUserId, newUserQuiz2);
            expect(adminQuizList(newUserId)).toStrictEqual({
                quizzes: [{
                    quizId: newUserQuiz,
                    name: QUIZ_NAME
                }]
            });
        }); 

        // Tests the removal of quizzes from the same user consecutively
        test('Remove multiple quizzes so there is none left', () => {
            adminQuizRemove(newUserId, newUserQuiz2);
            adminQuizRemove(newUserId, newUserQuiz);
            expect(adminQuizList(newUserId)).toStrictEqual({
                quizzes: []
            });
        }); 
    });

    describe('Fail cases', () => {
        // test the case that the userId given does not exist, expecting an error
        test('UserId does not exist', () => {
            expect(adminQuizRemove(NON_EXISTENT_USER_ID, secondUserQuiz)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });

        // test the case that the quizId does not match a quiz which exists
        test('QuizId does not match an existing quiz', () => {
            expect(adminQuizRemove(newUserId, NON_EXISTENT_QUIZ_ID)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        // test the case that the quizId does not belong to a quiz which the user owns
        test('QuizId does not match the given userId', () => {
            expect(adminQuizRemove(newUserId, secondUserQuiz)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });
    });
});