'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseEnergyMeterPacket } = require('../lib/speedwire');

function meterPacket(importDeciwatts, exportDeciwatts) {
    const packet = Buffer.alloc(44);
    packet.write('SMA\0', 0, 'ascii');
    packet.writeUInt16BE(0x6069, 16);
    packet.writeUInt32BE(0x00010400, 28);
    packet.writeUInt32BE(importDeciwatts, 32);
    packet.writeUInt32BE(0x00020400, 36);
    packet.writeUInt32BE(exportDeciwatts, 40);
    return packet;
}

test('parses Speedwire import, export, and net power in watts', () => {
    assert.deepEqual(parseEnergyMeterPacket(meterPacket(3500, 12000)), {
        importPower: 350,
        exportPower: 1200,
        gridPower: 850,
    });
});

test('ignores malformed and unrelated Speedwire datagrams', () => {
    assert.equal(parseEnergyMeterPacket(Buffer.alloc(12)), null);
    const unrelated = meterPacket(100, 200);
    unrelated.writeUInt16BE(0x9999, 16);
    assert.equal(parseEnergyMeterPacket(unrelated), null);
});
