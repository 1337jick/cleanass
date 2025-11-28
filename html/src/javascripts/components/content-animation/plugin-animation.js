import { animations } from 'components/animations/index';
import omit from 'lodash/omit';

import PluginBase from 'components/content-animation/plugin-base';

import { STATE_INVISIBLE, STATE_ANIMATING_IN, STATE_VISIBLE, STATE_ANIMATING_OUT } from 'components/content-animation/constants';

/**
 * Animation plugin performs animations
 * Core plugin
 *
 * Public methods
 *     open(id)
 */
export default class PluginAnimation extends PluginBase {
    /**
     * Show item
     *
     * @param {string|number} id Item id
     * @param {object} [data] Optional data, eg. { direction: 1 | -1 }
     */
    open(id, data) {
        const index = this.parent.getIndex(id);
        const stack = this.itemsStack;
        const items = this.items;
        const item = index !== -1 ? items[index] : null;
        const animations = { open: [], close: [] };

        if (item) {
            // Only if not already visible or animating in
            const lastVisibleItemIndex = stack[stack.length - 1];

            if (lastVisibleItemIndex !== item.index || (item.state !== STATE_ANIMATING_IN && item.state !== STATE_VISIBLE)) {
                this.parent.stackAdd(index);

                // Animate item in
                const animationName = this.getAnimationName(index, STATE_ANIMATING_IN);

                if (animationName) {
                    animations.open.push({
                        item,
                        animationName,
                        data,
                    });
                }
            }
        }

        // Animate elements out if we are closing an item or
        // if we are changing an item and there is an animation for it
        const hasChangeHideAnimation = !!this.options.animations.changeHide;

        if (!item || hasChangeHideAnimation) {
            // Clone to prevent skipping over items when some are removed from stack
            const stackClone = [].concat(stack);

            for (let i = 0; i < stackClone.length; i++) {
                const item = items[stackClone[i]];

                if (!item || item.id !== id) {
                    if (!hasChangeHideAnimation && i < stackClone.length - 2) {
                        // Optimization, animate out only 2 items which are most on the top
                        // all other just hide
                        this.parent.stackRemove(item);
                    } else {
                        if (item.state === STATE_ANIMATING_IN || item.state === STATE_VISIBLE) {
                            const animationName = this.getAnimationName(index, STATE_ANIMATING_OUT);

                            if (animationName) {
                                item.state = STATE_ANIMATING_OUT;

                                animations.close.push({
                                    item,
                                    animationName,
                                    data,
                                });
                            }
                        }
                    }
                }
            }
        }

        this.parent.onChange();

        for (let i = 0; i < animations.open.length; i++) {
            const animation = animations.open[i];
            const prevItem = animations.close.length ? animations.close[0].item : null;

            this.animateOpen(animation.item, animation.animationName, {
                current: animation.item,
                next: animation.item,
                prev: prevItem,
                count: items.length,
                direction: this.getDirection(prevItem, animation.item, items.length, animation.data),
            });
        }

        for (let i = 0; i < animations.close.length; i++) {
            const animation = animations.close[i];
            const nextItem = animations.open.length ? animations.open[0].item : null;

            this.animateClose(animation.item, animation.animationName, {
                current: animation.item,
                next: nextItem,
                prev: animation.item,
                count: items.length,
                direction: this.getDirection(animation.item, nextItem, items.length, animation.data),
            });
        }
    }

    /**
     * Show item without animation
     *
     * @param {string|number} id Item id
     */
    swap(id) {
        const index = this.parent.getIndex(id);
        const stack = this.itemsStack;
        const items = this.items;
        const item = index !== -1 ? items[index] : null;

        // Clone to prevent skipping over items when some are removed from stack
        const stackClone = [].concat(stack);

        for (let i = 0; i < stackClone.length; i++) {
            const otherItem = items[stackClone[i]];

            if (otherItem.id !== item.id) {
                if (otherItem.animation) {
                    otherItem.animation.finish();
                    otherItem.animation = null;
                }

                this.parent.stackRemove(otherItem);
                this.parent.onChange();
            }
        }

        if (item) {
            this.parent.stackAdd(index);
            item.state = STATE_VISIBLE;

            if (item.animation) {
                item.animation.finish();
                item.animation = null;
            }

            this.parent.onChange();
            this.parent.onSwap(item);
        }
    }

