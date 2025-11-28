import namespace from 'util/namespace';
import responsive from 'util/responsive';
import detect from 'util/detect';
import InView from 'util/jquery/inview';
import USE_SMOOTH_SCROLL from 'components/smooth-scroll/use-smooth-scroll';

/*
 * List of conditions and defaults
 */
const CONDITIONS_DEFAULTS = {
    // Media query for which component is enabled, null if enabled for all resolutions
    // Eg. 'md-up'
    enableMq: null,

    // Enabled for devices with hover support
    enableHover: true,

    // Enabled for devices with touch
    enableTouch: true,

    // Enabled only while in viewport
    enableOnlyInView: false,

    // Enable when there is or isn't a smooth scroll
    enableSmoothScroll: true,
    enableNotSmoothScroll: true,

    // Enabled when reduced motion OS setting is detected
    enableReducedMotion: true,

    // Enable for mobile safari
    enableMobileSafari: true,
};

/**
 * Function check for conditons and calls `enable` callback functions when conditions are met and
 * calls `disable` when conditions are not met.
 *
 * If conditions start matching or stop matching then `enable` or `disable` is called, eg. user resizes
 * browser and `enableMq` doesn't match anymore, then `disable` will be called
 *
 * Return state object with following properties:
 *     `enabled` - all conditions match
 *     `dynamic` - on scroll or resize `enabled` can change
 *     `check` - force check
 *     `setCallbacks` - set callbacks
 *
 * @param {object} $container Container element
 * @param {object} conditions Conditions
 * @param {string} conditions.enableMq Should be enabled if media query is activ, eg. 'md-up', default is null
 * @param {boolean} conditions.enableHover Should be enabled if input device supports hover, default is true
 * @param {boolean} conditions.enableTouch Should be enabled if input device supports touch, default is true
 * @param {boolean} conditions.enableOnlyInView Should be enabled only when element becomes visible to user, default is false
 * @param {boolean} conditions.enableSmoothScroll Should be enabled if smooth scroll is used, default is true
 * @param {boolean} conditions.enableNotSmoothScroll Should be enabled if smooth scroll is not used, default is true
 * @param {object} callbacks Callbacks
 * @param {function} callbacks.enable Callback which is called when conditions match
 * @param {function} callbacks.disable Callback which is called when conditions don't match
 * @returns {object} State
 */
export default function enableConditional($container, conditions, callbacks) {
    conditions = Object.assign({}, CONDITIONS_DEFAULTS, conditions);

    const ns = namespace();

    // Enable only for hover devices
    const hasHover = detect.hasHoverSupport();
    const hasSmoothScroll = USE_SMOOTH_SCROLL;

    const reducedEnabled = conditions.enableReducedMotion || !detect.isReducedMotion();
    const hoverEnabled = (hasHover && conditions.enableHover) || (!hasHover && conditions.enableTouch);
    const smoothScrollEnabled = (hasSmoothScroll && conditions.enableSmoothScroll) || (!hasSmoothScroll && conditions.enableNotSmoothScroll);
    const mobileSafariEnabled = conditions.enableMobileSafari || responsive.matches('md-up') || !detect.isSafari();

    let inviewInstance = null;
    let mediaListeners = [];
    let isEnabledInView = !conditions.enableOnlyInView;
    let isEnabledMq = true;
    let callbackList = callbacks || {};

    // Current state
    const state = {
        enabled: null,
        dynamic: false,

        check: () => {},
        destroy: () => {},
        setCallbacks: (callbacks) => {
            callbackList = callbacks || {};
            state.check();
        },
    };

    if (mobileSafariEnabled && reducedEnabled && hoverEnabled && smoothScrollEnabled) {
        // Check if we need to enable or disable
        const check = (state.check = () => {
            if (isEnabledMq && isEnabledInView) {
                if (state.enabled !== true && callbackList.enable) {
                    state.enabled = true;
                    callbackList.enable();
                }
            } else {
                if (state.enabled !== false && callbackList.disable) {
                    state.enabled = false;
                    callbackList.disable();
                }
            }
        });

        // Media query condition
        if (conditions.enableMq) {
            state.dynamic = true;
            isEnabledMq = false;

            mediaListeners = [
                // 'enter' and 'leave' returns detach function
                responsive.enter(conditions.enableMq, () => {
                    isEnabledMq = true;
                    check();
                }),
                responsive.leave(conditions.enableMq, () => {
                    isEnabledMq = false;
                    check();
                }),
            ];
        }

        // Inview condition
        if (conditions.enableOnlyInView) {
            state.dynamic = true;
            inviewInstance = new InView($container, {
                enter: () => {
                    isEnabledInView = true;
                    check();
                },
                leave: () => {
                    isEnabledInView = false;
                    check();
                },
            });
        }

        // Destructor
        state.destroy = () => {
            state.check = () => {};

            if (state.enabled && callbackList.disable) {
                state.enabled = false;
                callbackList.disable();
            }

            if (inviewInstance) {
                inviewInstance.destroy();
                inviewInstance = null;
            }

            mediaListeners.forEach((fn) => fn());
            mediaListeners = [];

            callbackList = {};
            $container.off(`destroyed.${ns}`);
        };

        $container.on(`destroyed.${ns}`, state.destroy);
        check();
    }

    return state;
}
