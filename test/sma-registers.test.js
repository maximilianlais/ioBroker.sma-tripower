'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeRegister } = require('../lib/sma-registers');

test('decodes unsigned SMA register pairs', () => {
    assert.equal(decodeRegister([0, 1234], 'u32', 0.01), 12.34);
});

test('decodes negative signed SMA values', () => {
    assert.equal(decodeRegister([0xffff, 0xff9c], 's32'), -100);
});

test('treats SMA not-a-number sentinels as unavailable', () => {
    assert.equal(decodeRegister([0xffff, 0xffff], 'u32'), null);
    assert.equal(decodeRegister([0x8000, 0], 's32'), null);
});

test('rejects incomplete or unsupported register values', () => {
    assert.throws(() => decodeRegister([1], 'u32'), /two 16-bit registers/);
    assert.throws(() => decodeRegister([0, 1], 'u16'), /Unsupported SMA register type/);
});
