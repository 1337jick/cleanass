import uiEventQueue from 'util/parallax/queue';

/**
 * Overwrites locomotive scroll resize to use uiEventQueue
 * This is needed for locomotive scroll to be in sync with parallax
 *
 * @param {object} scroller Scroller
 */
export default function overwriteLocomotiveScrollResize(scroller) {
    const originalDestroy = scroller.scroll.destroy;
    const handleResize = scroller.scroll.resize.bind(scroller.scroll);

    // Remove default listener
    window.removeEventListener('resize', scroller.scroll.checkResize, false);

    // Add custom listener
    uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, handleResize);

    // Overwrite destroy
    scroller.scroll.destroy = function () {
        uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, handleResize);
        originalDestroy.call(this);
    };

    requestAnimationFrame(() => {
        uiEventQueue.run();
    });

    // When scrollable content is changed this function is called
    // We need to remove the listener to prevent errors
    return function () {
        uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, handleResize);
    };
}
