import namespace from 'util/namespace';
import 'util/jquery/passive';

/**
 * Request animation callbacks
 */

const rafCallbacks = [];
let rafHandle = null;

function callRafCallback() {
    rafCallbacks.forEach((callback) => callback());
    rafHandle = requestAnimationFrame(callRafCallback);
}
function listen() {
    rafHandle = requestAnimationFrame(callRafCallback);
}
function stopListening() {
    cancelAnimationFrame(rafHandle);
    rafHandle = null;
}
function addRafCallback(callback) {
    rafCallbacks.push(callback);
    if (rafCallbacks.length === 1) {
        listen();
    }
}
function removeRafCallback(callback) {
    const index = rafCallbacks.indexOf(callback);
    if (index !== -1) {
        rafCallbacks.splice(index, 1);

        if (!rafCallbacks.length) {
            stopListening();
        }
    }
}

/**
 * Add scroll event listener
 * On desktop when there is custom scroll uses regular scroll event,
 * otherwise uses passive event listener + requestAnimationFrame to capture all events
 *
 * @param {function} callback Callback function
 * @returns {function} Function to remove event listener
 */
$.fn.onPreciseScroll = function (callback) {
    const ns = namespace();

    if ($.isCustomScroll && $.isCustomScroll()) {
        // Use regular event listener
        this.on(`scroll.${ns}`, callback);

        return () => {
            this.off(`.${ns}`);
        };
    } else {
        let scroll = this.scrollTop();

        const update = () => {
            const scrollCurrent = this.scrollTop();
            if (scroll !== scrollCurrent) {
                scroll = scrollCurrent;
                callback();
            }
        };

        // Use request animation frame + passive event listener
        this.onpassive(`scroll.${ns}`, update);
        addRafCallback(update);

        return () => {
            this.offpassive(`.${ns}`);
            removeRafCallback(update);
        };
    }
};
