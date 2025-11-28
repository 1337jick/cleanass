import $ from 'common/jquery';
import arrayRemove from 'util/array-remove';
import namespace from 'util/namespace';

import PluginBase from 'components/content-animation/plugin-base';

import { STATE_INVISIBLE, STATE_ANIMATING_IN, STATE_VISIBLE, STATE_ANIMATING_OUT } from 'components/content-animation/constants';

/**
 * Stack plugin handles item state
 * Core plugin
 *
 * Public methods:
 *     getActiveItemId()
 *     getIndex([id])
 *
 */
export default class PluginStack extends PluginBase {
    constructor(contentAnimation) {
        super(contentAnimation);

        this._items = null;
        this._itemsStack = null;
    }

    /**
     * Called when plugin is enabled
     *
     * @protected
     */
    enable() {
        this._mutation = new MutationObserver(this._refresh.bind(this));
        this._mutation.observe(this.parent.$list.get(0), {
            attributes: false,
            childList: true,
            subtree: false,
        });
    }

    /**
     * Called when plugin is disabled
     *
     * @protected
     */
    disable() {
        if (this._mutation) {
            this._mutation.disconnect();
            this._mutation = null;
        }
    }

    /**
     * Update items when items change
     *
     * @protected
     */
    _refresh(records) {
        let added = false;

        records.forEach((record) => {
            // Add new items
            if (record.addedNodes.length) {
                const activeItemId = this.getActiveItemId();

                record.addedNodes.forEach((node) => {
                    const index = this._items.length;
                    const item = this._craeteItemToStackObject(node, index, activeItemId);

                    this._items.push(item);

                    added = true;

                    // Item is visible, add to stack
                    if (item.state === STATE_VISIBLE) {
                        this.stackAdd(item.index);
                    }
                });
            }

            // Remove existing items
            if (record.removedNodes.length) {
                // @TODO Is this actually needed?
            }
        });

        if (added) {
            this.parent.onChange();
            this.parent.onAdded();
        }
    }

    /**
     * Find all elements and create object for each
     *
     * @returns {array} Items
     * @protected
     */
    _findItems() {
        const $items = this.$container.find(this.options.itemSelector).toArray();
        const items = [];
        let activeItemId = null;

        for (let i = 0; i < $items.length; i++) {
            const item = this._craeteItemToStackObject($items[i], i, activeItemId);
            items.push(item);

            // Only one item should be visible at a time
            if (item.state === STATE_ANIMATING_IN || item.state === STATE_VISIBLE) {
                activeItemId = item.id;
            }
        }

        return items;
    }

    /**
     * Create stack object from item
     *
     * @param {HTMLElement} item Element
     * @param {number} index Index
     * @param {string|number} activeItemId Active item ID
     * @returns {object} Stack item
     * @protected
     */
    _craeteItemToStackObject(item, index, activeItemId) {
        const $item = $(item);
        const id = $item.data(this.options.itemData);

        const initialRole = $item.attr('role');
        const initialAriaHidden = $item.attr('aria-hidden');
        const initialClassIsHidden = $item.hasClass('is-hidden');

        let state = (activeItemId === null || activeItemId === id) && !initialClassIsHidden ? STATE_VISIBLE : STATE_INVISIBLE;
        let ariaId = $item.attr('id');

        if (this.options.aria) {
            if ($item.attr('aria-hidden') === 'true') {
                state = STATE_INVISIBLE;
            } else if (state === STATE_INVISIBLE) {
                // Set aria immediatelly, it may not be set if used together with mobile-scrollable
                $item.attr('aria-hidden', 'true');
            }

            if (!$item.attr('role')) {
                $item.attr('role', 'tabpanel');
            }

            if (!ariaId) {
                ariaId = namespace();
                $item.attr('id', ariaId);
            }
        }

        if (state === STATE_INVISIBLE) {
            $item.addClass('is-hidden');
        }

        return {
            $item,
            state: state,
            stackState: state,
            id,
            ariaId, // "id" attribute, used when "aria" option is set to true
            index,
            zIndex: 0,
            zIndexAuto: true,
            animation: null,

            initialAttrs: {
                role: initialRole,
                ariaHidden: initialAriaHidden,
                classIsHidden: initialClassIsHidden
            }
        };
    }

