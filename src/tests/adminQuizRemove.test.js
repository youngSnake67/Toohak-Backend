import { adminQuizRemove, adminQuizList, adminQuizCreate } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const validEmail = 'funky.email@gmail.com';
const anotherValidEmail = 'cool.email@gmail.com';
const validPassword = 'Averyvalidpassword3';
const validUserName = 'Yuva';
const validUserLastName = 'Nagia';
const nonExistentUserId = 1231231324;

const quizName = 'Yuva quiz';
const anotherQuizName = 'A very nice quiz';
const quizName2 = 'Yuva quiz2';
const validDescription = 'a very nice description';
const nonExistentQuizId = 1234431342;

describe('Tests for adminQuizRemove', () => {
    let newUserId, newUserQuiz, newUserQuiz2, secondUserId, secondUserQuiz;

    // define the data that the tests will use
    beforeEach(() => {
        clear();
        newUserId = adminAuthRegister(
            validEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;
            
        newUserQuiz = adminQuizCreate(
            newUserId, 
            quizName,
            validDescription
        ).quizId;

        newUserQuiz2 = adminQuizCreate(
            newUserId, 
            anotherQuizName,
            validDescription
        ).quizId;

        secondUserId = adminAuthRegister(
            anotherValidEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;
        secondUserQuiz = adminQuizCreate(
            secondUserId, 
            quizName2,
            validDescription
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
                    name: anotherQuizName
                }]
            });
        });

        // Remove the last quiz added so the QuizList should include the first quiz
        test('Remove last quiz so Quizlist shows 1 quiz left', () => {
            adminQuizRemove(newUserId, newUserQuiz2);
            expect(adminQuizList(newUserId)).toStrictEqual({
                quizzes: [{
                    quizId: newUserQuiz,
                    name: quizName
                }]
            });
        }); 

        // Tests the removal of quizzes from the same user consecutively
        test('Remove multiple quizzes so there is none left', () => {
            adminQuizRemove(newUserId, newUserQuiz2);
            adminQuizRemove(newUserId, newUserQuiz);
            expect(adminQuizList(newUserId,)).toStrictEqual({
                quizzes: []
            });
        }); 
    });

    describe('Fail cases', () => {
        // test the case that the userId given does not exist, expecting an error
        test('UserId does not exist', () => {
            expect(adminQuizRemove(nonExistentUserId, secondUserQuiz)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });

        // test the case that the quizId does not match a quiz which exists
        test('QuizId does not match an existing quiz', () => {
            expect(adminQuizRemove(newUserId, nonExistentQuizId)).toStrictEqual({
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