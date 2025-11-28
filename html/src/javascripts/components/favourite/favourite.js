import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/jquery/destroyed';
import 'util/jquery/returnkey';
import manager from 'components/favourite/manager';

class Favourite {
    static get Defaults() {
        return {
            // Item ID
            id: null,

            // aria-label texts
            labelActive: '',
            labelInactive: '',

            // Classnames which are added/removed from button when item state changes
            activeClass: 'favourite--active is-active',
            inactiveClass: '',

            // CSS selector for wrapper element
            wrapperSelector: '.js-favourite-wrapper',

            // Remove wrapper element when item is unfavourited
            // This can used in favourite list to remove unfavourited items
            wrapperRemoveInactive: false,

            // Classnames which are added/removed from wrapper element when item state changes
            wrapperActiveClass: '',
            wrapperInactiveClass: '',
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.id = this.options.id;
        this.$container = $container;
        this.$wrapper = $container.closest(this.options.wrapperSelector);
        this.state = this.$container.hasClass(this.options.activeClass);

        // Add to manager, which will call 'update' when state changes
        // and will use 'id' property
        manager.add(this);

        $container.on('click returnkey', this.toggleState.bind(this)).on('destroyed', this.destroy.bind(this));
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        manager.remove(this);
    }

    /**
     * Update UI
     *
     * @param {string|number} id ID
     * @param {boolean} state Item state, true if item is favourited
     */
    update(id, state) {
        if (id === this.id) {
            const { activeClass, inactiveClass, labelInactive, labelActive, wrapperRemoveInactive, wrapperInactiveClass, wrapperActiveClass } = this.options;

            this.state = state;

            if (state) {
                // Remove inactive class then add active class
                if (inactiveClass) {
                    this.$container.toggleClass(inactiveClass, false);
                }
                if (activeClass) {
                    this.$container.toggleClass(activeClass, true);
                }
            } else {
                // Remove active class then add inactive class
                if (activeClass) {
                    this.$container.toggleClass(activeClass, false);
                }
                if (inactiveClass) {
                    this.$container.toggleClass(inactiveClass, true);
                }
            }

            if (labelActive && labelInactive) {
                this.$container.attr('aria-label', state ? labelActive : labelInactive);
            }

            if (!state && wrapperRemoveInactive) {
                // If we are inside the favourite list, then remove list item too
                const $list = this.$wrapper.closest('.js-favourite-list-list');
                const $listItem = this.$wrapper.closest($list.children());

                $listItem.remove();
                this.$wrapper.remove();
            }

            // Toggle
            if (state) {
                if (wrapperInactiveClass) {
                    this.$wrapper.toggleClass(wrapperInactiveClass, false);
                }
                if (wrapperActiveClass) {
                    this.$wrapper.toggleClass(wrapperActiveClass, true);
                }
            } else {
                if (wrapperActiveClass) {
                    this.$wrapper.toggleClass(wrapperActiveClass, false);
                }
                if (wrapperInactiveClass) {
                    this.$wrapper.toggleClass(wrapperInactiveClass, true);
                }
            }
        }
    }

    /**
     * Toggle favourite item
     *
     * IMPORTANT! Do not change any styles here, all style changes must be done in
     * `update` function
     *
     * @param {object} [event] Event
     * @protected
     */
    toggleState(event = null) {
        if (event) {
            event.preventDefault();
        }

        // Calling manager.set will trigger 'update' function
        manager.set(this.id, !this.state);
    }

    /**
     * Returns current state from the DOM
     *
     * If state can't be detected then assume `false` and manager will call `update` if
     * item is actually in favourites
     *
     * @returns {boolean} Current state, `true` if item is in favourites, otherwise `false`
     * @protected
     */
    getState() {
        const { activeClass, inactiveClass, wrapperInactiveClass, wrapperActiveClass } = this.options;

        if (activeClass) {
            return this.$container.hasClass(activeClass);
        } else if (inactiveClass) {
            return !this.$container.hasClass(inactiveClass);
        } else if (wrapperActiveClass) {
            return this.$wrapper.hasClass(wrapperActiveClass);
        } else if (wrapperInactiveClass) {
            return !this.$wrapper.hasClass(wrapperInactiveClass);
        } else {
            return false;
        }
    }
}

$.fn.favourite = createPlugin(Favourite);
