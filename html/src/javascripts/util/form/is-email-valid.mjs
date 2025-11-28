// Regex matching backend "html5" validation mode, in Symfony vendor/symfony/validator/Constraints/EmailValidator.php
const REGEX = /^[a-zA-Z0-9.!#$%&'*+\\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

/**
 * Valdiate email address
 *
 * @param {string} email Email address
 * @returns {boolean} True if email address is valid, otherwise false
 */
export default function isEmailValid(email) {
    return typeof email === 'string' && REGEX.test(email);
}
