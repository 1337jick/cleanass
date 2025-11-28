class FavouriteManager {
    constructor() {
        this.instances = [];
        this.states = [];
        this.load();
    }

    /**
     * Add instance to the manager
     * Instance is an object with "update" method which triggers UI update and
     * "favourite" property which is state
     *
     * @param {object} instance Instance
     */
    add(instance) {
        if (this.instances.indexOf(instance) === -1) {
            this.instances.push(instance);
            this.updateInstance(instance);
        }
    }

    /**
     * Remove instance from the manager
     *
     * @param {object} instance Instance
     */
    remove(instance) {
        const index = this.instances.indexOf(instance);
        if (index !== -1) {
            this.instances.splice(index, 1);
        }
    }

    /**
     * Set item state
     *
     * @param {string|number} id Item ID
     * @param {boolean} state Item favourited state
     */
    set(id, state) {
        id = String(id);

        if (state) {
            if (!this.states.includes(id)) {
                this.states.push(id);
                this.save();
                this.update();
            }
        } else {
            if (this.states.includes(id)) {
                this.states = this.states.filter((item) => item !== id);
                this.save();
                this.update();
            }
        }
    }

    /**
     * Returns item state
     *
     * @param {string|number} id Item ID
     * @returns {boolean} Item favourited state
     */
    get(id) {
        id = String(id);
        return this.states.includes(id);
    }

    /**
     * Returns list of all active item IDs
     *
     * @returns {array} List of all active item IDs
     */
    getAll() {
        return [].concat(this.states);
    }

    /**
     * Returns an object with active item IDs as keys and value as boolean
     *
     * @returns {object} State as object
     */
    getAllAsObject() {
        return this.states.reduce((result, id) => {
            result[id] = true;
            return result;
        }, {});
    }

    /**
     * Returns favourited item count
     *
     * @returns {number} Favourited item count
     */
    getCount() {
        return this.states.length;
    }

    /**
     * Update intance
     *
     * @param {object} instance Instance
     * @protected
     */
    updateInstance(instance) {
        const id = instance.id;
        const prevState = instance.state;

        if (typeof id !== 'undefined' && typeof prevState !== 'undefined') {
            // Instance with id and state, eg. favourite button
            const state = this.get(id);

            if (prevState !== state) {
                instance.update(id, state);
            }
        } else {
            // Instance without id, eg. counter
            // Pass in all states to it
            instance.update(this.getAllAsObject());
        }
    }

    /**
     * Update all instances
     *
     * @protected
     */
    update() {
        this.instances.forEach((instance) => {
            // Checking because during update it may have been removed
            if (instance) {
                this.updateInstance(instance);
            }
        });
    }

    /**
     * Save states into storage
     *
     * @protected
     */
    save() {
        localStorage.setItem('favourites', JSON.stringify(this.states));
    }

    /**
     * Restore states from the storage
     *
     * @protected
     */
    load() {
        try {
            const states = JSON.parse(localStorage.getItem('favourites')) || [];

            // Compatibility with old version where states was an object, convert to array
            if (states && typeof states === 'object' && !Array.isArray(states)) {
                this.states = Object.entries(states)
                    .filter((item) => !!item[1])
                    .map((item) => item[0]);
            } else {
                this.states = states;
            }

            this.update();
        } catch (err) {
            //
        }
    }
}

export default new FavouriteManager();
