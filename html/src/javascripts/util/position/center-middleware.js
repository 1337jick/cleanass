/**
 * Middleware to support 'placement': 'center'
 */
export const centerMiddleware = {
    name: 'center',
    fn: (state) => {
        if (state.placement === 'center') {
            return {
                placement: 'left-end',
                x: state.x + (state.rects.reference.width - state.rects.floating.width) / 2,
                y: state.y + (state.rects.reference.height - state.rects.floating.height) / 2,
            };
        } else {
            return state;
        }
    },
};
