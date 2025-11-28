const parseComment = require('./parse-comment');

/**
 * Returns list of classnames from the file and associated code block comments
 *
 * @param {string} content File content
 * @returns {array} List of classnames and associated code block comments
 */
module.exports = function getClassNames (content) {
    const classNames = [];

    // Remove comments
    content = content.replace(/\/\/.*/g, '');

    // Extract classnames
    const regexComment = '\\/\\*([\\s\\S]*?)\\*\\/';
    const regexClassName = '([^\\s{[,.:]+)';
    const regex = new RegExp(`(^|}|${ regexComment }|\\/)[\\s\\t\\n\\r]*\\.${ regexClassName }\\s*{`, 'gm');

    content.replace(regex, (_, prefix, comment, className) => {
        comment = comment && comment !== '}' && comment !== '\\/' ? comment : '';

        classNames.push(Object.assign(parseComment(comment), { class: className }));
    });

    return classNames;
};

