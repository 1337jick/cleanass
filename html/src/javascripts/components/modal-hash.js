import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import setHash from 'util/set-hash';

/**
 * When modal is opened hash is added to the address bar
 * On page load check hash and opens modal
 */
class ModalHash {

    static get Defaults () {
        return {};
    }

    constructor ($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;

        $container.on('open.modal', this.handleModalOpen.bind(this));
        $container.on('close.modal', this.handleModalClose.bind(this));

        this.checkHash();
    }

    /**
     * On modal open add hash
     *
     * @protected
     */
    handleModalOpen () {
        const id = this.$container.attr('id');
        if (id) {
            setHash(id);
        }
    }

    /**
     * On modal close clear location hash
     *
     * @protected
     */
    handleModalClose () {
        const id = document.location.hash.replace('#', '');

        if (id && this.$container.attr('id') == id) {
            setHash(null);
        }
    }

    /**
     * Opens a modal if the URL has a hash
     *
     * @protected
    */
    checkHash () {
        const hash = document.location.hash;
        const id = hash.replace('#', '');

        if (id && this.$container.attr('id') == id) {
            this.$container.modal('show');
        }
    }
}

$.fn.modalHash = createPlugin(ModalHash);
