import PluginBase from 'components/content-animation/plugin-base';
import 'util/jquery/find-element';

/**
 * Plugin which adds counter
 *
 * Counter is a text which shows index of currently visible item
 * CSS variable is added `--content-animation-index` with index
 * CSS variable is added `--content-animation-absolute-index` with index which loops
 */
export default class PluginCounter extends PluginBase {
    /**
     * Initialize PluginCounter
     */
    init() {
        this.$counter = this.$container.findElement(this.options.counterSelector);
        this.previousIndex = this.parent.getIndex();
        this.absoluteIndex = this.previousIndex;
    }

    /**
     * Before item is opened save previous index
     */
    beforeOpen() {
        this.previousIndex = this.parent.getIndex();
    }

    /**
     * When item is opened update counters
     *
     * @param {string} id Item id
     */
    open(id) {
        const count = this.items.length;
        const previous = this.previousIndex;
        const index = this.parent.getIndex(id);
        let absolute = this.absoluteIndex;

        if (index === 0 && previous === count - 1) {
            // Next item was opened
            this.absoluteIndex = ++absolute;
        } else if (index === count - 1 && previous === 0) {
            // Previous item was opened
            this.absoluteIndex = --absolute;
        } else {
            this.absoluteIndex = absolute = Math.floor(absolute / count) * count + index;
        }

        // Index CSS variables
        this.$container.css('--content-animation-index', index);
        this.$container.css('--content-animation-absolute-index', absolute);

        // Counter text
        const $counter = this.$counter;
        if ($counter) {
            $counter.text(index + 1);
        }
    }

    /**
     * When swapping update counters too
     *
     * @param {string} id Item id
     */
    swap(id) {
        this.open(id);
    }
}
