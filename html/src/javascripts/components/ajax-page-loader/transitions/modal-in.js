import $ from 'common/jquery';
import base from './base';

export default base.extend({
    name: 'modal-in',

    // CSS transition name
    animationName: 'modal-in',

    // Configuration
    config: {
        // Preserve stylesheets between pages, don't remove old ones
        preserveStylesheets: true,
    },

    before(data) {
        base.before.call(this, data);
        data.current.title = document.title;
    },

    // Enter
    beforeEnter(data) {
        // Preserve stylesheets
        data.preserveStylesheets = true;

        // Move new content over the main (previous) content
        $(data.next.container).addClass('page-transition-content');

        // Remove js-page-content from new content, we don't need it
        $(data.next.container).find('.js-page-content').remove();

        // Get new modals
        this.$currentModals = $(data.next.container).find('.js-modal .modal');

        // Add modalPage plugin
        const $modal = this.getNextModal();
        const plugin = $modal.attr('data-plugin');

        $modal.attr('data-plugin', `${plugin} modalPage`).attr('data-modal-page-title', data.current.title);

        // Change close button
        $modal.find('.modal__close').addClass('js-modal-close');
    },

    enter(data) {
        base.enter.call(this, data);

        // Close previous modal
        const $previousModal = $(data.current.container).find('.js-modal .modal').not('[aria-hidden="true"]');

        if ($previousModal.length) {
            const $modal = this.getNextModal();

            // Disable background animation for old modal and hide new modal background while old
            // modal is visible
            $modal.find('.modal__background').addClass('is-hidden');
            $previousModal.on('closed.modal', () => {
                $modal.find('.modal__background').removeClass('is-hidden');
            });

            // Change animation
            // "modal-out-fake" doesn't actually animate anything, we use it to prevent content flashing
            $previousModal.modal({
                animationNameOut: 'modal-out-fake slow',
            });

            $previousModal.modal('hide');
        }
    },

    // After everything
    after(data) {
        const $oldContainer = $(data.current.container);
        const $newContainer = $(data.next.container);
        const $oldModal = $oldContainer.find('.js-modal');
        const $newModal = $newContainer.find('.js-modal');

        // Add old modal windows to new modal container, but only if they already
        // doesn't exist in new one
        $oldModal
            .children()
            .filter((_, modal) => {
                const id = $(modal).attr('id');
                return id && $newModal.find(`#${id}`).length === 0;
            })
            .prependTo($newModal);

        $oldModal.remove();

        // Insert old content into new container
        $oldContainer.children().prependTo($newContainer);
        $newContainer.removeClass('page-transition-content');

        $oldContainer.remove();

        this.afterUpdateScrollable(data);
    },

    /**
     * Reset scrollable content
     */
    afterUpdateScrollable(data) {
        const $oldContainer = $(data.current.container);
        const $newContainer = $(data.next.container);

        // Replace old smooth scroller content with new one
        if ($.fn.scroller) {
            const scroll = Math.round($(window).scrollTop());
            const $scrollable = $newContainer.find('.js-page-content-wrapper').addBack('.js-page-content-wrapper');
            const $oldScrollable = $oldContainer.find('.js-page-content-wrapper').addBack('.js-page-content-wrapper');

            $('body').scroller('setScrollableContent', $scrollable, { autoScroll: false });
            $('body').scroller('unsetScrollableContent', $oldScrollable);

            // Scroll content to previous position
            $(window).scrollTop(scroll);
        }

        // Open new modal
        this.showNextModal(data);
    },

    /**
     * Open new modal
     */
    showNextModal(_data) {
        const $modal = this.getNextModal();
        $modal.attr('aria-hidden', 'false').transition(this.animationName);
    },

    getNextModal() {
        const $modals = this.$currentModals;

        if ($modals.not('[aria-hidden="true"]').length) {
            return $modals.not('[aria-hidden="true"]');
        } else {
            return $modals.eq(0);
        }
    },
});
