const PRELOAD_SIMULTANEOUS = 10; // BAD NAMING
const DEBUG = false; // Debug stuck preloader

import candidateTaggers from 'util/preload/candidate-taggers';
import candidateSorters from 'util/preload/candidate-sorters';
import candidateSearch from 'util/preload/candidate-search';
import candidateLoaders from 'util/preload/candidate-loaders';

/**
 * Find all candidates in the container element
 *
 * @param {JQuery} $container Container element
 * @returns {array} Candidates
 */
function getCandidates($container) {
    // 1. find all images, video, iframes
    const candidates = candidateSearch.map((searchFn) => searchFn($container)).flat();

    // 2. Call on each candidate all of the candidateTagers functions
    candidates.forEach((candidate) => {
        candidateTaggers.some(tag => {
            return tag(candidate, $container);
        });
    });

    return candidates;
}

/**
 * Filter and sort candidates by tags
 *
 * @param {array} candidates Candidate list
 * @param {array} tags List of tags
 * @returns {array} Filtered and sorted candidates list
 */
function filterCandidatesByTag(candidates, tags) {
    // filter candidates by tag
    let filteredCandidates = candidates.filter((candidate) => tags.indexOf(candidate.tag) !== -1);

    // Sort
    candidateSorters.forEach((sortFn) => {
        filteredCandidates = sortFn(filteredCandidates, tags);
    });

    return filteredCandidates;
}

/**
 * Preload images, pictures and iframes
 *
 * @param {object} $container Container element
 * @param {function} endCallback Callback which will be called when everything is preloader
 * @param {function} [progressCallback=null] Callback which will be called on progress
 */
function preloadContent(candidates, endCallback, progressCallback = null, abortController = null) {
    const startTime = Date.now();

    let loadingCount = 0;
    let loadingPointer = 0;
    let loadingTag = '';
    let total = candidates.length;
    let remaining = total;

    let debugTimer = null;
    let debugCallback = null;

    let isAborted = false;

    const onProgress = function (_$element) {
        if (isAborted) {
            return;
        }

        remaining--;
        loadingCount--;

        if (progressCallback) {
            // Calculate how much time is remaining
            const timeSpent = Date.now() - startTime;
            const timeSpentPerResource = timeSpent / (total - remaining);
            const timeRemaining = timeSpentPerResource * remaining;

            progressCallback({
                total: total,
                progress: total - remaining,
                timeRemaining: timeRemaining,
            });
        }

        loadNext();
    };

    const loadNext = () => {
        if (isAborted) {
            return;
        }

        if (remaining > 0) {
            for (let i = loadingCount; i < PRELOAD_SIMULTANEOUS; i++) {
                const candidate = candidates[loadingPointer];

                if (candidate) {
                    // Load simultaneous only with the same tag
                    if (!loadingCount || candidate.tag === loadingTag) {
                        loadingTag = candidate.tag;
                        loadingCount++;
                        loadingPointer++;

                        candidateLoaders[candidate.type](candidate, onProgress);
                    }
                } else {
                    break;
                }
            }

            if (DEBUG) {
                // Reset timer
                debugTimer = setTimeout(debugCallback, 3000);
            }
        } else {
            if (!total && progressCallback) {
                // Progress callback was never called, call it now
                progressCallback({
                    total: 1,
                    progress: 1,
                    timeRemaining: 0,
                });
            }

            if (DEBUG) {
                clearTimeout(debugTimer);
            }

            endCallback();
        }
    };

    if (DEBUG) {
        debugCallback = () => {
            console.warn('Preload probably got stuck\ntotal:', total, '\nremaining:', remaining, '\ncandidates:', candidates, '\nloading pointer:', loadingPointer);
        };
        debugTimer = setTimeout(debugCallback, 3000);
    }

    // Watch for abort signal
    if (abortController) {
        abortController.signal.addEventListener('abort', () => {
            isAborted = true;
        });
    }

    loadNext();
}

export default function preload($container, progressCallback, options = { tag: ['intro', 'default', 'invisible'], abortController: null }) {
    const allCandidates = getCandidates($container);
    const candidates = filterCandidatesByTag(allCandidates, options.tag);

    // Preload valid candidates
    return new Promise((resolve) => {
        preloadContent(candidates, resolve, typeof progressCallback === 'function' ? progressCallback : null, options.abortController);
    });
}