    /**
     * Returns items, used by contentAnimation
     *
     * @returns {array} List of items
     */
    getItems() {
        return this._items || (this._items = this._findItems());
    }

    /**
     * Returns visible item stack, last items are the ones at the top
     * Invisible items are not in the stack
     *
     * @returns {array} Visible item stack
     */
    getItemsStack() {
        if (!this._itemsStack) {
            this._itemsStack = this.items.filter((item) => item.state === STATE_VISIBLE).map((item) => item.index);
        }

        return this._itemsStack;
    }

    /**
     * Move element visually to top
     *
     * @param {number} index Item index
     */
    stackAdd(index) {
        const stack = this.itemsStack;
        const items = this.items;

        items[index].state = STATE_ANIMATING_IN;

        if (stack[stack.length - 1] !== index) {
            arrayRemove(stack, index);
            stack.push(index);
        }
    }

    /**
     * Remove item from stack
     *
     * @param {object} item Item
     */
    stackRemove(item) {
        if (item.animation) {
            item.animation.cancel();
            item.animation = null;
        }

        item.state = STATE_INVISIBLE;

        arrayRemove(this.itemsStack, item.index);
        this.parent.onClosed(item);
    }

    /**
     * Returns item index by id, current index or aria ID
     *
     * @param {string} [id] Item id
     * @returns {number} Item index
     */
    getIndex(id) {
        if (typeof id === 'undefined') {
            const activItemeId = this.getActiveItemId();
            if (typeof activItemeId !== 'undefined') {
                return this.getIndex(activItemeId);
            } else {
                return -1;
            }
        } else {
            const items = this.items;

            for (let i = 0; i < items.length; i++) {
                if (items[i].id === id || (items[i].ariaId && items[i].ariaId === id)) {
                    return items[i].index;
                }
            }

            if (typeof id === 'number' && id >= 0 && id < items.length) {
                return id;
            } else {
                return -1;
            }
        }
    }

    /**
     * Returns item aria ID by id or current index
     * @param {*} id
     * @returns
     */
    getAriaId(id) {
        const index = this.getIndex(id);
        if (index !== -1) {
            return this.items[this.getIndex(id)].ariaId;
        } else {
            return null;
        }
    }

    /**
     * Check if item with given ID exists
     *
     * @param {string|JQuery|HTMLElement} id Item id or element
     * @returns {boolean} True if item exists, otherwise false
     */
    hasItem(id) {
        if (typeof id === 'string' || typeof id === 'number') {
            return this.getIndex(id) !== -1;
        } else if (id instanceof jQuery || id instanceof HTMLElement) {
            return this.hasItem(id.data(this.options.itemData));
        }

        return false;
    }

    /**
     * Returns active item id
     *
     * @returns {string|number} Active item id
     */
    getActiveItemId() {
        const items = this.items;
        const stack = this.itemsStack;

        for (let i = stack.length - 1; i >= 0; i--) {
            if (items[stack[i]].state === STATE_ANIMATING_IN || items[stack[i]].state === STATE_VISIBLE) {
                return items[stack[i]].id;
            }
        }

        return null;
    }

    /**
     * Returns whether item is currently animating
     *
     * @param {string|number} id Item id or index
     * @returns {boolean} True if item is animating, otherwise false
     */
    isItemAnimating(id) {
        const item = this.items[this.getIndex(id)];

        if (item) {
            if (item.state === STATE_ANIMATING_IN || item.state === STATE_ANIMATING_OUT) {
                return true;
            } else {
                return false;
            }
        }
    }

    /**
     * Hide / show elements, update element z-index, update states
     */
    onChange() {
        const items = this.items;
        const stack = this.itemsStack;
        let lastVisible = -1;

        for (let i = stack.length - 1; i >= 0; i--) {
            if (lastVisible !== -1) {
                // There is an item above it which is visible, stop
                // animation and hide items behind it
                items[stack[i]].state = STATE_INVISIBLE;
            } else if (items[stack[i]].state === STATE_VISIBLE) {
                lastVisible = i;
            }
        }

        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            if (item.stackState !== STATE_INVISIBLE && item.state === STATE_INVISIBLE) {
                this.stackRemove(item);
            } else if (item.stackState === STATE_INVISIBLE && item.state !== STATE_INVISIBLE) {
                this.parent.onOpened(item);
            }

            item.stackState = item.state;
        }
    }
}
