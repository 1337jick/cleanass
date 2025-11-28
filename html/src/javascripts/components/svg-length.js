/* eslint no-unused-vars: ["off"] */
import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/jquery/destroyed';
import namespace from 'util/namespace';
import InView from 'util/jquery/inview';

/**
 * Sets length of the SVG path
 */
class SvgLength {
    constructor($container) {
        this.$container = $container;
        this.$svg = $container.closest('svg');
        this.$button = $container.closest('.btn');
        this.ns = namespace();
        this.size = 0;
        // this.isDouble = this.$svg.is('.btn__outline-double');

        $container.on('destroyed', this.destroy.bind(this));

        if (this.$button.length) {
            this.observer = new ResizeObserver(this.update.bind(this));
            this.observer.observe(this.$button.get(0));
        } else {
            this.inview = new InView(this.$svg, {
                enter: this.update.bind(this),
            });
        }

        this.update();
    }

    destroy() {
        // Cleanup
        if (this.inview) {
            this.inview.destroy();
        }

        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
    }

    update(resizeObserverEntry) {
        const $container = this.$container;
        const element = $container.get(0);

        try {
            const size = element.getTotalLength();

            if (size && size !== this.size) {
                this.size = size;
                $container.css('--path-length', `${size + 0.5}px`);
                $container.removeAttr('pathLength');
            }

            // Force redraw by setting size and then removing it so that it's controlled by CSS
            let width = 'inherit';
            let height = 'inherit';

            if (resizeObserverEntry && resizeObserverEntry[0]) {
                const offset = 2;
                width = `${resizeObserverEntry[0].borderBoxSize[0].inlineSize - offset}px`;
                height = `${resizeObserverEntry[0].borderBoxSize[0].blockSize - offset}px`;
            }

            $container.css('width', width);
            $container.css('height', height);

            requestAnimationFrame(() => {
                $container.css('width', '');
                $container.css('height', '');
            });
        } catch (err) {
            // Ignore
        }
    }
}

$.fn.svgLength = createPlugin(SvgLength);
