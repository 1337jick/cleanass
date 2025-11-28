/**
 * Predicate for search function
 * @typedef {string|(item: ParentEntity) => boolean} Predicate
 */

/**
 * Parent is a child/parent traversing class
 * Similar to ThreeJS.Group
 * @class
 */
export default class ParentEntity {
    // Item type
    static get type() {
        return '';
    }

    /**
     * Parent item
     * @param {ParentEntity} parent Parent object
     */
    constructor(parent) {
        /**
         * Parent entity
         * @type {ParentEntity}
         */
        this.parent = parent;

        /**
         * Root entity
         * @type {ParentEntity}
         */
        this.root = parent ? parent.root : this;

        /**
         * Child entity list
         * @type {ParentEntity[]}
         */
        this.children = [];

        // Add to parent
        if (parent) {
            parent.add(this);
        }
    }

    /**
     * Destructor
     */
    destroy() {
        this.children = [];

        if (this.parent) {
            this.parent.remove(this);
            this.parent = null;
            this.root = null;
        }

        return null;
    }

    /*
     * Children
     * --------------------------------------------------------------------------------------------
     */

    /**
     * Add a child
     *
     * @param {ParentEntity} child Child
     * @returns {void}
     */
    add(child) {
        if (!this.children.includes(child)) {
            if (child.parent) {
                child.parent.remove(child);
            }

            this.children.push(child);
            child.parent = this;
            child.root = this.root || this;
        }
    }

    /**
     * Remive a child
     *
     * @param {ParentEntity} child Child
     * @returns {void}
     */
    remove(child) {
        this.children = this.children.filter((item) => item !== child);

        if (child.parent == this) {
            child.parent = null;
        }
        if (child.root == this) {
            child.root = null;
        }
    }

    /*
     * Traversing
     * --------------------------------------------------------------------------------------------
     */

    /**
     * Find an entity
     *
     * @param {Predicate} predicate Type, ref or a function
     * @returns {ParentEntity|null} Entity or null
     */
    find(predicate) {
        predicate = this._getPredicate(predicate);
        let result = null;

        this.traverse((child) => {
            if (predicate(child)) {
                result = child;
                return false; // stops itteratiging
            }
        });

        return result;
    }

    /**
     * Find all entities
     *
     * @param {Predicate} predicate Type, ref or a function
     * @returns {ParentEntity[]} Entities matching predicate
     */
    findAll(predicate) {
        predicate = this._getPredicate(predicate);
        let result = [];

        this.traverse((child) => {
            if (predicate(child)) {
                result.push(child);
            }
        });

        return result;
    }

    /**
     * Traverse children recursively
     *
     * @param {(item: ParentEntity) => boolean} fn Function, if false is returned then traversing will stop
     * @returns {boolean} False if traversing should be stopped
     */
    traverse(fn) {
        const children = [].concat(this.children);
        for (let i = 0; i < children.length; i++) {
            if (fn(children[i]) === false || children[i].traverse(fn) === false) return false;
        }
        return true;
    }

    /**
     * Find closest ancestor entity
     *
     * @param {Predicate} predicate Type, ref or a function
     * @returns {ParentEntity|null} Entity or null
     */
    closest(predicate) {
        predicate = this._getPredicate(predicate);

        let parent = this.parent;
        while (parent) {
            if (predicate(parent)) {
                return parent;
            } else {
                parent = parent.parent;
            }
        }

        return null;
    }

    /**
     * Returns predicate as a function
     *
     * @param {Predicate} predicate Predicate
     * @returns {function} Predicate as a function
     * @protected
     */
    _getPredicate(predicate) {
        const predicateType = typeof predicate;

        if (predicateType === 'string' || predicateType === 'number') {
            return (item) => item.type === predicate || item.ref === predicate;
        } else if (predicateType === 'function') {
            return predicate;
        } else if ($.isPlainObject(predicate)) {
            // Check if all values match
            const keys = Object.keys(predicate);
            return (item) => keys.every((key) => {
                if (predicate[key] === item[key]) {
                    return true;
                } else if (item.data && key in item.data && predicate[key] === item.data[key]) {
                    return true;
                } else if (item.state && key in item.state && predicate[key] === item.state[key]) {
                    return true;
                } else {
                    return false;
                }
            });
        } else {
            throw new Error(`Predicate must be either an entity type or a function, "${predicateType}" received`);
        }
    }
}
