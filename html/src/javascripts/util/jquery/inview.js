import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import each from 'lodash/each';
import 'util/jquery/destroyed';
import namespace from 'util/namespace';

const DATA_NAMESPACE = 'inview';

/**
 * Detects when element becomes visible / hidden
 */
export default class InView {
    static get Defaults() {
        return {
            // Callback for when element enters viewport
            enter: null,
            // Callback for when element leaves viewport
            leave: null,
            // Callback for when scrolls move past element without invoking 'enter' callback
            overshoot: null,
            // Destroy listeners after element enters viewport
            destroyOnEnter: false,
            // Destroy lsteners after element leaves viewport
            destroyOnLeave: false,
            // Destroy lsteners after element overshoots viewport
            destroyOnOvershoot: false,
            // IntersectionObserver threshold, % of element which needs to be visible to be
            // considered in viewport
            threshold: 0,
            // IntersectionObserver margin, distance from element to the viewport
            distance: 0,
        };
    }

    constructor($container, opts) {
        const options = (this.options = $.extend({}, this.constructor.Defaults, opts));

        this.$container = $container;
        this.isIntersecting = null;
        this.ns = namespace();
        this.enter = typeof options.enter === 'function' ? [options.enter] : [];
        this.leave = typeof options.leave === 'function' ? [options.leave] : [];
        this.overshoot = typeof options.overshoot === 'function' ? [options.overshoot] : [];

        $container.on(`destroyed.${this.ns}`, this.destroy.bind(this));
        this.createObserver();
    }

    setOptions(options) {
        if (options && typeof options.enter === 'function') {
            this.enter.push(options.enter);

            if (this.isIntersecting) {
                options.enter(this.$container);
            }

            this.createObserver();
        }
        if (options && typeof options.leave === 'function') {
            this.leave.push(options.leave);
        }
    }

    createObserver() {
        if (!this.observer) {
            const $container = this.$container;
            const options = this.options;

            // Normalize distance to number if it's a string without units because IntersectionObserver
            // expects a string with units
            const distance = typeof options.distance === 'string' && !isNaN(options.distance) ? parseFloat(options.distance) : options.distance;

            // Because element height * threshold can be larger than viewport we need to observe
            // different thresholds and calculate manually
            let thresholds = options.threshold === 0 ? [0] : [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

            if (!thresholds.includes(options.threshold)) {
                thresholds.push(options.threshold);
                thresholds = thresholds.sort();
            }

            this.observer = new IntersectionObserver(this.handleIntersection.bind(this), {
                rootMargin: typeof distance === 'number' ? `${distance}px 0px` : distance,
                threshold: thresholds,
            });

            this.observer.observe($container.get(0));
        }
    }

    destroy() {
        if (this.observer) {
            const observer = this.observer;

            this.observer = null;
            this.isIntersecting = null;

            if (this.$container.data(DATA_NAMESPACE) === this) {
                this.$container.removeData(DATA_NAMESPACE);
            }

            observer.disconnect();
        }
    }

    handleIntersection(intersections) {
        let isIntersecting = false;

        intersections.find((intersection) => {
            if (intersection.isIntersecting && intersection.intersectionRatio >= this.options.threshold) {
                // isIntersecting
                isIntersecting = true;
                return true;
            } else if (intersection.rootBounds && intersection.boundingClientRect.height > intersection.rootBounds.height && this.options.threshold) {
                // `rootBounds` doesn't exist if tab is not visible to the user or element is not in DOM anymore
                // If element height > viewport height then inview may never be called
                // Check if viewport height * threshold is intersecting
                // Check manually if intersectionRatio exceeds closest threshold
                const closestThreshold = intersection.rootBounds.height * this.options.threshold / intersection.boundingClientRect.height;
                const compareThreshold = Math.floor(closestThreshold * 10) / 10;

                if ((intersection.isIntersecting || intersection.intersectionRatio) && intersection.intersectionRatio >= compareThreshold) {
                    isIntersecting = true;
                    return true;
                }
            }
        });

        // Overshooting is used to detect that scroll position after element
        // This is used by "reveal" plugin to set correct state
        if (!isIntersecting) {
            each(intersections, (intersection) => {
                const rect = intersection.boundingClientRect;

                if (rect.width && rect.height && rect.y < 0) {
                    each(this.overshoot, (fn) => fn(this.$container));

                    if (this.options.destroyOnOvershoot) {
                        // Destroying, make sure enter/leave are not called
                        isIntersecting = this.isIntersecting;
                        this.destroy();
                    }
                }
            });
        }

        if (this.isIntersecting !== isIntersecting) {
            this.isIntersecting = isIntersecting;

            if (isIntersecting && this.options.enter) {
                each(this.enter, (fn) => fn(this.$container));
            } else if (!isIntersecting && this.options.leave) {
                each(this.leave, (fn) => fn(this.$container));
            }

            if (isIntersecting && this.options.destroyOnEnter) {
                this.destroy();
            } else if (!isIntersecting && this.options.destroyOnLeave) {
                this.destroy();
            }
        }
    }
}

$.fn.inview = createPlugin(InView, {
    namespace: DATA_NAMESPACE,
});
