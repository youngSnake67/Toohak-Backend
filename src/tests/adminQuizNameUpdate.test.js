import { adminQuizNameUpdate, adminQuizInfo } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const valid_email = 'funky.email@gmail.com';
const kim_email = 'cool.email@gmail.com';
const valid_password = '123';
const valid_user_name = 'Yuva';
const valid_user_lastname = 'N';

const quiz_name = 'Yuva quiz';
const quiz2_name = 'Yuva quiz2';
const valid_description = 'a very nice description';
const non_existent_userId = 1231231324;
const new_name = 'A better name';
const non_existent_quizId = 1234431342;
const overly_long_name = 'This quiz name is very much way too longgggg';
const too_short_name = 'ha';
const Invalid_quiz_name = '#21 %31w';
const Invalid_quiz_name2 = '543@!*';

describe('Tests for adminQuizNameUpdate', () => {
    describe('Success cases', () => {
        let new_user_ID, new_quiz_ID, second_quiz_ID, second_user_ID;
        beforeEach(() => {
            clear();
            new_user_ID = adminAuthRegister(
                valid_email, 
                valid_password, 
                valid_user_name, 
                valid_user_lastname
            );
            new_quiz_ID = adminQuizCreate(
                new_user_ID, 
                quiz_name,
                valid_description
            );

            second_user_ID = adminAuthRegister(
                kim_email, 
                valid_password, 
                valid_user_name, 
                valid_user_lastname
            );
            second_quiz_ID = adminQuizCreate(
                second_user_ID, 
                quiz2_name,
                valid_description
            );
        }); 

        test('The function returns an empty object', () => {
            expect(adminQuizNameUpdate(new_user_ID, new_quiz_ID, new_name)).toStrictEqual({});
        });

        test('Updated name to "a better name"', () => {
            adminQuizNameUpdate(new_user_ID, new_quiz_ID, new_name);
            expect(adminQuizInfo(new_user_ID, new_quiz_ID)).toStrictEqual({
                quizId: new_quiz_ID,
                name: new_name,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: valid_description
            });
        });

        test('Updated to new name, then updated back to old name', () => {
            adminQuizNameUpdate(new_user_ID, new_quiz_ID, new_name);
            expect(adminQuizInfo(new_user_ID, new_quiz_ID)).toStrictEqual({
                quizId: new_quiz_ID,
                name: new_name,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: valid_description
            });
            adminQuizNameUpdate(new_user_ID, new_quiz_ID, quiz_name);
            expect(adminQuizInfo(new_user_ID, new_quiz_ID)).toStrictEqual({
                quizId: new_quiz_ID,
                name: quiz_name,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: valid_description
            });
        });
    });
    
    
    describe('Fail cases', () => {
        test('userId does not exist', () => {
            expect(adminQuizNameUpdate(non_existent_userId, second_quiz_ID, new_name)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });

        test('name has invalid characters', () => {
            expect(adminQuizNameUpdate(new_user_ID, second_quiz_ID, Invalid_quiz_name)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME', 
                message: expect.any(String)
            });
            expect(adminQuizNameUpdate(new_user_ID, second_quiz_ID, Invalid_quiz_name2)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match an existing quiz', () => {
            expect(adminQuizNameUpdate(new_user_ID, non_existent_quizId, new_name)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match the given userId', () => {
            expect(adminQuizNameUpdate(new_user_ID, second_quiz_ID, new_name)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        test('name to update already taken by another quiz', () => {
            expect(adminQuizNameUpdate(second_user_ID, second_quiz_ID, quiz_name)).toStrictEqual({
                error: 'DUPLICATE_QUIZ_NAME',
                message: expect.any(String)
            });
        });

        test('Name too short', () => {
            expect(adminQuizNameUpdate(second_user_ID, second_quiz_ID, too_short_name)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME',
                message: expect.any(String)
            });
        });

        test('Name too long', () => {
            expect(adminQuizNameUpdate(second_user_ID, second_quiz_ID, overly_long_name)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME',
                message: expect.any(String)
            });
        })

    });
})