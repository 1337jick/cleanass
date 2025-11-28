import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/jquery/destroyed';
import manager from 'components/favourite/manager';

/**
 * Favourite form plugin adds inputs with IDs of favourited items
 */
class FavouriteForm {
    static get Defaults() {
        return {
            inputName: 'ids[]',
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$form = $container.find('form').add($container.closest('form'));
        this.$inputs = $();

        if (!this.$form.length) {
            this.$form = $container;
        }

        $container.on('destroyed', this.destroy.bind(this));

        // When favourites items change manager will trigger 'update' function
        manager.add(this);
    }

    /**
     * Destructor
     * Remove global event listeners, cancel timers
     *
     * @protected
     */
    destroy() {
        manager.remove(this);
    }

    /**
     * Some items were favourited / unfavourited
     * This is called by manager
     * DON'T CALL DIRECTLY!!!
     *
     * @protected
     */
    update() {
        const ids = manager.getAll();
        const $inputs = this.$inputs;
        const count = Math.max(ids.length, $inputs.length);
        let $newInputs = $();

        for (let i = 0; i < count; i++) {
            if (ids.length > i && $inputs.length > i) {
                // Input exists, update value
                const $input = $inputs.eq(i);
                $input.val(ids[i]);
                $newInputs = $newInputs.add($input);
            } else if (ids.length > i) {
                // Input doesn't exist
                const $input = $('<input type="hidden" />');
                $input.attr('name', this.options.inputName);
                $input.val(ids[i]);
                $input.appendTo(this.$form);
                $newInputs = $newInputs.add($input);
            } else {
                // Input is not needed anymore
                $inputs.eq(i).remove();
            }
        }

        this.$inputs = $newInputs;
    }
}

$.fn.favouriteForm = createPlugin(FavouriteForm);
