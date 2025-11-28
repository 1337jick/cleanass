/**
 * @typedef {import('../../../../node_modules/@floating-ui/dom/dist/floating-ui.dom.d.ts').ComputePositionReturn} ComputePositionReturn
 */

import $ from 'common/jquery';
import pick from 'lodash/pick';
import omit from 'lodash/omit';
import namespace from 'util/namespace';

import { autoUpdate, computePosition, flip, autoPlacement, arrow, shift, hide, offset } from '@floating-ui/dom';
import { getSide } from '@floating-ui/utils';

import { centerMiddleware } from 'util/position/center-middleware';
// import { marginMiddleware } from 'util/position/margin-middleware';
import { roundByDPR } from 'util/position/round-by-dpr';
import 'util/position/overwrite-rtl';

import getViewBoxElement from 'util/parallax/get-viewbox-element';
import InView from 'util/jquery/inview';
import uiEventQueue from 'util/parallax/queue';

const SYMBOL_IS_HIDDEN = Symbol();
const AUTO_UPDATE_OPTIONS = ['ancestorScroll', 'ancestorResize', 'elementResize', 'layoutShift', 'animationFrame'];
const DETECT_OVERFLOW_OPTIONS = ['boundary', 'rootBoundary', 'elementContext', 'altBoundary', 'padding', 'middleware'];
const AUTO_PLACEMENT_OPTIONS = ['alignment', 'crossAxis', 'autoAlignment', 'allowedPlacements'].concat(DETECT_OVERFLOW_OPTIONS);
const ALIGN_OPTIONS = ['mainAxis', 'crossAxis', 'fallbackAxisSideDirection', 'flipAlignment', 'fallbackPlacements', 'fallbackStrategy'].concat(DETECT_OVERFLOW_OPTIONS);
const COMPUTE_OPTIONS_IGNORE = ['middleware', 'flip', 'autoPlacement', 'arrow', 'shift', 'hide', 'offset', 'margin'].concat(AUTO_PLACEMENT_OPTIONS, ALIGN_OPTIONS);

/**
 * Update element styles after position has been calculated
 *
 * @param {HTMLElement} floatingEl Floating element
 * @param {object} options Options
 * @param {ComputePositionReturn} state State
 * @returns {ComputePositionReturn} State
 * @see https://floating-ui.com/docs/computePosition
 * @see https://floating-ui.com/docs/autoPlacement#options
 * @see https://floating-ui.com/docs/flip#options
 */
function updateElementStyles(floatingEl, options, state) {
    const wasHidden = floatingEl[SYMBOL_IS_HIDDEN] === true;
    const isHidden = state.middlewareData.hide ? state.middlewareData.hide.referenceHidden : false;

    // Attribute to allow stying through CSS
    floatingEl.setAttribute('data-placement', state.placement);
    floatingEl.setAttribute('data-side', getSide(state.placement));

    Object.assign(floatingEl.style, {
        position: state.strategy,
        left: 0,
        top: 0,
        transform: `translate(${roundByDPR(state.x)}px,${roundByDPR(state.y)}px)`,
        opacity: '',
    });

    // Arrow position
    if (!isHidden) {
        updateArrowElementStyles(options, state);
    }

    // Trigger callbacks to show / hide element
    if (isHidden !== wasHidden) {
        floatingEl[SYMBOL_IS_HIDDEN] = isHidden;

        if (isHidden && typeof options.onhide === 'function') {
            options.onhide();
        } else if (!isHidden && typeof options.onshow === 'function') {
            options.onshow();
        }
    }

    return state;
}

/**
 * Update arrow position
 *
 * @param {HTMLElement} floatingEl Floating element
 * @param {object} options Options
 * @param {ComputePositionReturn} state State
 * @protected
 */
