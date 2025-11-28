import each from 'lodash/each';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';
import { ENABLED, UNDEFINED_CLASSNAMES_ENABLED, UNDEFINED_CLASSNAMES_IGNORE, UNDEFINED_CLASSNAMES_ELEMENTS_IGNORE, UNDEFINED_CLASSNAMES_IGNORE_MODIFIER_PARENT } from 'config/dev-tools';

/**
 * Find applied classnames and check if they are defined in CSS
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && UNDEFINED_CLASSNAMES_ENABLED) {
    const UNDEFINED_CLASSNAMES_IGNORE_STRING = UNDEFINED_CLASSNAMES_IGNORE.filter((className) => typeof className === 'string');
    const UNDEFINED_CLASSNAMES_IGNORE_REGEX = UNDEFINED_CLASSNAMES_IGNORE.filter((className) => className instanceof RegExp);

    /**
     * Returns list of CSS selector texts from CSSRuleList
     *
     * @param {CSSRuleList} rules Rule list
     * @returns {Array} List of CSS selectors
     */
    const getRuleSelectorTexts = function getRuleSelectorTexts(rules) {
        let selectors = [];

        each(rules || {}, (rule) => {
            if (rule.type === CSSRule.MEDIA_RULE) {
                selectors = selectors.concat(getRuleSelectorTexts(rule.cssRules));
            } else if (rule.type === CSSRule.STYLE_RULE) {
                selectors.push(rule.selectorText);
            }
        });

        return selectors;
    };

    /**
     * Returns list of CSS selector texts from all CSS files
     *
     * @returns {Array} List of CSS selectors
     */
    const getAllRuleSelectorTexts = function getAllRuleSelectorTexts() {
        let selectors = [];

        each(document.styleSheets, (stylesheet) => {
            let rules = null;

            try {
                rules = stylesheet.rules || stylesheet.cssRules;
                selectors = selectors.concat(getRuleSelectorTexts(rules));
            } catch (err) {
                // CSS files which are not from same origin will fail
            }
        });

        return selectors;
    };

    /**
     * Check if classname should be ignored
     *
     * @param {string} className Class name
     * @returns {boolean} True if classname should be ignored, otherwise false
     */
    const shouldIgnoreClassName = function shouldIgnoreClassName(className) {
        if (UNDEFINED_CLASSNAMES_IGNORE_STRING.includes(className)) {
            return true;
        } else {
            return UNDEFINED_CLASSNAMES_IGNORE_REGEX.some((regex) => {
                return regex.test(className);
            });
        }
    };

    /**
     * Check if element should be ignored
     *
     * @param {HTMLElement} element Elemnet
     * @returns {boolean} True if element should be ignored, otherwise false
     */
    const shouldIgnoreElement = function shouldIgnoreElement(element) {
        return UNDEFINED_CLASSNAMES_ELEMENTS_IGNORE.some((selector) => {
            return element.matches(selector);
        });
    };

    // Get all classnames from all elements
    const classNames = [];
    const classNamesMap = {};

    document.querySelectorAll('[class]').forEach((element) => {
        if (!shouldIgnoreElement(element)) {
            const className = typeof element.className === 'string' ? element.className.split(' ') : [];

            for (let i = 0; i < className.length; i++) {
                // Trim and escape characters
                const classNamePart = className[i].trim();

                // Ignore classnames which are in ignore list
                if (classNamePart && !shouldIgnoreClassName(classNamePart)) {
                    if (!(classNamePart in classNamesMap)) {
                        classNames.push(classNamePart);
                        classNamesMap[classNamePart] = [];
                    }

                    classNamesMap[classNamePart].push(element);
                }
            }
        }
    });

    // Itterate over all classnames and selectors and find missing ones
    if (classNames.length) {
        const cssSelectors = getAllRuleSelectorTexts();
        const undefinedList = [];

        for (let i = 0; i < classNames.length; i++) {
            // We need to escape special characters in classnames
            const className = classNames[i];
            const classNameEscaped = className.replace(/:/g, '\\:').replace(/\./g, '\\.').replace(/%/g, '\\%');
            let found = false;

            for (let k = 0; k < cssSelectors.length; k++) {
                if (
                    // Check for classname after which is one of the characters " ,:)."
                    cssSelectors[k].includes(`.${className} `) ||
                    cssSelectors[k].includes(`.${classNameEscaped} `) ||
                    cssSelectors[k].includes(`.${className},`) ||
                    cssSelectors[k].includes(`.${classNameEscaped},`) ||
                    cssSelectors[k].includes(`.${className}:`) ||
                    cssSelectors[k].includes(`.${classNameEscaped}:`) ||
                    cssSelectors[k].includes(`.${className})`) ||
                    cssSelectors[k].includes(`.${classNameEscaped})`) ||
                    cssSelectors[k].includes(`.${className}.`) ||
                    cssSelectors[k].includes(`.${classNameEscaped}.`) ||
                    cssSelectors[k].includes(`.${className}[`) ||
                    cssSelectors[k].includes(`.${classNameEscaped}[`) ||
                    cssSelectors[k].endsWith(`.${className}`) ||
                    cssSelectors[k].endsWith(`.${classNameEscaped}`)
                ) {
                    found = true;
                    break;
                } else if (UNDEFINED_CLASSNAMES_IGNORE_MODIFIER_PARENT && (cssSelectors[k].includes(`.${className}__`) || cssSelectors[k].includes(`.${classNameEscaped}__`))) {
                    found = true;
                    break;
                }
            }

            if (!found) {
                undefinedList.push(className);
            }
        }

        // Output messages to the console
        if (undefinedList.length) {
            createGroup('undefined-classnames', `Undefined classnames - ${undefinedList.length} warnings`, 'List of classnames found in document which are not defined in CSS');

            undefinedList.forEach((className) => {
                console.warn(`    class "${className}" used in\n`, classNamesMap[className]);
            });

            closeGroup('undefined-classnames');
        }
    }
}