    /**
     * Animate item in
     *
     * @param {object} item Item
     * @param {string|object} animationName Animation name or animation options
     * @param {object} animationData Additional information about animation for actual animation code
     * @protected
     */
    animateOpen(item, animationName, animationData) {
        this.parent.onOpen(item, animationData);
        this.animate(item, animationName, animationData).then(this.afterAnimateOpen.bind(this, item));
    }

    /**
     * Handle in animation complete event
     * Update state and emit event
     *
     * @param {object} item Item
     * @protected
     */
    afterAnimateOpen(item) {
        if (item.state === STATE_ANIMATING_IN) {
            item.state = STATE_VISIBLE;
            this.parent.onChange();
            this.parent.onOpened(item);
        }
    }

    /**
     * Animate item out
     *
     * @param {object} item Item
     * @param {string|object} animationName Animation name or animation options
     * @param {object} animationData Additional information about animation for actual animation code
     * @protected
     */
    animateClose(item, animationName, animationData) {
        this.parent.onClose(item, animationData);
        this.animate(item, animationName, animationData).then(this.afterAnimateClose.bind(this, item));
    }

    /**
     * Handle out animation complete event
     * Update state and emit event
     *
     * @param {object} item Item
     * @protected
     */
    afterAnimateClose(item) {
        if (item.state === STATE_ANIMATING_OUT) {
            item.state = STATE_INVISIBLE;
            this.parent.onChange();
            this.parent.onClosed(item);
        }
    }

    /**
     * Animate item
     *
     * @param {object} item Item
     * @param {string|object} animationName Animation name or animation options
     * @param {object} animationData Additional information about animation for actual animation code
     * @returns {Promise} Promise which is resolved when animation completes
     * @protected
     */
    animate(item, animationName, animationData) {
        const name = typeof animationName === 'string' ? animationName : animationName.name;
        const options = typeof animationName === 'string' ? {} : omit(animationName, ['name']);

        if (name in animations) {
            const animation = animations[name](item.$item, options, animationData);

            item.animation = animation;

            animation.then(() => {
                // Remove all inline styles, except for CSS variables
                const styles = item.$item.attr('style') || '';
                const cssVariables = styles.replace(/(^\s*[a-z][^;]+|;\s*[a-z][^;]+)/g, '');

                item.$item.attr('style', cssVariables).css('z-index', item.zIndex);
            });

            return animation;
        } else {
            console.warn(`$.fn.contentAnimation couldn't find animation "${name}"`, this.$container.get(0));
        }
    }

    /**
     * Returns animation name
     *
     * @param {number} index Item index
     * @param {number} itemState Item state for which to animate
     * @returns {string|null} Animation name or null
     * @protected
     */
    getAnimationName(index, itemState) {
        const stack = this.itemsStack;
        const animations = this.options.animations;

        if (index !== -1) {
            if (stack.length > 1) {
                // Change
                if (itemState === STATE_ANIMATING_IN) {
                    return animations.changeShow;
                } else {
                    return animations.changeHide;
                }
            } else {
                // Show
                return animations.show;
            }
        } else {
            // Hide
            return animations.hide;
        }
    }

    /**
     * Returns animation direction
     *
     * @param {object} prev Previous item
     * @param {object} next Next item
     * @param {number} count Item count
     * @param {object} [data] Optional data, eg. { direction: 1 | -1 }
     * @returns {number} Direction, either 1 or -1
     */
    getDirection(prev, next, count, data) {
        if (data && (data.direction === 1 || data.direction === -1)) {
            // Use direction from data
            return data.direction;
        } else if (count > 2 && prev && next) {
            // Calculate based on indexes
            if (prev.index === count - 1 && next.index === 0) {
                return 1;
            } else if (prev.index === 0 && next.index === count - 1) {
                return -1;
            }
        } else if (!prev || !next) {
            return 1;
        }

        return next.index > prev.index ? 1 : -1;
    }
}