function updateArrowElementStyles(options, state) {
    if (state.middlewareData.arrow) {
        const arrow = options.middleware.find((middleware) => middleware.name === 'arrow');

        if (arrow && arrow.options && arrow.options.element) {
            const { x, y } = state.middlewareData.arrow;
            const side = getSide(state.placement);

            if (side === 'top') {
                Object.assign(arrow.options.element.style, {
                    top: '100%',
                    bottom: '',
                    left: '0',
                    right: '',
                    transform: x ? `translateX(${x}px)` : '',
                    transformOrigin: '50% 0%',
                });
            } else if (side === 'bottom') {
                Object.assign(arrow.options.element.style, {
                    top: '0%',
                    bottom: '',
                    left: '0',
                    right: '',
                    transform: x ? `translateX(${x}px) rotate(180deg)` : '',
                    transformOrigin: '50% 0%',
                });
            } else if (side === 'left') {
                Object.assign(arrow.options.element.style, {
                    top: '0',
                    bottom: '',
                    left: '100%',
                    right: '',
                    transform: y ? `translateY(${y}px) translate(-50%, 50%) rotate(270deg)` : '',
                    transformOrigin: '50% 0%',
                });
            } else {
                Object.assign(arrow.options.element.style, {
                    top: '0',
                    bottom: '',
                    left: '0%',
                    right: '',
                    transform: y ? `translateY(${y}px) translate(-50%, 50%) rotate(90deg)` : '',
                    transformOrigin: '50% 0%',
                });
            }
        }
    }
}

/**
 * Update element position
 *
 * @param {HTMLElement} floatingEl Floating element
 * @param {HTMLElement} referenceEl Reference element
 * @param {object} options Options
 * @param {object} isReferenceVisible Reference element visibility
 * @see https://floating-ui.com/docs/computePosition
 * @see https://floating-ui.com/docs/autoPlacement#options
 * @see https://floating-ui.com/docs/flip#options
 */
function updatePosition(floatingEl, referenceEl, options, isReferenceVisible) {
    if (isReferenceVisible.visible) {
        // Reference element is visible, calculate styles
        return computePosition(referenceEl, floatingEl, options).then(updateElementStyles.bind(this, floatingEl, options));
    } else {
        // Element not visible, move it outside the viewport
        return Promise.resolve({
            middlewareData: {
                hide: {
                    referenceHidden: true,
                },
            },
            placement: '',
            strategy: '',
            x: -2000,
            y: 0,
        }).then(updateElementStyles.bind(this, floatingEl, options));
    }
}

/**
 * Pre-calculate options and middlewares to avoid doing that in updatePosition
 * for performance
 *
 * @param {object|HTMLElement} $floatingEl Floating element
 * @param {object} options Options
 * @returns {object} Options
 * @see https://floating-ui.com/docs/computePosition
 * @see https://floating-ui.com/docs/autoPlacement#options
 * @see https://floating-ui.com/docs/flip#options
 */
function getOptions($floatingEl, options) {
    const computeOptions = omit(options, COMPUTE_OPTIONS_IGNORE.concat(AUTO_UPDATE_OPTIONS));
    const middleware = [];

    if (typeof options.offset === 'number') {
        middleware.push(offset(options.offset));
    }

    // Add middlewares based on options key to avoid importing floating-ui when calling `position({...})` function, eg.
    // { arrow: { padding: 10 } }
    if (options.autoPlacement) {
        middleware.push(autoPlacement(options.autoPlacement));
    } else if (options.flip) {
        middleware.push(flip(options.flip));
    }

    // Position middleware
    if (computeOptions.placement !== 'center') {
        // Add only if it's not already added and there is no 'flip' middleware since they are not compatible
        const incompatibleMiddleExists = (options.middleware || []).some((middleware) => ['flip', 'autoPlacement'].includes(middleware.name));

        /*
        // autoPlacement middleware
        if (!incompatibleMiddleExists) {
            const autoPlacementOptions = pick(options, AUTO_PLACEMENT_OPTIONS);

            // Use 'placement' if 'alignment' is not set, this is syntatic sugar
            autoPlacementOptions.alignment = autoPlacementOptions.alignment || computeOptions.placement;

            middleware.push(autoPlacement(autoPlacementOptions));
        }
        */

        // flip middleware
        if (!incompatibleMiddleExists) {
            const flipOptions = pick(options, ALIGN_OPTIONS);
            middleware.push(flip(flipOptions));
        }
    } else {
        middleware.push(centerMiddleware);
    }

    // Other middlewares
    if (options.shift) {
        middleware.push(shift(options.shift || {}));
    }
    // if (typeof options.margin === 'number') {
    //     middleware.push(marginMiddleware(options.margin));
    // }
    if (options.arrow) {
        // Allow passing element as a string
        if (typeof options.arrow.element === 'string') {
            options.arrow.element = $floatingEl.find(options.arrow.element).get(0);
        }
        middleware.push(arrow(options.arrow));
    }
    if (options.hide) {
        middleware.push(hide(options.hide || {}));
    }

    // Custom middlewares go after autoPlacement and center to allow them to modify state
    computeOptions.middleware = middleware.concat(options.middleware || []);

    return computeOptions;
}

