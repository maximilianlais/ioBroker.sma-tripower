'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

class Adapter {
    constructor() {
        this.states = {};
        this.objects = {};
        this.warnings = [];
        this.log = { warn: message => this.warnings.push(message) };
    }

    on() {}

    async setStateAsync(id, state) {
        this.states[id] = state;
    }

    async setObjectNotExistsAsync(id, object) {
        this.objects[id] = object;
    }
}

const originalLoad = Module._load;
let createAdapter;
try {
    Module._load = function (request, ...args) {
        if (request === '@iobroker/adapter-core') {
            return { Adapter };
        }
        if (request === 'modbus-serial') {
            return class {};
        }
        return originalLoad.call(this, request, ...args);
    };
    createAdapter = require('../main');
} finally {
    Module._load = originalLoad;
}

test('creates the selected profile states on startup', async () => {
    const adapter = createAdapter();
    adapter.config = { communication: 'speedwire', modbusProfile: 'smartEnergy' };
    adapter.startSpeedwire = () => {};
    try {
        await adapter.onReady();
        assert.equal(adapter.objects['modbus.batterySoc'].common.unit, '%');
        assert.equal(adapter.objects['modbus.dcCurrentA'].common.unit, 'A');
        assert.equal(adapter.objects['modbus.batterySoc'].common.write, false);
    } finally {
        adapter.onUnload(() => {});
    }
});

test('polls the SMA profile using its documented register addresses', async () => {
    const adapter = createAdapter();
    const requests = [];
    adapter.communication = 'modbus';
    adapter.modbusClient = {
        isOpen: true,
        async readHoldingRegisters(address, count) {
            requests.push([address, count]);
            return { data: [0, 100] };
        },
    };

    await adapter.pollModbus();

    assert.ok(requests.some(([address, count]) => address === 30775 && count === 2));
    assert.ok(requests.some(([address, count]) => address === 30979 && count === 2));
    assert.ok(requests.some(([address, count]) => address === 30959 && count === 2));
    assert.equal(adapter.warnings.length, 0);
    assert.equal(adapter.states['modbus.acPower'].val, 100);
    assert.equal(adapter.states['modbus.currentL2'].val, 0.1);
    assert.equal(adapter.states['modbus.dcVoltageB'].val, 1);
    assert.equal(adapter.states['info.connection'].val, true);
});

test('continues reading when a device does not support a register', async () => {
    const adapter = createAdapter();
    const { getRegisters } = require('../lib/sma-registers');
    const requests = [];
    adapter.registers = getRegisters('smartEnergy');
    adapter.communication = 'modbus';
    adapter.modbusClient = {
        isOpen: true,
        async readHoldingRegisters(address) {
            requests.push(address);
            if (address === 30773) {
                throw new Error('Modbus exception 2: Illegal data address');
            }
            return { data: [0, address === 30845 ? 72 : 0] };
        },
    };

    await adapter.pollModbus();

    assert.ok(requests.includes(30845));
    assert.equal(adapter.states['modbus.batterySoc'].val, 72);
    assert.equal(adapter.states['modbus.dcPowerA'], undefined);
    assert.match(adapter.warnings[0], /dcPowerA: Modbus exception 2/);
    await adapter.pollModbus();
    assert.equal(adapter.warnings.length, 1);
});

test('reports a disconnected Modbus device when all register reads fail', async () => {
    const adapter = createAdapter();
    adapter.communication = 'modbus';
    adapter.modbusClient = {
        isOpen: true,
        async readHoldingRegisters() {
            throw new Error('Modbus exception 2: Illegal data address');
        },
    };

    await adapter.pollModbus();

    assert.equal(adapter.states['info.connection'].val, false);
    assert.equal(adapter.states['info.lastUpdate'], undefined);
    assert.match(adapter.warnings[0], /Illegal data address/);
});
