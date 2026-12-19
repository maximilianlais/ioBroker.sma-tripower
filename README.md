# ioBroker.sma-tripower

ioBroker adapter for reading energy and power values from SMA inverters and SMA
energy meters.

## Communication methods

Choose the communication method in the adapter instance settings:

- **Modbus TCP** reads inverter registers over TCP. It publishes AC power, DC
  input power, daily and total yield, grid voltage, and grid frequency.
- **Speedwire UDP** listens for SMA Energy Meter or Sunny Home Manager
  multicast telegrams on `239.12.255.254:9522`. It publishes grid import,
  export, and net power.
- **Both** enables both transports at once. Modbus reads the inverter; Speedwire
  provides the meter's grid power values.

The available values depend on the inverter model and enabled features. SMA
Modbus register support can vary between devices.

## Enable Modbus TCP on the inverter

1. Open the SMA inverter's local web interface in a browser and sign in with an
   account allowed to change device parameters.
2. Open **Device Parameters** (in some firmware versions this is under
   **Configuration**) and find **External Communication** or **Modbus**.
3. Switch **Modbus TCP server** on. On some current SMA System Manager/ennexOS
   devices, the parameter is named `Mb.TcpSrv.IsOn`. This adapter only sends
   read requests; it does not write inverter settings.
4. Note the Modbus unit ID shown by the inverter. SMA devices commonly use unit
   ID `3`; use the value configured on your device.
5. Save/apply the settings. In the ioBroker adapter settings, select **Modbus
   TCP**, enter the inverter's IP address, port `502`, and the same unit ID.
6. Make sure the ioBroker host can reach the inverter on TCP port `502` and that
   the inverter and ioBroker are on a network that permits this traffic.

Menu names and availability vary by SMA model and firmware. If the Modbus
option is missing, check the device's operating manual and firmware, and confirm
that Modbus TCP is supported and enabled for the installer/user account. Keep
Modbus on a trusted local network; it is not an encrypted internet protocol.

## Configure Speedwire

Select **Speedwire UDP** (or **Both**) in the adapter settings. The adapter
listens for SMA Energy Meter/Sunny Home Manager telegrams on UDP port `9522`
and joins multicast group `239.12.255.254`. If the host has multiple network
interfaces, enter the local IPv4 address of the interface connected to the SMA
device. Multicast traffic must be allowed on that network.

## States

| State | Unit | Description |
| --- | --- | --- |
| `info.connection` |  | Connection status for the selected transport(s) |
| `info.lastUpdate` | ms | Timestamp of the latest received reading |
| `modbus.acPower` | W | Total AC output power |
| `modbus.dcPowerA` | W | DC input power, MPPT 1 |
| `modbus.dcPowerB` | W | DC input power, MPPT 2 |
| `modbus.dailyYield` | Wh | Yield today |
| `modbus.totalYield` | Wh | Total yield |
| `modbus.voltageL1` | V | Grid voltage, phase L1 |
| `modbus.gridFrequency` | Hz | Grid frequency |
| `speedwire.importPower` | W | Power drawn from the grid |
| `speedwire.exportPower` | W | Power fed into the grid |
| `speedwire.gridPower` | W | Net grid power; positive is feed-in |

Unavailable or unsupported Modbus registers are not published as zero.

## Install from GitHub

In ioBroker Admin, use **Adapters → Custom Install** and enter:

```text
https://github.com/maximilianlais/ioBroker.sma-tripower
```

Or install with the ioBroker command line:

```sh
iob url https://github.com/maximilianlais/ioBroker.sma-tripower
```

The repository is private; the ioBroker host needs access to it.

The adapter identifier has changed from `sma-energy` to `sma-tripower`.
Existing instances and states are not migrated automatically: create and
configure a new instance and update any references to the old state IDs.

## Development

```sh
npm install
npm test
```
