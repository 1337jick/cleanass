import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import InView from 'util/jquery/inview';
import ResponsiveComponent from 'components/responsive-component';

/**
 * Static controller which handles UI updates
 * hideHeader plugin can be attached to multiple elements
 */
const HideHeaderController = {
    // Counter which is used to count over how many items header is above
    // over which it should be hidden. This is needed in case two elements
    // with "hideHeader" plugins overlap
    hideCount: 0,

    update() {
        $('.header').toggleClass('header--hidden', this.hideCount > 0);
    },
    hide() {
        this.hideCount++;
        this.update();
    },
    show() {
        this.hideCount--;
        this.update();
    },
};

/**
 * Hide header when it's over the content
 * Used for sticky slider to prevent header from covering it
 */
class HideHeader extends ResponsiveComponent {
    /**
     * Initialize components
     * Called during constructor
     *
     * @protected
     */
    init() {
        this.isHidden = false;
    }

    /**
     * Callback when component is enabled
     */
    enable() {
        if (super.enable()) {
            this.inView = new InView(this.$container, {
                enter: this.hide.bind(this),
                leave: this.show.bind(this),

                // Distance so that "show" is triggerd when top of the element is
                // below viewport top point
                distance: '0px 0px -100% 0px',
            });
        }
    }

    /**
     * Callback when component is disabled
     * Also called during destroy
     */
    disable() {
        if (super.disable()) {
            this.inView.destroy();
            this.show();
        }
    }

    /**
     * Hide header
     */
    hide() {
        if (!this.isHidden) {
            this.isHidden = true;
            HideHeaderController.hide();
        }
    }

    /**
     * Show header
     */
    show() {
        if (this.isHidden) {
            this.isHidden = false;
            HideHeaderController.show();
        }
    }
}

$.fn.hideHeader = createPlugin(HideHeader);
