import PluginBase from 'components/content-animation/plugin-base';

import { EVENT_CHANGE, EVENT_CHANGED, EVENT_OPEN, EVENT_OPENED, EVENT_CLOSE, EVENT_CLOSED, EVENT_SWAP, EVENT_APPEAR } from 'components/content-animation/constants';

/**
 * Events plugin triggers events on DOM element
 */
export default class PluginEvents extends PluginBase {
    /**
     * Emit event
     *
     * @param {string} eventName Event name
     * @param {object} item Item
     * @param {object} data Animation data
     */
    emit(eventName, item, data) {
        const items = this.items;
        const stack = this.itemsStack.map((index) => {
            return {
                index: index,
                id: items[index].id,
                state: items[index].state,
                element: items[index].$item,
            };
        });

        item.$item.trigger(eventName, {
            current: {
                index: item.index,
                id: item.id,
                state: item.state,
                element: item.$item,
            },
            data,
            visible: stack,
        });
    }

    /**
     * Handle item hide event
     *
     * @param {object} item Item
     * @param {object} data Animation data
     */
    onClose(item, data) {
        this.emit(EVENT_CLOSE, item, data);
    }

    /**
     * Handle item hidden event
     *
     * @param {object} item Item
     */
    onClosed(item) {
        this.emit(EVENT_CLOSED, item);
        this.emit(EVENT_APPEAR, item);
    }

    /**
     * Handle item show event
     *
     * @param {object} item Item
     * @param {object} data Animation data
     */
    onOpen(item, data) {
        this.emit(EVENT_OPEN, item, data);
        this.emit(EVENT_CHANGE, item, data);
    }

    /**
     * Handle item showed event
     *
     * @param {object} item Item
     */
    onOpened(item) {
        this.emit(EVENT_OPENED, item);
        this.emit(EVENT_CHANGED, item);
        this.emit(EVENT_APPEAR, item);
    }

    /**
     * Handle item swap event
     *
     * @param {object} item Item
     */
    onSwap(item) {
        this.onOpen(item);
        this.onOpened(item);
        this.emit(EVENT_SWAP, item);
    }
}
