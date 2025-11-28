import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/template/jquery.template';
import 'util/animation/reveal';

/**
 * ExampleGenerateItems component
 */
class ExampleGenerateItems {
    static get Defaults() {
        return {};
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;

        // List which contains template and a button which will add new slides
        this.$list = $container.find('.js-example-generate-items-list');
        this.$button = $container.find('.js-example-generate-items');

        // Initialize template
        this.$list.template();

        this.$button.on('click', this.addContentAnimationItem.bind(this));

        // If list is empty, immediatelly add item, this is for testing
        // that items are added correctly
        if (!this.$list.children().length) {
            this.addContentAnimationItem(true);
        }
    }

    /**
     * Creates a content animation item by just adding
     * a new item to the DOM. We call .template() which adds it,
     * see <script type="text/template"> in examples/example-content-animation.twig
     *
     * @param {boolean} visible Show item immediatelly
     * @protected
     */
    addContentAnimationItem(visible) {
        // Create aontent animation item with this "id"
        const id = 'slide-' + Math.round(Math.random() * 999999);

        if (!this.$container.contentAnimation('hasItem', id)) {
            this.$list.template('append', {
                id: id,
                visible: visible === true,
            });
        }

        this.$container.contentAnimation('open', id);
    }
}

$.fn.exampleGenerateItems = createPlugin(ExampleGenerateItems);
