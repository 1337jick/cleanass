/* global describe, test, expect */
import isPhoneNumberValid from './is-phone-number-valid';

const VALID_PHONE_NUMBERS = [
    '+12065550100',
    '+442079460881',
    '+44 2079460881',
    '+44 207 9460881',
    '+44 (207) 9460881',
    '123-456-7890',
    '(123)-456-7890',
    '123 456 7890',
    '442079460881',
];

const INVALID_PHONE_NUMBERS = [
    'plainaddress',
    '+44 example',
    '+44 example 123',
    '+44 2079460881#123', // no special symbols
    '093.535.7942', // we don't allow these
];

describe('is phone number valid', () => {
    VALID_PHONE_NUMBERS.forEach((phone) => {
        test(`is phone number address ${ phone } valid`, () => {
            expect(isPhoneNumberValid(phone)).toBe(true);
        });
    });
});

describe('is phone number invalid', () => {
    INVALID_PHONE_NUMBERS.forEach((phone) => {
        test(`is phone number address ${ phone } invalid`, () => {
            expect(isPhoneNumberValid(phone)).toBe(false);
        });
    });
});
