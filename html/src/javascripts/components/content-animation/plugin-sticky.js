// import $ from 'common/jquery';
import PluginBase from 'components/content-animation/plugin-base';
import Parallax from 'util/parallax';

/**
 * Sticky plugin automatically changes slide while user scrolls through sticky element
 */
export default class PluginSticky extends PluginBase {
    /**
     * Initialize PluginScroll
     */
    init() {
        this.$sticky = this.parent.$container.closest('.sticky');
        this.$progress = this.$container.findElement(this.parent.options.stickyProgressSelector);
        this.parallax = null;
        this.activeIndex = 0;
    }

    /**
     * Enable plugin
     */
    enable() {
        const topOffset = this.parent.options.stickyTopOffset || 0;
        const bottomOffset = this.parent.options.stickyBottomOffset || 0;
        const isUnderNext = this.$sticky.hasClass('sticky--under-next');

        this.parallax = new Parallax(this.$sticky, {
            clamp: true,
            update: this.update.bind(this),
            enableMq: null,
            [`parallax-${topOffset * -1}-0`]: {
                progress: 0,
            },
            [`parallax-${(isUnderNext ? 200 : 100) + bottomOffset}-100`]: {
                progress: 1,
            }
        });
    }

    /**
     * Disable plugin
     */
    disable() {
        this.parallax.destroy();
        this.parallax = null;
    }

    /**
     * Update parallax progress
     */
    update({ position }) {
        const count = this.items.length;
        const index = Math.min(Math.floor(position * count), count - 1);

        if (this.activeIndex !== index) {
            this.parent.openByIndex(index, { direction: index > this.activeIndex ? 1 : -1 });
            this.activeIndex = index;
        }

        // Update progress
        if (this.$progress) {
            const count = this.$progress.length;
            const $progress = this.$progress;

            for (let i = 0; i < count; i++) {
                const itemProgress = 1 - Math.max(0, Math.min(1, position * count - i));
                $progress.eq(i).css('transform', `translateX(${itemProgress * -100}%)`);
            }
        }
    }
}
