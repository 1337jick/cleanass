import modalIn from 'components/ajax-page-loader/transitions/modal-in';

/*
 * Custom modal animation
 */
export default modalIn.extend({
    name: 'custom-side-panel',

    /**
     * Open new modal
     */
    showNextModal(data) {
        const $modal = this.getNextModal();
        $modal.attr('aria-hidden', 'false');

        const $from = $(data.trigger);
        const $to = $modal.find('.modal__content');
        const $toBackground = $modal.find('.modal__background');

        const fromBox = $from.get(0).getBoundingClientRect();
        const toBox = $to.get(0).getBoundingClientRect();

        // Calculate difference between those two points
        const fromDiff = {
            x: toBox.left - fromBox.left,
            y: toBox.top - fromBox.top,
            scale: [
                toBox.width / fromBox.width,
                toBox.height / fromBox.height,
            ],
        };
        const toDiff = {
            x: fromBox.left - toBox.left,
            y: fromBox.top - toBox.top,
            scale: [
                fromBox.width / toBox.width,
                fromBox.height / toBox.height,
            ],
        };

        // Make invisible
        $to.add($toBackground).css('opacity', 0);

        // Modal background
        $toBackground.transition('fade-in', 'slow', {
            transition ($el) {
                $el.css('opacity', '');
            }
        });

        // Morph animation using transform + opacity from one place to another
        $to.transition('custom-side-panel', {
            before ($el) {
                $el.css({
                    opacity: 0,
                    transform: `translate(${toDiff.x}px, ${toDiff.y}px) scale(${toDiff.scale[0]}, ${toDiff.scale[1]})`,
                });
            },
            transition ($el) {
                $el.css({
                    opacity: 1,
                    transform: 'translate(0px, 0px) scale(1, 1)',
                });
            },
            after ($el) {
                $el.css({
                    opacity: '',
                    transform: '',
                });
            }
        });

        $from.transition('custom-side-panel', {
            before ($el) {
                $el.css({
                    transform: 'translate(0px, 0px) scale(1, 1)',
                });
            },
            transition ($el) {
                $el.css({
                    transform: `translate(${fromDiff.x}px, ${fromDiff.y}px) scale(${fromDiff.scale[0]}, ${fromDiff.scale[1]})`,
                });
            },
            after ($el) {
                $el.css({
                    transform: '',
                });
            }
        });
    },
});
