import { ENABLED, LEADING_TRIM_ENABLED } from 'config/dev-tools';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';

/**
 * Check if .leading-trim elements are not inline
 */
if (ENABLED && LEADING_TRIM_ENABLED) {
    // List of elements which are missing leading-trim
    let invalidElementsFound = [];


    document.querySelectorAll('.leading-trim').forEach((el) => {
        const style = getComputedStyle(el);

        // If element doesn't have offsetParent then it's very likely invisible
        if (style.display === 'inline' && el.offsetParent) {
            invalidElementsFound.push(el);
        }
    });

    if (invalidElementsFound.length) {
        createGroup('leading-trim', `Leading-trim - Warnings: ${invalidElementsFound.length} elements with leading-trim are "display: inline"`, 'Elemnts with .leading-trim classname must have any "display" value, except "inline" because it prevent leading-trim from working');
        console.log(invalidElementsFound); // eslint-disable-line
        closeGroup('leading-trim');
    }
}
