import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/jquery/destroyed';
import 'util/jquery/returnkey';
import manager from 'components/favourite/manager';

class FavouriteCounter {
    static get Defaults() {
        return {
            // Classnames which are added/removed from container when item state changes
            activeClass: '',
            inactiveClass: '',

            // Classnames which are added/removed from text when item state changes
            activeTextClass: '',
            inactiveTextClass: '',

            // CSS selector to find text element which will have count as text, if text
            // element is missing then container element will be used instead
            textSelector: '.js-favourite-counter-text',

            // Classnames which are added/removed from wrapper element when item state changes
            wrapperActiveClass: '',
            wrapperInactiveClass: '',

            // CSS selector for wrapper element
            wrapperSelector: '.js-favourite-counter-wrapper',
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$wrapper = $container.closest(this.options.wrapperSelector);
        this.$text = this.options.textSelector ? $container.find(this.options.textSelector).addBack(this.options.textSelector) : $();

        if (!this.$text.length && this.options.textSelector !== '' && this.options.textSelector !== null) {
            if ($container.is('.btn')) {
                this.$text = $container.find('.btn__text');
            } else {
                this.$text = $container;
            }
        }

        manager.add(this);

        $container.on('destroyed', this.destroy.bind(this));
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
     */
    update() {
        const count = manager.getCount();
        const { activeClass, inactiveClass, activeTextClass, inactiveTextClass, wrapperActiveClass, wrapperInactiveClass } = this.options;
        const $container = this.$container;
        const $wrapper = this.$wrapper;
        const $text = this.$text;
        const state = count > 0;

        // Toggle styles
        if (activeClass) {
            $container.toggleClass(activeClass, state);
        }
        if (inactiveClass) {
            $container.toggleClass(inactiveClass, !state);
        }

        if (activeTextClass) {
            $text.toggleClass(activeTextClass, state);
        }
        if (inactiveTextClass) {
            $text.toggleClass(inactiveTextClass, !state);
        }

        if (wrapperActiveClass) {
            $wrapper.toggleClass(wrapperActiveClass, state);
        }
        if (wrapperInactiveClass) {
            $wrapper.toggleClass(wrapperInactiveClass, !state);
        }

        this.$text.text(count);
    }
}

$.fn.favouriteCounter = createPlugin(FavouriteCounter);
