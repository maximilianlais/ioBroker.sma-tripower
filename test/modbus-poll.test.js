'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

test('polls the SMA profile using its documented register addresses', async () => {
    class Adapter {
        constructor() {
            this.states = {};
            this.log = { warn: message => { throw new Error(message); } };
        }

        on() {}

        async setStateAsync(id, state) {
            this.states[id] = state;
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

    assert.deepEqual(requests, [
        [30773, 2], [30961, 2], [30775, 2], [30535, 2],
        [30529, 2], [30783, 2], [30803, 2],
    ]);
    assert.equal(adapter.states['modbus.acPower'].val, 100);
    assert.equal(adapter.states['info.connection'].val, true);
});
