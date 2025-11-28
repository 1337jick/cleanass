import assign from 'lodash/assign';

// List of country formats and regular expressions or custom validation functions
const PHONE_NUMBER_FORMATS = {
    // Russia
    7: /^(\(\d{3}\)|\d{3})[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/, // (123) 456 78 90 ,  123 456 78 90 ,  1234567890

    // Make sure phone number optionally starts with +, only contains digits, space, -, (, ) and has at last 4 digits
    unknown: function (phoneNumber) {
        const regex = /^(\+\d)?[\d\s-()]+$/;

        if (regex.test(phoneNumber)) {
            const digits = phoneNumber.replace(/[^\d]/g, '').length;

            if (phoneNumber[0] === '+') {
                // Minimum is 7 digits with country code
                return digits >= 7;
            } else {
                // Mininum is 4 digits without country code
                return digits >= 4;
            }
        }

        return false;
    },
};

/**
 * Matches country code and phone number
 *
 * @param {string} phoneNumber Full phone number
 * @returns {array} Country code and phone number without country code
 */
function getCountryCode(phoneNumber) {
    // Country code can be +1 ,  +12 ,  +123 ,  +1-234 ,  +1-2345 , +12-222
    const PHONE_NUMBER_COUNTRY_REGEX = /^\+(\d{1,3}(-\d{3,4})?)\s(.*)$/;
    const match = phoneNumber.match(PHONE_NUMBER_COUNTRY_REGEX);

    if (match && match[1] in PHONE_NUMBER_FORMATS) {
        // Specific country code
        return [match[1], match[3]];
    } else {
        // Couldn't figure out country code
        return [null, phoneNumber];
    }
}

/**
 * Validate a number against regex or custom function
 *
 * @param {string} phoneNumber Phone number
 * @param {regex|function} validator Either regex or a function
 * @returns {boolean} True if valid, otherwise false
 */
function validate(phoneNumber, validator) {
    if (typeof validator === 'function') {
        return validator(phoneNumber);
    } else {
        // Regex
        return validator.test(phoneNumber);
    }
}

/**
 * Validates a phone number
 *
 * @param {string} value Phone number
 * @returns {boolean} True if phone number is valid, otherwise false
 */
export default function isPhoneNumberValid(value, opts) {
    const options = assign({ countryCodeRequired: false, countryCodeDefault: '' }, opts);
    const [countryCode, phoneNumber] = getCountryCode(value);

    if (countryCode) {
        const validator = PHONE_NUMBER_FORMATS[countryCode];
        return validate(phoneNumber, validator);
    } else {
        // Couldn't find specific country code, check all codes
        for (let countryCode in PHONE_NUMBER_FORMATS) {
            if (countryCode !== 'unknown') {
                const validator = PHONE_NUMBER_FORMATS[countryCode];

                if (value[0] === '+' || !options.countryCodeRequired) {
                    // Try different variations
                    if (value.indexOf('+' + countryCode) === 0) {
                        // +country_code phone_number
                        const phoneNumber = value.replace('+' + countryCode, '').trim();
                        if (validate(phoneNumber, validator)) return true;
                    } else if (value.indexOf(countryCode) === 0) {
                        // country_code phone_number
                        const phoneNumber = value.replace(countryCode, '').trim();
                        if (validate(phoneNumber, validator)) return true;
                    } else {
                        if (!options.countryCodeDefault || countryCode === options.countryCodeDefault) {
                            // phone_number
                            const phoneNumber = value;
                            if (validate(phoneNumber, validator)) return true;
                        }
                    }
                }
            } else {
                // If country code is required then there must be '+' sign in the begining for 'unknown'
                if (value[0] === '+' || !options.countryCodeRequired) {
                    // If default country code is one of the format countries then there is no reason to add it, since
                    // it was already checked
                    if (value[0] === '+' || !options.countryCodeDefault || !PHONE_NUMBER_FORMATS[options.countryCodeDefault]) {
                        const validator = PHONE_NUMBER_FORMATS[countryCode];
                        let phoneNumber = value;

                        // Add default country code if it's required
                        if (options.countryCodeDefault && value[0] !== '+') {
                            phoneNumber = '+' + options.countryCodeDefault + ' ' + value;
                        }

                        if (validate(phoneNumber, validator)) return true;
                    }
                }
            }
        }

        return false;
    }
}
