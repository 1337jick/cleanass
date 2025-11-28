import PluginBase from 'components/content-animation/plugin-base';

import { STATE_INVISIBLE, STATE_ANIMATING_IN, STATE_VISIBLE } from 'components/content-animation/constants';

/**
 * Plugin which adds / removes attributes and styles from the elements
 *     aria-hidden - attribute with "true" for visible element which is on top, "false" for all other
 *     data-content-animation-top - attribute added to the for visible element which is on top
 *     data-content-animation-visible - attribute added to the element which is visible
 *     data-content-animation-invisible - attribute added to the element which is hidden
 *     data-content-animation-animating-in - attribute added to the element which is being animated in
 *     data-content-animation-animating-out - attribute added to the element which is being animated out
 *     is-hidden - classname for elements which are not visible
 */
export default class PluginStyles extends PluginBase {
    init() {
        this.items.forEach((item) => {
            if (this.options.aria) {
                item.$item.attr('aria-hidden', item.state !== STATE_VISIBLE);
            }

            item.$item.attr(`data-content-animation-${item.state}`, true);

            if (item.state === STATE_VISIBLE) {
                item.$item.attr('data-content-animation-top', true);
            }

            item.visualState = item.state;
        });
    }

    /**
     * When content animation is enabled add classname
     */
    enable() {
        if (this.options.readyClassName) {
            this.parent.$list.addClass(this.options.readyClassName);
        }

        // Set attributes
        this.items.forEach((item) => {
            if (this.options.aria) {
                if (!item.$item.attr('role')) {
                    item.$item.attr('role', 'tabpanel');
                }
                if (item.state === STATE_ANIMATING_IN || item.state === STATE_VISIBLE) {
                    item.$item.attr('aria-hidden', false);
                } else {
                    item.$item.attr('aria-hidden', true);
                }
            }

            if (item.state === STATE_INVISIBLE) {
                item.$item.addClass('is-hidden');
            }
        });
    }

    /**
     * When content animation is disabled remove classname
     */
    disable() {
        if (this.options.readyClassName) {
            this.parent.$list.removeClass(this.options.readyClassName);
        }

        // Restore original attributes
        this.items.forEach((item) => {
            item.$item.attr('role', item.initialAttrs.role);
            item.$item.attr('aria-hidden', item.initialAttrs.ariaHidden);
            item.$item.toggleClass('is-hidden', item.initialAttrs.classIsHidden);
        });
    }

    /**
     * Hide / show elements, update element z-index, update states
     */
    onChange() {
        const items = this.items;
        const stack = this.itemsStack;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            if (item.visualState !== item.state) {
                if (item.state === STATE_INVISIBLE) {
                    item.$item.addClass('is-hidden');
                } else if (item.state !== STATE_INVISIBLE) {
                    item.$item.removeClass('is-hidden');
                }

                if (this.options.aria) {
                    if (item.state === STATE_ANIMATING_IN || item.state === STATE_VISIBLE) {
                        item.$item.attr('aria-hidden', false);
                    } else {
                        item.$item.attr('aria-hidden', true);
                    }
                }

                if (item.state === STATE_ANIMATING_IN || item.state === STATE_VISIBLE) {
                    item.$item.attr('data-content-animation-top', true);
                } else {
                    item.$item.removeAttr('data-content-animation-top');
                }

                item.$item.removeAttr(`data-content-animation-${item.visualState}`).attr(`data-content-animation-${item.state}`, true);

                item.visualState = item.state;
            }
        }

        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            if (item.zIndexAuto) {
                item.zIndex = stack.indexOf(item.index) + 1;
            }

            item.$item.css('z-index', item.zIndex);
        }
    }
}
