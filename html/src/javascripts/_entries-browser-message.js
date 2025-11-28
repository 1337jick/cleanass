/*
 * Browser message doesn't have "shared" file
 * It's as separate entry / file without any dependencies to other scripts it to
 * make sure it can be executed by old browsers even if any other script fails
 */
// prettier-ignore
module.exports = {
    'browser-message': [
        './modules/browser-message'
    ],
};
