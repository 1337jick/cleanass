import $ from 'common/jquery';
import { ENABLED, SMOOTH_SCROLL_ENABLED } from 'config/dev-tools';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';

/**
 * Check if H1 exists, if heading order is correct, if buttons have text or aria-label, etc.
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && SMOOTH_SCROLL_ENABLED) {
    /*
     * Check if smooth scroll sticky ID is not data-scroll-section
     */
    $('[id][data-scroll-section]').each((_, section) => {
        const selector = `#${section.id}`;
        const sticky = document.querySelector(`[data-scroll-sticky][data-scroll-target="${CSS.escape(selector)}"]`);

        if (sticky) {
            createGroup('smooth-scroll', 'Smooth Scroll - Errors', '', 'error');
            console.error(`Smooth scroll section ${selector} has an ID which is referenced by sticky element with [data-scroll-target].\n Fix: Add a new element inside section with this ID`, '\nsection: ', section, '\nsticky:', sticky);
        }
    });

    closeGroup('smooth-scroll');
}
