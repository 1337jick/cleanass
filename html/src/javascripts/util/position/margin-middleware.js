import { detectOverflow } from '@floating-ui/dom';

/**
 * Middleware to add space between viewport and element
 * DEPRECATED!!!
 */
export const marginMiddleware = (margin = 0) => ({
    name: 'margin',
    options: margin,
    fn: async (state) => {
        // Overflow returns values how far are viewport borders, > 0 if overflowing, < 0 if inside the viewport
        const overflow = await detectOverflow(state, {
            padding: margin,
        });

        return {
            x: state.x + Math.max(0, overflow.left) - Math.max(0, overflow.right),
            y: state.y + Math.max(0, overflow.top) - Math.max(0, overflow.bottom),
        };
    },
});
