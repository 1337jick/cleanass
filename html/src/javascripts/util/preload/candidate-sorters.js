/*
 * Functions which sort candidates
 */
export default [
    function sortByPriority (candidates) {
        return candidates.sort((a, b) => {
            const aPriority = a.fetchpriority == 'high' ? 1 : a.fetchpriority == 'medium' ? 0 : -1;
            const bPriority = b.fetchpriority == 'high' ? 1 : b.fetchpriority == 'medium' ? 0 : -1;
            return bPriority - aPriority;
        });
    },

    function sortByTags (candidates, tags) {
        return candidates.sort((a, b) => {
            return tags.indexOf(a.tag) - tags.indexOf(b.tag);
        });
    },
];
