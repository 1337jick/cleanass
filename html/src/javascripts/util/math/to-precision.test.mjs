/* global describe, test, expect */
import toPrecision from './to-precision.mjs';

describe('toPrecision', () => {
    test('number with 0 decimals', () => {
        expect(toPrecision(1, 0)).toBe(1);
        expect(toPrecision(1.2, 0)).toBe(1);
        expect(toPrecision(1.7, 0)).toBe(1);
    });
    test('negative number with 0 decimals', () => {
        expect(toPrecision(-1, 0)).toBe(-1);
        expect(toPrecision(-1.2, 0)).toBe(-1);
        expect(toPrecision(-1.7, 0)).toBe(-1);
    });
    test('number with 2 decimals', () => {
        expect(toPrecision(1, 2)).toBe(1);
        expect(toPrecision(1.23, 2)).toBe(1.23);
        expect(toPrecision(1.2312, 2)).toBe(1.23);
        expect(toPrecision(1.7, 2)).toBe(1.7);
        expect(toPrecision(1.7123, 2)).toBe(1.71);
    });
    test('number with negative decimals', () => {
        expect(toPrecision(123.45, -1)).toBe(120);
        expect(toPrecision(123.45, -2)).toBe(100);
        expect(toPrecision(123.45, -3)).toBe(0);
        expect(toPrecision(-123.45, -1)).toBe(-120);
        expect(toPrecision(-123.45, -2)).toBe(-100);
        expect(toPrecision(-123.45, -3)).toBe(0);
    });
});
