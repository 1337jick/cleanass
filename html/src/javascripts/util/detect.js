/* global process */
import isBot from 'util/detect-bot';

const REGEX_MOBILE_OS =
    /(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i;
const REGEX_TABLET_OS = /android|ipad|playbook|silk/i;

/**
 * Check for hover support
 *
 * @returns {boolean} True if hover is supported, otherwise false
 */

function hasHoverSupport() {
    // hover: none <- browser reports no support for hover
    // pointer: coarse <- browser has hover, but primary pointer device is low accuracy (eg. Samsung Tablet)
    const hasHoverSupport = !matchMedia('(hover: none)').matches && !matchMedia('(pointer: coarse)').matches;

    return function () {
        return hasHoverSupport;
    };
}

/**
 * Check if current browser is Safari
 *
 * @returns {boolean} True if current browser is Safari, otherwise false
 */
function isSafari() {
    let ua = navigator.userAgent;
    return /^((?!chrome|android).)*safari/i.test(ua);
}

/**
 * Check if current browser is Firefox
 *
 * @returns {boolean} True if current browser is Firefox, otherwise false
 */
function isFirefox() {
    return navigator.userAgent.toLowerCase().indexOf('firefox') > -1;
}

/**
 * Check if current OS is Mac
 *
 * @returns {boolean} True if current OS is Mac, otherwise false
 */
function isMac() {
    return navigator.platform.toUpperCase().indexOf('MAC') >= 0;
}

/**
 * Check if current OS is iOS
 */
function isIOS() {
    return (/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/**
 * Check if current OS is Android
 */
function isAndroid() {
    return navigator.userAgent.toLowerCase().indexOf('android') > -1;
}

/**
 * Check if current device is mobile device
 *
 * @returns {boolean} True if current device is mobile, otherwise false
 */
function isMobile() {
    return isPhone() || isTablet();
}

function isPhone() {
    const agent = navigator.userAgent || navigator.vendor || window.opera;
    return REGEX_MOBILE_OS.test(agent);
}

function isTablet() {
    const agent = navigator.userAgent || navigator.vendor || window.opera;
    return REGEX_TABLET_OS.test(agent);
}

/**
 * Check if in Bitrix admin
 */

function isBitrix() {
    return typeof BX !== 'undefined';
}

/**
 * Check if motion should be reduced
 * We also disable motion for bots
 */
function isReducedMotion() {
    // useReducedMotion comes from .env file FRONTEND_FEATURE_USE_REDUCED_MOTION
    return process.env.useReducedMotion !== false && (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(update: slow)').matches || isBot());
}

/**
 * Check if browser message test mode is on
 *
 * @returns {boolean} True if test mode is enabled in SCSS html/src/stylesheets/settings/_debug.scss
 */
function isBrowserMessageTestMode() {
    let isTestMode = null;
    return function () {
        if (isTestMode === null) {
            isTestMode = getComputedStyle(document.body).getPropertyValue('--test-mode');
        }
        return !!isTestMode;
    };
}

export default {
    hasHoverSupport: hasHoverSupport(),
    isSafari: isSafari,
    isMac: isMac,
    isIOS: isIOS,
    isAndroid: isAndroid,
    isMobile: isMobile,
    isPhone: isPhone,
    isTablet: isTablet,
    isFirefox: isFirefox,
    isBitrix: isBitrix,
    isReducedMotion: isReducedMotion,
    isBrowserMessageTestMode: isBrowserMessageTestMode(),
    isBot: isBot,
};
