import $ from 'common/jquery';
import debounce from 'lodash/debounce';

/**
 * Queue to batch calls for CSS write -> read -> write
 *
 * It's used to prevent Layout Reflow / Style recalculation when multiple
 * plugins write -> read -> write styles.
 *
 * It's called automatically on window resize or can be called manually using `uiEventQueue.schedule()` or `uiEventQueue.run()`
 *
 * @example
 *     uiEventQueue.add(uiEventQueue.QUEUE_RESET, () => { console.log('reset'); })
 *     uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, () => { console.log('measure values'); })
 *     uiEventQueue.add(uiEventQueue.QUEUE_APPLY, () => { console.log('apply CSS'); })
 */
const QUEUE_RESET = 0;
const QUEUE_MEASURE = 1;
const QUEUE_APPLY = 2;

class Queue {
    constructor() {
        this.queue = [];
        this.queue[QUEUE_RESET] = [];
        this.queue[QUEUE_MEASURE] = [];
        this.queue[QUEUE_APPLY] = [];
        this.running = false;

        this.run = this.run.bind(this);

        // Debounced to call queue after new listener has been added
        this.schedule = debounce(this.run, 16);

        $(window).on('resize.queue appear.queue', this.run);
    }

    /**
     * Add listener
     *
     * @param {string} priority Priority, uiEventQueue.QUEUE_RESET, uiEventQueue.QUEUE_MEASURE or uiEventQueue.QUEUE_APPLY
     * @param {function} fn Callback function
     * @param {boolean} [prepend=false] Add to the beginning of the queue
     */
    add(priority, fn, prepend = false) {
        if (prepend) {
            this.queue[priority].unshift(fn);
        } else {
            this.queue[priority].push(fn);
        }

        this.schedule();

        return this.remove.bind(this, priority, fn);
    }

    /**
     * Remove listener
     *
     * @param {string} priority Priority
     * @param {function} fn Callback function
     */
    remove(priority, fn) {
        const tasks = this.queue[priority];
        for (let i = tasks.length - 1; i >= 0; i--) {
            if (tasks[i] === fn) {
                tasks.splice(i, 1);
                return;
            }
        }
    }

    /**
     * Call callbacks in the queue
     */
    run() {
        if (this.running) return;
        this.running = true;
        this.schedule.cancel();

        const queue = this.queue;

        for (let i = 0; i < queue[QUEUE_RESET].length; i++) {
            queue[QUEUE_RESET][i]();
        }

        // Using microtask to make sure all callbacks are added to the queue before running
        // It also allows to see each microtask in Chrome DevTools performance tab
        queueMicrotask(() => {
            for (let i = 0; i < queue[QUEUE_MEASURE].length; i++) {
                queue[QUEUE_MEASURE][i]();
            }
            queueMicrotask(() => {
                for (let i = 0; i < queue[QUEUE_APPLY].length; i++) {
                    queue[QUEUE_APPLY][i]();
                }

                this.running = false;
            });
        });
    }

    /**
     * Schedule callback call
     */
    schedule() {
        // See constructor, this is actually debounced "run"
    }
}

// Create instance
const uiEventQueue = new Queue();

uiEventQueue.QUEUE_RESET = QUEUE_RESET;
uiEventQueue.QUEUE_MEASURE = QUEUE_MEASURE;
uiEventQueue.QUEUE_APPLY = QUEUE_APPLY;

export default uiEventQueue;
