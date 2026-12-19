'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeRegister, getRegisters } = require('../lib/sma-registers');

test('decodes unsigned SMA register pairs', () => {
    assert.equal(decodeRegister([0, 1234], 'u32', 0.01), 12.34);
});

test('decodes negative signed SMA values', () => {
    assert.equal(decodeRegister([0xffff, 0xff9c], 's32'), -100);
});

test('treats SMA not-a-number sentinels as unavailable', () => {
    assert.equal(decodeRegister([0xffff, 0xffff], 'u32'), null);
    assert.equal(decodeRegister([0x8000, 0], 's32'), null);
    assert.equal(decodeRegister([0x00ff, 0xfffd], 'status'), null);
    assert.equal(decodeRegister([0, 307], 'status'), 307);
});

test('adds model-specific registers only for the selected profile', () => {
    const common = getRegisters();
    const smartEnergy = getRegisters('smartEnergy');
    assert.equal(common.some(register => register.id === 'batterySoc'), false);
    assert.equal(smartEnergy.find(register => register.id === 'batterySoc').address, 30845);
    assert.equal(smartEnergy.find(register => register.id === 'batteryCurrent').factor, 0.001);
    assert.equal(smartEnergy.find(register => register.id === 'dcPowerA').type, 's32');
    assert.equal(new Set(smartEnergy.map(register => register.id)).size, smartEnergy.length);
    assert.throws(() => getRegisters('unknown'), /Unknown SMA Modbus profile/);
});

test('rejects incomplete or unsupported register values', () => {
    assert.throws(() => decodeRegister([1], 'u32'), /two 16-bit registers/);
    assert.throws(() => decodeRegister([0, 1], 'u16'), /Unsupported SMA register type/);
});
