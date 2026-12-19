'use strict';

const dgram = require('node:dgram');
const utils = require('@iobroker/adapter-core');
const ModbusRTU = require('modbus-serial');
const { getRegisters, decodeRegister } = require('./lib/sma-registers');
const {
    DEFAULT_PORT,
    MULTICAST_ADDRESS,
    parseEnergyMeterPacket,
} = require('./lib/speedwire');

class SmaEnergy extends utils.Adapter {
    constructor(options) {
        super({
            ...options,
            name: 'sma-tripower',
        });

        this.modbusClient = null;
        this.modbusTimer = null;
        this.speedwireTimer = null;
        this.speedwireSocket = null;
        this.modbusBusy = false;
        this.registers = getRegisters();
        this.lastModbusFailures = '';
        this.modbusConnected = false;
        this.speedwireConnected = false;
        this.speedwireLastSeen = 0;

        this.on('ready', this.onReady.bind(this));
        this.on('unload', this.onUnload.bind(this));
    }

    async onReady() {
        this.registers = getRegisters(this.config.modbusProfile || 'common');
        this.communication = ['modbus', 'speedwire', 'both'].includes(this.config.communication)
            ? this.config.communication
            : 'modbus';

        await this.ensureState('info.connection', {
            name: 'Connection',
            type: 'boolean',
            role: 'indicator.connected',
        });
        await this.ensureState('info.lastUpdate', {
            name: 'Last update',
            type: 'number',
            role: 'date',
            unit: 'ms',
        });

        for (const register of this.registers) {
            await this.ensureState(`modbus.${register.id}`, {
                name: register.name,
                type: 'number',
                role: register.role,
                unit: register.unit,
            });
        }

        for (const [id, name] of [
            ['importPower', 'Grid import power'],
            ['exportPower', 'Grid export power'],
            ['gridPower', 'Net grid power'],
        ]) {
            await this.ensureState(`speedwire.${id}`, {
                name,
                type: 'number',
                role: 'value.power',
                unit: 'W',
            });
        }

        if (this.communication === 'modbus' || this.communication === 'both') {
            this.modbusClient = new ModbusRTU();
            this.modbusTimer = setInterval(
                () => void this.pollModbus(),
                this.getPollInterval(),
            );
            await this.pollModbus();
        }

        if (this.communication === 'speedwire' || this.communication === 'both') {
            this.startSpeedwire();
            this.speedwireTimer = setInterval(
                () => void this.checkSpeedwireStatus(),
                this.getPollInterval(),
            );
        }

        await this.updateConnectionState();
    }

    async ensureState(id, common) {
        await this.setObjectNotExistsAsync(id, {
            type: 'state',
            common: {
                ...common,
                read: true,
                write: false,
            },
            native: {},
        });
    }

    getPollInterval() {
        const interval = Number(this.config.pollInterval);
        return Number.isFinite(interval) && interval >= 1000 ? interval : 10000;
    }

