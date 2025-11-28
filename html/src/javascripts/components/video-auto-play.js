import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import InView from 'util/jquery/inview';

/**
 * Load video
 *
 * @param {object} $video Video
 */
export function loadVideo($video) {
    if ($video.data('video-is-loading')) return;
    $video.data('video-is-loading', true);

    const $tmp = $();

    $video.find('source').each(function () {
        $(this).attr('src', $(this).attr('src') || $(this).data('src'));
    });

    // Remove and add back for autoplay to work
    const $next = $video.next();
    const $parent = $video.parent();

    // Add to $tmp to prevent 'destroy' from being called on other plugins
    $tmp.append($video);
    $video.attr('autoplay', 'autoplay');

    if ($next.length) {
        $next.before($video);
    } else {
        $parent.append($video);
    }

    if ($video.get(0).readyState !== HTMLMediaElement.HAVE_ENOUGH_DATA) {
        $video.get(0).load();
    }

    // Force start playing
    $video.get(0).currentTime = 0;

    const playPromise = $video.get(0).play();
    if (playPromise) {
        playPromise.catch(() => {
            // Nothing we can do about it
        });
    }
}

/**
 * Plugin which autoplays video
 *
 * @param {object} $video Video element
 * @param {object} options Options
 * @param {boolean} options.inview Start playing video when video enters viewport
 * @example
 *     <video data-plugin="videoAutoPlay">...</video>
 */
$.fn.videoAutoPlay = createPlugin(function ($video, { inview = false }) {
    function play() {
        loadVideo($video);
    }

    if (inview || inview === 0) {
        // Play only when video is inview
        this.inview = new InView($video, {
            enter: play,
            destroyOnEnter: true,
            threshold: typeof inview === 'number' ? inview : 0.5,
        });
    } else {
        // Auto play
        if (document.readyState === 'complete') {
            play();
        } else {
            // Wait till document is ready
            const onReady = () => {
                if (document.readyState === 'complete') {
                    $(window).off('load', onReady);
                    $(document).off('readystatechange', onReady);
                    play();
                }
            };
            $(window).on('load', onReady);
            $(document).on('readystatechange', onReady);
        }
    }
});
