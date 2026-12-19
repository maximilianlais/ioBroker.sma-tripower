'use strict';

const registers = [
    { id: 'dcPowerA', address: 30773, type: 's32', factor: 1, unit: 'W', role: 'value.power', name: 'DC power MPPT 1' },
    { id: 'dcPowerB', address: 30961, type: 's32', factor: 1, unit: 'W', role: 'value.power', name: 'DC power MPPT 2' },
    { id: 'dcCurrentA', address: 30769, type: 's32', factor: 0.001, unit: 'A', role: 'value.current', name: 'DC current MPPT 1' },
    { id: 'dcCurrentB', address: 30957, type: 's32', factor: 0.001, unit: 'A', role: 'value.current', name: 'DC current MPPT 2' },
    { id: 'dcVoltageA', address: 30771, type: 's32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'DC voltage MPPT 1' },
    { id: 'dcVoltageB', address: 30959, type: 's32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'DC voltage MPPT 2' },
    { id: 'acPower', address: 30775, type: 's32', factor: 1, unit: 'W', role: 'value.power', name: 'AC power' },
    { id: 'acPowerL1', address: 30777, type: 's32', factor: 1, unit: 'W', role: 'value.power', name: 'AC power L1' },
    { id: 'acPowerL2', address: 30779, type: 's32', factor: 1, unit: 'W', role: 'value.power', name: 'AC power L2' },
    { id: 'acPowerL3', address: 30781, type: 's32', factor: 1, unit: 'W', role: 'value.power', name: 'AC power L3' },
    { id: 'dailyYield', address: 30535, type: 'u32', factor: 1, unit: 'Wh', role: 'value.energy', name: 'Daily yield' },
    { id: 'totalYield', address: 30529, type: 'u32', factor: 1, unit: 'Wh', role: 'value.energy', name: 'Total yield' },
    { id: 'voltageL1', address: 30783, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Grid voltage L1' },
    { id: 'voltageL2', address: 30785, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Grid voltage L2' },
    { id: 'voltageL3', address: 30787, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Grid voltage L3' },
    { id: 'voltageL1L2', address: 30789, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Grid voltage L1 to L2' },
    { id: 'voltageL2L3', address: 30791, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Grid voltage L2 to L3' },
    { id: 'voltageL3L1', address: 30793, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Grid voltage L3 to L1' },
    { id: 'gridCurrent', address: 30795, type: 'u32', factor: 0.001, unit: 'A', role: 'value.current', name: 'Total grid current' },
    { id: 'currentL1', address: 30977, type: 's32', factor: 0.001, unit: 'A', role: 'value.current', name: 'Grid current L1' },
    { id: 'currentL2', address: 30979, type: 's32', factor: 0.001, unit: 'A', role: 'value.current', name: 'Grid current L2' },
    { id: 'currentL3', address: 30981, type: 's32', factor: 0.001, unit: 'A', role: 'value.current', name: 'Grid current L3' },
    { id: 'gridFrequency', address: 30803, type: 'u32', factor: 0.01, unit: 'Hz', role: 'value.frequency', name: 'Grid frequency' },
    { id: 'reactivePowerL1', address: 30807, type: 's32', factor: 1, unit: 'var', role: 'value.power', name: 'Reactive power L1' },
    { id: 'reactivePowerL2', address: 30809, type: 's32', factor: 1, unit: 'var', role: 'value.power', name: 'Reactive power L2' },
    { id: 'reactivePowerL3', address: 30811, type: 's32', factor: 1, unit: 'var', role: 'value.power', name: 'Reactive power L3' },
    { id: 'deviceStatus', address: 30201, type: 'status', factor: 1, unit: '', role: 'value', name: 'Device condition' },
];

const profiles = {
    common: [],
    smartEnergy: [
        { id: 'batterySoc', address: 30845, type: 'u32', factor: 1, unit: '%', role: 'value.battery', name: 'Battery state of charge' },
        { id: 'batteryVoltage', address: 30851, type: 'u32', factor: 0.01, unit: 'V', role: 'value.voltage', name: 'Battery voltage' },
        { id: 'batteryCurrent', address: 30843, type: 's32', factor: 0.001, unit: 'A', role: 'value.current', name: 'Battery current' },
        { id: 'batteryTemperature', address: 30849, type: 's32', factor: 0.1, unit: '°C', role: 'value.temperature', name: 'Battery temperature' },
        { id: 'batteryStatus', address: 31391, type: 'status', factor: 1, unit: '', role: 'value', name: 'Battery condition' },
        { id: 'batteryOperatingStatus', address: 30955, type: 'status', factor: 1, unit: '', role: 'value', name: 'Battery operating status' },
    ],
};

function getRegisters(profile = 'common') {
    if (!Object.hasOwn(profiles, profile)) {
        throw new Error(`Unknown SMA Modbus profile: ${profile}`);
    }
    return [...registers, ...profiles[profile]];
}

function decodeRegister(registers, type, factor = 1) {
    if (!Array.isArray(registers) || registers.length < 2) {
        throw new TypeError('Expected two 16-bit registers');
    }

    const raw = ((registers[0] & 0xffff) * 0x10000) + (registers[1] & 0xffff);

    if (type === 'u32' || type === 'status') {
        if (raw === 0xffffffff || (type === 'status' && raw === 0x00fffffd)) {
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

module.exports = { getRegisters, decodeRegister };