/**
 * Position element relative to another element
 *
 * if `hide` option is true, then `onshow` and `onhide` callbacks from options will be called when
 * elements needs to be shown or hidden
 *
 * @param {object|HTMLElement} $floatingEl Floating element
 * @param {object|HTMLElement} $referenceEl Reference element
 * @param {object} options Options
 * @param {function} options.onshow Callback which is called when element should be visible
 * @param {function} options.onhide Callback which is called when element should be hidden
 * @returns {function} Dispose function
 * @see https://floating-ui.com/docs/computePosition
 * @see https://floating-ui.com/docs/autoPlacement#options
 * @see https://floating-ui.com/docs/flip#options
 */
export function position($floatingEl, $referenceEl, options) {
    // Get options
    const isCustomScroll = $.isCustomScroll();
    const updatePositionOptions = getOptions($floatingEl, options);
    const autoUpdateOptions = Object.assign(
        {
            // Dont use autoScroll if we have a custom scroll, we will manually update it
            ancestorScroll: !isCustomScroll,

            // By default ignore layout shift, it's a little bit expensive to do
            layoutShift: false,
        },
        pick(options, AUTO_UPDATE_OPTIONS),
    );

    // Calculate reference element visibility on each at specific timing to prevent
    // unnecessary Layout Reflow / Style recalculation
    const isReferenceVisible = { visible: false };
    const disposeIsReferenceVisible = uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, () => {
        isReferenceVisible.visible = referenceEl.getClientRects().length;
    });

    // Add auto update
    const ns = namespace();
    const referenceEl = $($referenceEl).get(0);
    const floatingEl = $($floatingEl).get(0);
    const updatePositionBinded = updatePosition.bind(null, floatingEl, referenceEl, updatePositionOptions, isReferenceVisible);

    let disposeAutoUpdate = null;
    let disposeInView = null;


    let isEnabled = false;
    let isAttached = false;

    const attach = function () {
        if (isAttached) return;
        isAttached = true;

        disposeAutoUpdate = autoUpdate(referenceEl, floatingEl, updatePositionBinded, autoUpdateOptions);

        // Update manually on scroll if there is smooth scroll, except if user
        // has explicitly disabled it
        if (isCustomScroll && options.ancestorScroll !== false) {
            $(window).on(`scroll.${ns}`, updatePositionBinded);
        }
    };
    const detach = function () {
        if (!isAttached) return;
        isAttached = false;

        disposeAutoUpdate();

        if (isCustomScroll && options.ancestorScroll !== false) {
            $(window).off(`scroll.${ns}`);
        }
    };

    // Enable
    const enable = function () {
        isEnabled = true;

        // Start updating position on scroll when element becomes visible
        // and stop when element becomes hidden
        const inview = new InView(getViewBoxElement($referenceEl) || $referenceEl, {
            enter: attach,
            leave: detach,
        });

        disposeInView = () => {
            inview.destroy();
            disposeInView = null;
        };
    };
    const disable = function () {
        if (!isEnabled) return;
        isEnabled = false;

        if (options.ancestorScroll !== false) {
            disposeInView();
        }

        detach();
    };

    // Cleanup when destroyed
    const dispose = function () {
        disable();

        $floatingEl.off(`destroyed.${ns}`);

        disposeIsReferenceVisible();

        // Revert styles
        floatingEl.removeAttribute('data-placement');
        floatingEl.removeAttribute('data-side');

        Object.assign(floatingEl.style, {
            position: '',
            left: '',
            top: '',
            transform: '',
        });
    };

    $floatingEl.on(`destroyed.${ns}`, dispose);

    // Enable
    enable();

    // Additional functionality
    dispose.update = updatePositionBinded;
    dispose.enable = enable;
    dispose.disable = disable;

    return dispose;
}
