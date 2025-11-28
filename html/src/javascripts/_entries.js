/*
 * All files listed in here are created / compiled and additionally
 * shared.js is automatically created, which contains all common JS (chunks / modules imported from more than 1 entry files).
 */
// prettier-ignore
module.exports = {
    // 'shared.js' will not be executed by itself, we need a separate script file which will call './common/index'
    // If page doesn't have a sepcific .js file, then this 'blank.js' should be used
    'blank':             [
        './common/index'
    ],
};
