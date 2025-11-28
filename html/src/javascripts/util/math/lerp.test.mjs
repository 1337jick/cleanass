/* global describe, test, expect */
import lerp from './lerp.mjs';

describe('lerp', () => {
    test('values in range 0 -> 1', () => {
        expect(lerp(0, 1, 0.25)).toBe(0.25);
        expect(lerp(0, 1, 0.75)).toBe(0.75);
    });
    test('values in range 2 -> 10', () => {
        expect(lerp(2, 10, 0)).toBe(2);
        expect(lerp(2, 10, 0.5)).toBe(6);
        expect(lerp(2, 10, 1)).toBe(10);
    });
    test('values in reverse order', () => {
        expect(lerp(10, 2, 0)).toBe(10);
        expect(lerp(10, 2, 0.5)).toBe(6);
        expect(lerp(10, 2, 1)).toBe(2);
    });
    test('negative values', () => {
        expect(lerp(-5, 5, 0)).toBe(-5);
        expect(lerp(-5, 5, 0.5)).toBe(0);
        expect(lerp(-5, 5, 1)).toBe(5);
    });
});
