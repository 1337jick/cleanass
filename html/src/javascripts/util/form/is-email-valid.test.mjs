/* global describe, test, expect */
import isEmailValid from './is-email-valid';

const VALID_EMAIL_ADDRESS = [
    'email@example.com',
    'firstname.lastname@example.com',
    'email@subdomain.example.com',
    'firstname+lastname@example.com',
    'first.name+last.name@example.com',
    'email@123.123.123.123',
    '1234567890@example.com',
    'email@example-one.com',
    '_______@example.com',
    'email@example.name',
    'email@example.museum',
    'email@example.co.jp',
    'firstname-lastname@example.com',
    'first-name-lastname@example.com',
    'first-name-lastname@example-one.com',
    'first-name-lastname@example-one.inininini',
    '1234567890123456789012345678901234567890123456789012345678901234+x@example.com',
];

const INVALID_EMAIL_ADDRESS = [
    'plainaddress',
    '#@%^%#$@#$@#.com',
    '@example.com',
    'Joe Smith <email@example.com>',
    'email.example.com',
    'email@example@example.com',
    'あいうえお@example.com',
    'email@example.com (Joe Smith)',
    'email@example',
    'email@-example.com',
    'email@example..com',
    'email@example.com...',
    'email@.com',

    '”(),:;<>[]@example.com',
    'just”not”right@example.com',
    'this is"really"notallowed@example.com',
];

describe('is email valid', () => {
    VALID_EMAIL_ADDRESS.forEach((email) => {
        test(`is email address ${email} valid`, () => {
            expect(isEmailValid(email)).toBe(true);
        });
    });
});

describe('is email invalid', () => {
    INVALID_EMAIL_ADDRESS.forEach((email) => {
        test(`is email address ${email} invalid`, () => {
            expect(isEmailValid(email)).toBe(false);
        });
    });
});
