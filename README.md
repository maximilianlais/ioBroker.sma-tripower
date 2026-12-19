# ioBroker.sma-tripower

[Deutsch](#deutsch) | [English](#english)

## Deutsch

ioBroker-Adapter zum Auslesen von Energie- und Leistungswerten von SMA-Wechselrichtern
und SMA-Energiezählern.

### Kommunikationsverfahren

Das Kommunikationsverfahren wird in den Einstellungen der Adapterinstanz gewählt:

- **Modbus TCP** liest Wechselrichterregister über TCP aus und stellt
  AC-Leistung, DC-Eingangsleistung, Tages- und Gesamtertrag, Netzspannung und
  Netzfrequenz bereit.
- **Speedwire UDP** empfängt Multicast-Telegramme eines SMA Energy Meter oder
  Sunny Home Manager über `239.12.255.254:9522` und stellt Netzbezug,
  Netzeinspeisung und die resultierende Netzleistung bereit.
- **Beides** aktiviert beide Verfahren gleichzeitig. Modbus liest den
  Wechselrichter aus; Speedwire liefert die Netzleistungswerte des Zählers.

Die verfügbaren Werte hängen vom Wechselrichtermodell und den aktivierten
Funktionen ab. Die unterstützten SMA-Modbusregister können je nach Gerät variieren.
Das Standardprofil fragt gemeinsame Messwerte vieler Sunny-Tripower-Modelle ab.
Für STP 5.0/6.0/8.0/10.0-3SE-40 mit Firmware ab 3.01.09.R kann zusätzlich
das Profil **Sunny Tripower Smart Energy** gewählt werden; es ergänzt Batterie-
Messwerte. Das Profil garantiert nicht, dass jeder Wert auf jedem Gerät verfügbar
ist. Weitere Modelle können durch zusätzliche Registerprofile ergänzt werden.
Die Registerdefinitionen orientieren sich an der
[SMA-Parameterliste für STPxx-3SE-40](https://files.sma.de/downloads/PARAMETER-HTML_STPxx-3SE-40_30109R_V11.zip)
und dem [Modbus-Profil der STP-TL-20-Baureihe](https://manuals.plus/m/9b229276195e511c787a62d2aa320b7212ecf63b8d0d149519f69631bb19c587).

### Modbus TCP am Wechselrichter aktivieren

1. Die lokale Weboberfläche des SMA-Wechselrichters im Browser öffnen und sich
   mit einem Konto anmelden, das Geräteparameter ändern darf.
2. **Geräteparameter** öffnen (je nach Firmware unter **Konfiguration**) und
   **Externe Kommunikation** oder **Modbus** suchen.
3. Den **Modbus-TCP-Server** einschalten. Bei manchen aktuellen SMA System
   Manager-/ennexOS-Geräten heißt der Parameter `Mb.TcpSrv.IsOn`. Der Adapter
   sendet ausschließlich Leseanfragen und ändert keine Wechselrichtereinstellungen.
4. Die am Wechselrichter angezeigte Modbus-Unit-ID notieren. SMA-Geräte verwenden
   häufig die Unit-ID `3`; maßgeblich ist der am Gerät eingestellte Wert.
5. Einstellungen speichern bzw. übernehmen. In den ioBroker-Adaptereinstellungen
   **Modbus TCP** wählen und die IP-Adresse des Wechselrichters, Port `502` und
   dieselbe Unit-ID eintragen.
6. Sicherstellen, dass der ioBroker-Host den Wechselrichter über TCP-Port `502`
   erreichen kann und das Netzwerk diese Verbindung erlaubt.

Menübezeichnungen und Verfügbarkeit hängen von SMA-Modell und Firmware ab. Wenn
die Modbus-Option fehlt, im Gerätehandbuch und anhand der Firmware prüfen, ob
Modbus TCP unterstützt wird und für das Installateur-/Benutzerkonto aktiviert
ist. Modbus nur in einem vertrauenswürdigen lokalen Netzwerk verwenden; das
Protokoll ist nicht für die verschlüsselte Kommunikation über das Internet gedacht.

### Speedwire konfigurieren

In den Adaptereinstellungen **Speedwire UDP** oder **Beides** wählen. Der Adapter
empfängt Telegramme des SMA Energy Meter/Sunny Home Manager über UDP-Port `9522`
und tritt der Multicast-Gruppe `239.12.255.254` bei. Bei mehreren
Netzwerkschnittstellen die lokale IPv4-Adresse der Schnittstelle eintragen, die
mit dem SMA-Gerät verbunden ist. Das Netzwerk muss Multicast-Verkehr zulassen.

### Datenpunkte

| Datenpunkt | Einheit | Beschreibung |
| --- | --- | --- |
| `info.connection` |  | Verbindungsstatus der gewählten Verfahren |
| `info.lastUpdate` | ms | Zeitstempel des zuletzt empfangenen Messwerts |
| `modbus.acPower` | W | Gesamte AC-Ausgangsleistung |
| `modbus.dcPowerA` | W | DC-Eingangsleistung, MPPT 1 |
| `modbus.dcPowerB` | W | DC-Eingangsleistung, MPPT 2 |
| `modbus.dcCurrentA/B`, `modbus.dcVoltageA/B` | A, V | DC-Strom und -Spannung je MPPT |
| `modbus.acPowerL1/L2/L3` | W | AC-Wirkleistung je Phase |
| `modbus.dailyYield` | Wh | Tagesertrag |
| `modbus.totalYield` | Wh | Gesamtertrag |
| `modbus.voltageL1/L2/L3` | V | Netzspannung je Phase |
| `modbus.voltageL1L2/L2L3/L3L1` | V | Spannung zwischen den Phasen |
| `modbus.gridCurrent`, `modbus.currentL1/L2/L3` | A | Gesamter Netzstrom und Netzstrom je Phase |
| `modbus.gridFrequency` | Hz | Netzfrequenz |
| `modbus.reactivePowerL1/L2/L3` | var | Blindleistung je Phase |
| `modbus.deviceStatus` |  | Gerätezustand als SMA-Statuscode |
| `modbus.batterySoc`, `modbus.batteryVoltage`, `modbus.batteryCurrent`, `modbus.batteryTemperature` | %, V, A, °C | Batteriewerte (Smart-Energy-Profil) |
| `modbus.batteryStatus`, `modbus.batteryOperatingStatus` |  | Batteriezustände als SMA-Statuscodes (Smart-Energy-Profil) |
| `speedwire.importPower` | W | Netzbezug |
| `speedwire.exportPower` | W | Netzeinspeisung |
| `speedwire.gridPower` | W | Resultierende Netzleistung; positiv bedeutet Einspeisung |

Nicht verfügbare oder nicht unterstützte Modbusregister werden nicht als null veröffentlicht.
Zuvor empfangene Werte bleiben dabei bestehen; `info.lastUpdate` bezeichnet den
letzten empfangenen Wert, nicht die Aktualität jedes einzelnen Datenpunkts.
Unveränderte Registerfehler werden nicht bei jedem Abfrageintervall erneut
protokolliert; nach einer erneuten Verbindung oder Änderung werden sie gemeldet.
Meldet das Gerät weiterhin `Illegal data address`, IP-Adresse und Unit-ID prüfen
und die Registerunterstützung für das konkrete Modell und dessen Firmware im
SMA-Modbusprofil nachsehen.

### Installation von GitHub

In ioBroker Admin unter **Adapter → Eigene Installation** die folgende URL eingeben:

```text
https://github.com/maximilianlais/ioBroker.sma-tripower
```

Alternativ über die ioBroker-Kommandozeile installieren:

```sh
iob url https://github.com/maximilianlais/ioBroker.sma-tripower
```

Das Repository ist privat; der ioBroker-Host benötigt Zugriff darauf.

Die Adapterkennung wurde von `sma-energy` in `sma-tripower` geändert. Bestehende
Instanzen und Datenpunkte werden nicht automatisch migriert: Eine neue Instanz
anlegen und konfigurieren sowie Verweise auf die alten Datenpunkt-IDs anpassen.

### Entwicklung

```sh
npm install
npm test
```

## English

ioBroker adapter for reading energy and power values from SMA inverters and SMA
energy meters.

### Communication methods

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
The default profile polls measurements common to many Sunny Tripower models.
For STP 5.0/6.0/8.0/10.0-3SE-40 with firmware 3.01.09.R or later, select the
**Sunny Tripower Smart Energy** profile to add battery readings. Not every value
is available on every device. Further models can be added as register profiles.
Definitions follow the [SMA STPxx-3SE-40 parameter list](https://files.sma.de/downloads/PARAMETER-HTML_STPxx-3SE-40_30109R_V11.zip)
and the [STP-TL-20 Modbus profile](https://manuals.plus/m/9b229276195e511c787a62d2aa320b7212ecf63b8d0d149519f69631bb19c587).

### Enable Modbus TCP on the inverter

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

### Configure Speedwire

Select **Speedwire UDP** (or **Both**) in the adapter settings. The adapter
listens for SMA Energy Meter/Sunny Home Manager telegrams on UDP port `9522`
and joins multicast group `239.12.255.254`. If the host has multiple network
interfaces, enter the local IPv4 address of the interface connected to the SMA
device. Multicast traffic must be allowed on that network.

### States

| State | Unit | Description |
| --- | --- | --- |
| `info.connection` |  | Connection status for the selected transport(s) |
| `info.lastUpdate` | ms | Timestamp of the latest received reading |
| `modbus.acPower` | W | Total AC output power |
| `modbus.dcPowerA` | W | DC input power, MPPT 1 |
| `modbus.dcPowerB` | W | DC input power, MPPT 2 |
| `modbus.dcCurrentA/B`, `modbus.dcVoltageA/B` | A, V | DC current and voltage per MPPT |
| `modbus.acPowerL1/L2/L3` | W | AC active power per phase |
| `modbus.dailyYield` | Wh | Yield today |
| `modbus.totalYield` | Wh | Total yield |
| `modbus.voltageL1/L2/L3` | V | Grid voltage per phase |
| `modbus.voltageL1L2/L2L3/L3L1` | V | Voltage between phases |
| `modbus.gridCurrent`, `modbus.currentL1/L2/L3` | A | Total grid current and current per phase |
| `modbus.gridFrequency` | Hz | Grid frequency |
| `modbus.reactivePowerL1/L2/L3` | var | Reactive power per phase |
| `modbus.deviceStatus` |  | Device condition as an SMA status code |
| `modbus.batterySoc`, `modbus.batteryVoltage`, `modbus.batteryCurrent`, `modbus.batteryTemperature` | %, V, A, °C | Battery readings (Smart Energy profile) |
| `modbus.batteryStatus`, `modbus.batteryOperatingStatus` |  | Battery conditions as SMA status codes (Smart Energy profile) |
| `speedwire.importPower` | W | Power drawn from the grid |
| `speedwire.exportPower` | W | Power fed into the grid |
| `speedwire.gridPower` | W | Net grid power; positive is feed-in |

Unavailable or unsupported Modbus registers are not published as zero.
Previously received values remain in place; `info.lastUpdate` is the time of
the latest received value, not the freshness of every individual state.
Unchanged register errors are not logged on every poll; they are reported again
after a reconnect or when the failures change.
If the device still reports `Illegal data address`, check the IP address and
unit ID, and consult the SMA Modbus profile for register support for the specific
model and firmware.

### Install from GitHub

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

### Development

```sh
npm install
npm test
```
