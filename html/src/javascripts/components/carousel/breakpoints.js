/**
 * Plugin adds 'breakpoints' option additionally to existing 'responsive' option.
 *
 * Allows specifying different configuration for different resolutions, same as 'responsive'
 * but instead of specific resolutions in pixels keys are breakpoint names
 */

import responsive from 'util/responsive';

/**
 * Convert 'breakpoint' property from 'xs-up', 'md-up', etc into actual media queries
 *
 * @param {object} breakpoints Breakpoints
 * @returns {object} Media queries
 * @example
 *     .carousel({
 *         breakpoints: {
 *             'lg-up': {
 *                 'items': 4,
 *                 'margin': 4,
 *             },
 *             'md-up': {
 *                 'items': 2
 *             },
 *             'xl-up': {
 *                 'items': 1
 *             }
 *         }
 *     })
 */
export default function transformBreakpoints(breakpoints) {
    if (breakpoints && typeof breakpoints === 'object') {
        const out = {};

        for (let key in breakpoints) {
            if (key === 'xs-up') {
                out['(min-width:0px)'] = breakpoints[key];
            } else {
                const query = responsive.getCSSQuery(key);
                out[query] = breakpoints[key];
            }
        }

        return out;
    } else {
        return breakpoints;
    }
}
