import $ from 'common/jquery';
import barba from '@barba/core';
const originalAdd = barba.history.add;

function getStates() {
    for (let key in barba.history) {
        if (Array.isArray(barba.history[key])) return barba.history[key];
    }
}

/**
 * Fix scroll position saved in history
 * When using locomotivescroll barba doesn't detect scroll position correctly
 *
 * @param {string} url URL
 * @param {string} trigger Trigger, eg. link or 'back' or 'next'
 */
barba.history.add = function barbaHistoryAdd(url, trigger) {
    const scroll = $(window).scrollTop();

    // Barba history
    const barbaStates = getStates();
    const barbaState = barba.history.current;
    barbaState.scroll.y = scroll;

    // Replace browser state
    if (window.history && window.history.state) {
        const browserState = window.history.state;

        browserState.states = [...barbaStates];
        window.history && window.history.replaceState(browserState, '', barbaState.url);
    }

    originalAdd.call(this, url, trigger);
};