    async pollModbus() {
        if (this.modbusBusy || !this.modbusClient) {
            return;
        }
        this.modbusBusy = true;

        try {
            if (!this.modbusClient.isOpen) {
                const host = String(this.config.host || '').trim();
                if (!host) {
                    throw new Error('Modbus host/IP address is not configured');
                }
                const port = Number(this.config.port) || 502;
                await this.modbusClient.connectTCP(host, { port });
                this.lastModbusFailures = '';
                this.modbusClient.setID(Number(this.config.unitId) || 3);
                this.modbusClient.setTimeout(3000);
                this.log.info(`Connected to SMA Modbus at ${host}:${port}`);
            }

            let successfulReads = 0;
            let successfulResponses = 0;
            const failedReads = [];
            for (const register of this.registers) {
                try {
                    const response = await this.modbusClient.readHoldingRegisters(
                        register.address,
                        2,
                    );
                    const value = decodeRegister(response.data, register.type, register.factor);
                    successfulResponses++;
                    if (value !== null && Number.isFinite(value)) {
                        await this.setStateAsync(`modbus.${register.id}`, { val: value, ack: true });
                        successfulReads++;
                    }
                } catch (error) {
                    failedReads.push(`${register.id}: ${error.message}`);
                    if (!this.modbusClient.isOpen) {
                        throw error;
                    }
                }
            }

            this.modbusConnected = successfulResponses > 0;
            if (successfulReads > 0) {
                await this.setStateAsync('info.lastUpdate', { val: Date.now(), ack: true });
            }
            const failureSummary = failedReads.join('; ');
            if (failureSummary && failureSummary !== this.lastModbusFailures) {
                this.log.warn(`Some SMA Modbus registers could not be read: ${failureSummary}`);
            }
            this.lastModbusFailures = failureSummary;
            await this.updateConnectionState();
        } catch (error) {
            this.modbusConnected = false;
            this.log.warn(`SMA Modbus read failed: ${error.message}`);
            if (this.modbusClient && this.modbusClient.isOpen) {
                this.modbusClient.close(() => {});
            }
            await this.updateConnectionState();
        } finally {
            this.modbusBusy = false;
        }
    }

    startSpeedwire() {
        const address = String(this.config.multicastAddress || MULTICAST_ADDRESS);
        const port = Number(this.config.multicastPort) || DEFAULT_PORT;
        const networkInterface = String(this.config.networkInterface || '').trim();
        const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
        this.speedwireSocket = socket;

        socket.on('error', error => {
            this.speedwireConnected = false;
            this.log.warn(`Speedwire UDP socket error: ${error.message}`);
            void this.updateConnectionState();
        });
        socket.on('message', packet => {
            const reading = parseEnergyMeterPacket(packet);
            if (!reading) {
                return;
            }

            this.speedwireLastSeen = Date.now();
            this.speedwireConnected = true;
            void this.publishSpeedwireReading(reading);
        });
        socket.bind(port, () => {
            try {
                if (networkInterface) {
                    socket.addMembership(address, networkInterface);
                } else {
                    socket.addMembership(address);
                }
                this.log.info(`Listening for SMA Speedwire on ${address}:${port}`);
            } catch (error) {
                this.speedwireConnected = false;
                this.log.warn(`Could not join Speedwire multicast group: ${error.message}`);
                void this.updateConnectionState();
            }
        });
    }

    async publishSpeedwireReading(reading) {
        try {
            for (const [id, value] of Object.entries(reading)) {
                await this.setStateAsync(`speedwire.${id}`, { val: value, ack: true });
            }
            await this.setStateAsync('info.lastUpdate', { val: Date.now(), ack: true });
            await this.updateConnectionState();
        } catch (error) {
            this.log.warn(`Could not publish Speedwire reading: ${error.message}`);
        }
    }

    async checkSpeedwireStatus() {
        const staleAfter = Math.max(this.getPollInterval() * 3, 15000);
        this.speedwireConnected = this.speedwireLastSeen > 0
            && Date.now() - this.speedwireLastSeen <= staleAfter;
        await this.updateConnectionState();
    }

    async updateConnectionState() {
        const connected = this.communication === 'both'
            ? this.modbusConnected && this.speedwireConnected
            : this.communication === 'speedwire'
                ? this.speedwireConnected
                : this.modbusConnected;
        await this.setStateAsync('info.connection', { val: connected, ack: true });
    }

    onUnload(callback) {
        try {
            if (this.modbusTimer) {
                clearInterval(this.modbusTimer);
            }
            if (this.speedwireTimer) {
                clearInterval(this.speedwireTimer);
            }
            if (this.speedwireSocket) {
                this.speedwireSocket.close();
            }
            if (this.modbusClient && this.modbusClient.isOpen) {
                this.modbusClient.close(() => {});
            }
        } catch (error) {
            this.log.error(`Error during adapter shutdown: ${error.message}`);
        } finally {
            callback();
        }
    }
}

if (require.main !== module) {
    module.exports = options => new SmaEnergy(options);
} else {
    new SmaEnergy();
}
