/**
 * Position element relative to another element
 * We are lazy loading position functionality to reduce size of the initial bundle
 *
 * @param {object|HTMLElement} $floatingEl Floating element
 * @param {object|HTMLElement} $referenceEl Reference element
 * @param {object} options Options
 * @see https://floating-ui.com/docs/computePosition
 * @see https://floating-ui.com/docs/autoPlacement#options
 * @see https://floating-ui.com/docs/flip#options
 */
export default function position ($floatingEl, $referenceEl, options) {
    return import('util/position/position').then(({ position }) => {
        return position($floatingEl, $referenceEl, options);
    });
}
