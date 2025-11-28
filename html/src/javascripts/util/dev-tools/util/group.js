/* global process */

let _createGroup = () => {};
let _closeGroup = () => {};
let _log = () => {};

// This code runs only in development mode and is removed from production build
if (process.env.NODE_ENV === 'development') {
    let isGroupCreated = {};

    const COLORS = {
        warning: {
            dark: {
                bg: '#413C26',
                text: '#FDF3AA',
            },
            light: {
                bg: '#FEF6D5',
                text: '#3E2F00',
            },
        },
        error: {
            dark: {
                bg: '#4E3534',
                text: '#F9DEDC',
            },
            light: {
                bg: '#FCEBEB',
                text: '#410E0B',
            },
        },
        info: {
            dark: {
                bg: 'rgba(255, 255, 255, 0.25)',
                text: '#FFF',
            },
            light: {
                bg: 'rgba(0, 0, 0, 0.25)',
                text: '#000',
            },
        },
    };

    _createGroup = function _createGroupFn(uid, title, description, style = 'warning') {
        if (!isGroupCreated[uid]) {
            isGroupCreated[uid] = true;

            const theme = window.matchMedia('(prefers-color-scheme: dark)') ? 'dark' : 'light';
            const colors = COLORS[style][theme];

            console.groupCollapsed(`%c${title}`, `background: ${colors.bg}; border-radius:0.5em; padding:0.2em 0.5em 0.1em 0.5em; color: ${colors.text};`); // eslint-disable-line

            if (description) {
                console.log(description); // eslint-disable-line
            }
        }
    };

    _closeGroup = function _closeGroupFn(uid) {
        if (isGroupCreated[uid]) {
            isGroupCreated[uid] = false;
            console.groupEnd(); // eslint-disable-line
        }
    };

    _log = function _log(style, ...args) {
        if (style) {
            const title = args[0];
            const data = args.slice(1);
            const theme = window.matchMedia('(prefers-color-scheme: dark)') ? 'dark' : 'light';
            const colors = COLORS[style][theme];

            console.log(`%c${title}`, `background: ${colors.bg}; border-radius:0.5em; padding:0.2em 0.5em 0.1em 0.5em; color: ${colors.text};`, ...data); // eslint-disable-line
        } else {
            console.log(...args); // eslint-disable-line
        }
    };
}

/**
 * Create console group
 *
 * @param {string} uid Unique group ID
 * @param {string} title Group title
 * @param {string} [description] Optional group description
 * @returns
 */
export function createGroup(uid, title, description, style = 'warning') {
    return _createGroup(uid, title, description, style);
}
export function closeGroup(uid) {
    return _closeGroup(uid);
}
export function log(...args) {
    return _log(...args);
}
