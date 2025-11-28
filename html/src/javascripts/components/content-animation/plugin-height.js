import PluginBase from 'components/content-animation/plugin-base';

import heightAnimation from 'components/animations/animation-height';
import InView from 'util/jquery/inview';

/**
 * Plugin which animates height of the list
 */
export default class PluginHeight extends PluginBase {
    init() {
        this.animation = null;
        this.maxHeight = 0;
        this.heightPending = false;
        this.heightPendingInView = null;
    }

    /**
     * Plugin was enabled, add listeners
     */
    enable() {
        this.onResize();
    }

    /**
     * Plugin was disabled, remove listeners
     */
    disable() {
        if (this.animation) {
            this.animation.stop();
            this.animation = null;
        }

        if (this.heightPendingInView) {
            this.heightPendingInView.destroy();
            this.heightPendingInView = null;
        }

        this.parent.$list.css('height', '');
    }

    /**
     * Handle resize
     * Recalculate heights
     *
     * @protected
     */
    onResize() {
        if (this.options.fixedHeight && this.parent.enabled) {
            // Check if it's inside the DOM and we can actually get sizes
            if (this.$container.get(0).offsetParent) {
                let maxHeight = (this.maxHeight = 0);

                this.items.forEach((item) => {
                    const isHidden = item.$item.hasClass('is-hidden');
                    item.$item.css('overflow', 'hidden');

                    if (isHidden) {
                        item.$item.removeClass('is-hidden');
                    }

                    maxHeight = this.maxHeight = Math.max(maxHeight, item.$item.outerHeight());

                    if (isHidden) {
                        item.$item.addClass('is-hidden');
                    }

                    item.$item.css('overflow', '');
                });

                this.parent.$list.css('height', maxHeight);
                this.heightPending = false;
            } else {
                this.heightPending = true;
                this.waitForInView();
            }
        }
    }

    /**
     * Wait for element to appear inview
     * and then trigger resize
     *
     * @protected
     */
    waitForInView() {
        if (!this.heightPendingInView) {
            this.heightPendingInView = new InView(this.$container, {
                enter: () => {
                    this.heightPendingInView.destroy();
                    this.heightPendingInView = null;
                    this.onResize();
                },
            });
        }
    }

    /**
     * Before item is opened set list height to the height of previous item
     * because when 'open' animation starts new item is shown and has position: relative, meaning
     * that list height is same as new item height and animation won't work anymore
     */
    beforeOpen() {
        if (!this.options.fixedHeight) {
            const $list = this.parent.$list;
            $list.css('height', $list.outerHeight());
        }
    }

    /**
     * When item is opened animate height of the list
     *
     * @param {string} id Item id
     */
    open(id) {
        if (!this.options.fixedHeight) {
            const index = this.parent.getIndex(id);
            const items = this.items;
            const item = index !== -1 ? items[index] : null;
            const height = item ? item.$item.outerHeight() : 0;
            let maxDuration = 0;

            this.items.forEach((item) => {
                if (item.animation) {
                    maxDuration = Math.max(maxDuration, (item.animation.duration || 0) + (item.animation.delay || 0));
                }
            });

            // Stop current animation
            if (this.animation) {
                this.animation.stop();
            }

            this.animation = heightAnimation(this.parent.$list, { height: height, duration: maxDuration });
            this.animation.then(() => {
                this.animation = null;
                this.parent.$list.css('height', '');
            });
        }
    }

    /**
     * When options change
     * @param {*} keys
     */
    onOptionsChange(keys) {
        if (keys.includes('fixedHeight')) {
            this.parent.$list.css('height', this.options.fixedHeight ? this.maxHeight : '');
        }
    }
}
