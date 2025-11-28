/* eslint no-control-regex: "off" */
import $ from 'common/jquery';
import 'jquery-validation';
import each from 'lodash/each';
import isEmailValid from 'util/form/is-email-valid.mjs';
import isPhoneNumberValid from 'util/form/is-phone-number-valid.mjs';

/*
 * Additional and improved validation methods
 */

/**
 * International email address validation method
 * Automatically validated for inputs with `type="email"`
 */
$.validator.methods.email = function (value, element) {
    return this.optional(element) || !!isEmailValid(value);
};

/**
 * Simple phone number validation method
 * Automatically validated for inputs with `type="tel"`
 */

$.validator.methods.tel = function (value, element) {
    return (
        this.optional(element) ||
        !!isPhoneNumberValid(value, {
            // If country code is required
            countryCodeRequired: false,

            // If country code is not required and country code is not specified in the phone numbers,
            // then it will be checked against all countries until one matches
            countryCodeDefault: null, // '7',
        })
    );
};

/**
 * Trim all values before validation
 * NOTE: this doesn't change input values, only validation
 */

each($.validator.methods, function (fn, name) {
    $.validator.methods[name] = function () {
        // First argument is a value
        if (typeof arguments[0] === 'string') {
            arguments[0] = arguments[0].trim();
        }

        // If input is honeypot then make it pass without actually validating anything
        if (arguments[1].closest('.sr-only[data-plugin~="inputBear"]')) {
            return true;
        }

        return fn.apply(this, arguments);
    };
});
