'use strict';

const registers = [
    { id: 'dcPowerA', address: 30773, type: 'u32', factor: 1, unit: 'W', role: 'value.power', name: 'DC power MPPT 1' },
    { id: 'dcPowerB', address: 30961, type: 'u32', factor: 1, unit: 'W', role: 'value.power', name: 'DC power MPPT 2' },
    { id: 'acPower', address: 30775, type: 's32', factor: 1, unit: 'W', role: 'value.power', name: 'AC power' },
    { id: 'dailyYield', address: 30535, type: 'u32', factor: 1, unit: 'Wh', role: 'value.energy', name: 'Daily yield' },
    { id: 'totalYield', address: 30529, type: 'u32', factor: 1, unit: 'Wh', role: 'value.energy', name: 'Total yield' },
    { id: 'voltageL1', address: 30783, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Grid voltage L1' },
    { id: 'gridFrequency', address: 30803, type: 'u32', factor: 0.01, unit: 'Hz', role: 'value.frequency', name: 'Grid frequency' },
];

function decodeRegister(registers, type, factor = 1) {
    if (!Array.isArray(registers) || registers.length < 2) {
        throw new TypeError('Expected two 16-bit registers');
    }

    const raw = ((registers[0] & 0xffff) * 0x10000) + (registers[1] & 0xffff);

    if (type === 'u32') {
        if (raw === 0xffffffff) {
            return null;
        }
        return raw * factor;
    }

    if (type === 's32') {
        if (raw === 0x80000000) {
            return null;
        }
        const signed = raw > 0x7fffffff ? raw - 0x100000000 : raw;
        return signed * factor;
    }

    throw new TypeError(`Unsupported SMA register type: ${type}`);
}

module.exports = { registers, decodeRegister };
