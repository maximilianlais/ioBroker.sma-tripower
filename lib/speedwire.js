'use strict';

const MULTICAST_ADDRESS = '239.12.255.254';
const DEFAULT_PORT = 9522;
const METER_MESSAGE_ID = 0x6069;
const OBIS_IMPORT_POWER = 0x00010400;
const OBIS_EXPORT_POWER = 0x00020400;

function parseEnergyMeterPacket(packet) {
    if (!Buffer.isBuffer(packet) || packet.length < 32) {
        return null;
    }
    if (packet.toString('ascii', 0, 3) !== 'SMA' || packet.readUInt16BE(16) !== METER_MESSAGE_ID) {
        return null;
    }

    let importDeciwatts;
    let exportDeciwatts;
    let offset = 28;

    while (offset + 4 <= packet.length) {
        const obis = packet.readUInt32BE(offset);
        if (obis === 0) {
            break;
        }

        const valueType = (obis >>> 8) & 0xff;
        if (valueType === 4 && offset + 8 <= packet.length) {
            const value = packet.readUInt32BE(offset + 4);
            if (obis === OBIS_IMPORT_POWER) {
                importDeciwatts = value;
            } else if (obis === OBIS_EXPORT_POWER) {
                exportDeciwatts = value;
            }
            offset += 8;
        } else if (valueType === 8 && offset + 12 <= packet.length) {
            offset += 12;
        } else {
            break;
        }
    }

    if (importDeciwatts === undefined && exportDeciwatts === undefined) {
        return null;
    }

    const importPower = (importDeciwatts || 0) / 10;
    const exportPower = (exportDeciwatts || 0) / 10;

    return {
        importPower,
        exportPower,
        gridPower: exportPower - importPower,
    };
}

module.exports = {
    DEFAULT_PORT,
    MULTICAST_ADDRESS,
    parseEnergyMeterPacket,
};
