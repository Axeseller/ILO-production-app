import CoreBluetooth
import Foundation

/// The Bluetooth client on the Focus Device. iOS usually holds the link already, because the device is
/// also a media remote; this attaches to that link. A pending connect has no timeout and iOS wakes or
/// relaunches the app when it completes. Main thread only.
final class FocusLink: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
  private static let service = CBUUID(string: "9b1c0001-6a2e-4f71-8c3d-5e7f0a1b2c3d")
  private static let range = CBUUID(string: "9b1c0002-6a2e-4f71-8c3d-5e7f0a1b2c3d")
  private static let settings = CBUUID(string: "9b1c0003-6a2e-4f71-8c3d-5e7f0a1b2c3d")
  private static let calibrationItem = CBUUID(string: "9b1c0004-6a2e-4f71-8c3d-5e7f0a1b2c3d")
  /// The HID firmware also offers a battery service, another way to find a device iOS holds.
  private static let battery = CBUUID(string: "180F")
  private static let deviceName = "Focus Device"
  private static let restoreId = "com.projectnow.app.focus-device"
  private static let savedKey = "peripheral"

  /// Same names as the Android LinkState.
  private(set) var state = "not_chosen" {
    didSet { if state != oldValue { DebugLog.add("Link: \(state)") } }
  }

  /// Latest news of a calibration started from the app, or nil when none is running on this link.
  private(set) var calibration: CalibrationStep?

  var onReading: (RangeReading?) -> Void = { _ in }
  var onChange: () -> Void = {}

  private var central: CBCentralManager?
  private var peripheral: CBPeripheral?
  private var searchTimer: Timer?

  /// Creating the manager is what asks for the Bluetooth permission.
  func start() {
    guard central == nil else { return }
    DebugLog.add("Bluetooth: starting")
    central = CBCentralManager(
      delegate: self, queue: .main, options: [CBCentralManagerOptionRestoreIdentifierKey: Self.restoreId])
  }

  func stop() {
    searchTimer?.invalidate()
    if let peripheral, central?.state == .poweredOn { central?.cancelPeripheralConnection(peripheral) }
    if central?.state == .poweredOn { central?.stopScan() }
    central?.delegate = nil
    central = nil
    peripheral = nil
    calibration = nil
    state = "not_chosen"
  }

  // MARK: Asking the device

  private func item(_ id: CBUUID) -> CBCharacteristic? {
    guard state == "connected" else { return nil }
    return peripheral?.services?.first { $0.uuid == Self.service }?.characteristics?.first { $0.uuid == id }
  }

  func readRange() {
    if let range = item(Self.range) { peripheral?.readValue(for: range) }
  }

  func setBlockDistance(cm: Int) {
    guard let settings = item(Self.settings), let message = RangeReading.encodeBlock(cm) else { return }
    DebugLog.add("Setting the blocking distance to \(cm) cm")
    peripheral?.writeValue(message, for: settings, type: .withResponse)
  }

  /// "start", "next" or "stop". The device answers with a `calibration` step.
  func calibrate(_ command: String) {
    guard let target = item(Self.calibrationItem), let message = CalibrationStep.encode(command) else { return }
    DebugLog.add("Calibration: \(command)")
    if command != "next" { setCalibration(nil) }
    peripheral?.writeValue(message, for: target, type: .withResponse)
  }

  private func setCalibration(_ next: CalibrationStep?) {
    if next == calibration { return }
    calibration = next
    onChange()
  }

  private func set(_ next: String) {
    state = next
    onChange()
  }

  // MARK: Finding the device

  private func find() {
    guard let central, central.state == .poweredOn else { return }
    if let peripheral {
      if peripheral.state == .connected { return discover(peripheral) }
      return connect(peripheral)
    }
    set("searching")
    if let found = central.retrieveConnectedPeripherals(withServices: [Self.service]).first {
      return adopt(found, "connected to iOS, found by our service")
    }
    if let found = central.retrieveConnectedPeripherals(withServices: [Self.battery])
      .first(where: { $0.name == Self.deviceName }) {
      return adopt(found, "connected to iOS, found by battery service and name")
    }
    if let saved = Shared.defaults.string(forKey: Self.savedKey).flatMap(UUID.init(uuidString:)),
      let found = central.retrievePeripherals(withIdentifiers: [saved]).first {
      return adopt(found, "remembered from last time")
    }
    // Only finds a device that is advertising, and only reliably with the app open.
    if !central.isScanning {
      DebugLog.add("Not among iOS's connected devices; scanning")
      central.scanForPeripherals(withServices: nil)
    }
    searchTimer?.invalidate()
    searchTimer = Timer.scheduledTimer(withTimeInterval: 3, repeats: false) { [weak self] _ in self?.find() }
  }

  private func adopt(_ found: CBPeripheral, _ how: String) {
    DebugLog.add("Focus Device found: \(how)")
    searchTimer?.invalidate()
    if central?.isScanning == true { central?.stopScan() }
    peripheral = found
    found.delegate = self
    connect(found)
  }

  private func connect(_ target: CBPeripheral) {
    set("searching")
    central?.connect(target)
  }

  private func discover(_ target: CBPeripheral) {
    target.discoverServices([Self.service])
  }

  // MARK: CBCentralManagerDelegate

  func centralManager(_ central: CBCentralManager, willRestoreState dict: [String: Any]) {
    let restored = (dict[CBCentralManagerRestoredStatePeripheralsKey] as? [CBPeripheral])?.first
    DebugLog.add("Bluetooth state restored by iOS, \(restored == nil ? "no" : "with a") device")
    peripheral = restored
    restored?.delegate = self
  }

  func centralManagerDidUpdateState(_ central: CBCentralManager) {
    switch central.state {
    case .poweredOn:
      DebugLog.add("Bluetooth on")
      find()
    case .poweredOff, .resetting, .unauthorized, .unsupported:
      // Peripherals from before are no longer valid.
      searchTimer?.invalidate()
      peripheral = nil
      calibration = nil
      set(central.state == .unauthorized ? "no_permission" : "bluetooth_off")
      onReading(nil)
    default:
      break
    }
  }

  func centralManager(
    _ central: CBCentralManager, didDiscover found: CBPeripheral, advertisementData: [String: Any], rssi: NSNumber
  ) {
    let name = advertisementData[CBAdvertisementDataLocalNameKey] as? String ?? found.name
    if name == Self.deviceName { adopt(found, "by scanning") }
  }

  func centralManager(_ central: CBCentralManager, didConnect connected: CBPeripheral) {
    DebugLog.add("Connected, discovering services")
    discover(connected)
  }

  func centralManager(_ central: CBCentralManager, didFailToConnect failed: CBPeripheral, error: Error?) {
    DebugLog.add("Connect failed: \(describe(error)). If pairing was removed, forget the device in Settings and pair again")
    onReading(nil)
    // Search from the start: a remembered device may no longer be the right one.
    peripheral = nil
    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in self?.find() }
  }

  func centralManager(_ central: CBCentralManager, didDisconnectPeripheral lost: CBPeripheral, error: Error?) {
    DebugLog.add("Disconnected: \(describe(error))")
    calibration = nil
    if state == "connected" { set("searching") }
    onReading(nil)
    if lost == peripheral { connect(lost) }
  }

  // MARK: CBPeripheralDelegate

  func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
    guard let service = peripheral.services?.first(where: { $0.uuid == Self.service }) else {
      DebugLog.add("Connected without the range service: \(describe(error)). Old firmware, or iOS remembers old services")
      return set("no_range")
    }
    peripheral.discoverCharacteristics([Self.range, Self.settings, Self.calibrationItem], for: service)
  }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
    guard let range = service.characteristics?.first(where: { $0.uuid == Self.range }) else {
      DebugLog.add("No range characteristic: \(describe(error))")
      return set("no_range")
    }
    if let item = service.characteristics?.first(where: { $0.uuid == Self.calibrationItem }) {
      peripheral.setNotifyValue(true, for: item)
    }
    // Subscribe first, then read: the device may not notice a subscription on a link that stayed up.
    peripheral.setNotifyValue(true, for: range)
    peripheral.readValue(for: range)
  }

  func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor item: CBCharacteristic, error: Error?) {
    if let error {
      DebugLog.add("Subscribing failed: \(describe(error))")
      return
    }
    guard item.uuid == Self.range else { return }
    Shared.defaults.set(peripheral.identifier.uuidString, forKey: Self.savedKey)
    set("connected")
  }

  func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor item: CBCharacteristic, error: Error?) {
    guard error == nil, let value = item.value else {
      DebugLog.add("Reading the range failed: \(describe(error))")
      return
    }
    if item.uuid == Self.calibrationItem {
      guard let next = CalibrationStep(value) else { return DebugLog.add("Calibration message not understood") }
      DebugLog.add("Calibration: \(next.state), step \(next.step), \(next.why)")
      return setCalibration(next.state == "idle" ? nil : next)
    }
    guard let reading = RangeReading(value) else { return DebugLog.add("Range message not understood") }
    onReading(reading)
  }

  func peripheral(_ peripheral: CBPeripheral, didWriteValueFor item: CBCharacteristic, error: Error?) {
    if let error { DebugLog.add("Writing to the device failed: \(describe(error))") }
  }

  func peripheral(_ peripheral: CBPeripheral, didModifyServices invalidatedServices: [CBService]) {
    DebugLog.add("Services changed")
    discover(peripheral)
  }

  private func describe(_ error: Error?) -> String {
    guard let error = error as NSError? else { return "no error" }
    return "\(error.domain) \(error.code) \(error.localizedDescription)"
  }
}
