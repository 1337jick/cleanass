import { ENABLED, LEADING_TRIM_ENABLED, LEADING_TRIM_IGNORE_SELECTOR } from 'config/dev-tools';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';

/**
 * Check if text elements which may need it have leading-trim classname
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && LEADING_TRIM_ENABLED) {
    // List of elements which were checked
    const checked = new Set();

    // List of elements which are missing leading-trim
    let invalidElementsFound = [];

    /**
     * Checks if element has text child, recursive
     *
     * @param {HTMLElement} element Element
     * @returns {boolean} Text element parent if there is text, otherwise false
     */
    const hasTextChild = function (element) {
        checked.add(element);

        for (let i = 0; i < element.childNodes.length; i++) {
            const node = element.childNodes[i];
            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length) {
                return element;
            } else if (node.nodeType === Node.ELEMENT_NODE && !checked.has(node) && node.textContent.trim() !== '' && !node.matches(LEADING_TRIM_IGNORE_SELECTOR)) {
                // Deep check
                const element = hasTextChild(node);
                if (element) {
                    return element;
                }
            }
        }

        return false;
    };

    /**
     * Checks if one of the element parents in the array of parents
     *
     * @param {HTMLElement} element Element
     * @param {array} parents Parent element list
     * @returns {boolean} True if found, otherwise false
     */
    const hasParent = function (element, parents) {
        while (element.parentElement) {
            if (parents.includes(element.parentElement)) {
                return true;
            } else {
                element = element.parentElement;
            }
        }
        return false;
    };

    /**
     * Checks if one of the element parents in the set of parents
     *
     * @param {HTMLElement} element Element
     * @param {Set} parents Parent element list
     * @returns {boolean} True if found, otherwise false
     */
    const hasParentInSet = function (element, parents) {
        while (element.parentElement) {
            if (parents.has(element.parentElement)) {
                return true;
            } else {
                element = element.parentElement;
            }
        }
        return false;
    };

    /**
     * Returns elements matching selector, which already were not checked
     * and which are not in the ignoreParents list
     *
     * @param {string} selector CSS selector
     * @param {array} ignoreParents List of parents which to ignore
     * @returns {array} List of elements
     */
    const getElements = function (selector, ignoreParents = []) {
        const elements = Array.from(document.querySelectorAll(selector)).filter((element) => {
            return !hasParentInSet(element, checked);
        });

        if (!ignoreParents.length) {
            return elements;
        } else {
            return elements.filter((element) => {
                return !hasParent(element, ignoreParents);
            });
        }
    };

    /**
     * Check elements by selector
     *
     * @param {string} selector CSS selector
     * @param {boolean} [reportTextParent] Report text parent as invalid instead element matching selector
     */
    const checkElements = function (selector, reportTextParent = false) {
        const elements = getElements(selector, invalidElementsFound)
            .map((el) => {
                if (!el.closest(LEADING_TRIM_IGNORE_SELECTOR) && el.textContent.trim() !== '') {
                    const textParent = hasTextChild(el);
                    if (textParent) {
                        if (reportTextParent) {
                            return textParent;
                        } else {
                            return el;
                        }
                    }
                }
            })
            .filter((el) => !!el);

        invalidElementsFound = invalidElementsFound.concat(elements);
    };

    checkElements('h1', false);
    checkElements('h2', false);
    checkElements('h3', false);
    checkElements('h4', false);
    checkElements('h5', false);
    checkElements('p', false);
    checkElements('a', false);
    checkElements('dd', false);
    checkElements('dt', false);

    // Inside these elements could be other elements to which class should be added instead
    checkElements('li', true);
    checkElements('span', true);
    checkElements('b', true);
    checkElements('strong', true);
    checkElements('em', true);
    checkElements('i', true);
    checkElements('div', true);

    if (invalidElementsFound.length) {
        createGroup('leading-trim', `Leading-trim - Warnings: ${invalidElementsFound.length} elements missing leading-trim`, 'Elements which may need `leading-trim` classname');
        console.log(invalidElementsFound); // eslint-disable-line
        closeGroup('leading-trim');
    }
}
