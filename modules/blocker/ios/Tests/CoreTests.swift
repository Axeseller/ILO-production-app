import XCTest

@testable import BlockerCore

final class RangeReadingTests: XCTestCase {
  private func reading(_ hex: String) -> RangeReading? {
    RangeReading(Data(hex.split(separator: " ").map { UInt8($0, radix: 16)! }))
  }

  // The two examples in PROTOCOL.md.
  func testInRange() {
    let value = reading("01 03 01 7D 00 2C 01")
    XCTAssertEqual(value?.inRange, true)
    XCTAssertEqual(value?.distanceCm, 125)
    XCTAssertEqual(value?.blockCm, 300)
  }

  func testAwayWithoutDistance() {
    let value = reading("01 00 03 FF FF 32 00")
    XCTAssertEqual(value?.inRange, false)
    XCTAssertNil(value?.distanceCm)
    XCTAssertEqual(value?.blockCm, 50)
  }

  func testUnknownVersionAndShortMessagesAreIgnored() {
    XCTAssertNil(reading("02 03 01 7D 00 2C 01"))
    XCTAssertNil(reading("01 03 01 7D 00 2C"))
    XCTAssertNil(reading(""))
  }

  func testDistanceFlagOffOrUnknownValue() {
    XCTAssertNil(reading("01 01 01 7D 00 2C 01")?.distanceCm)
    XCTAssertNil(reading("01 03 01 FF FF 2C 01")?.distanceCm)
  }
}

final class LeaveDelayTests: XCTestCase {
  private let start = Date(timeIntervalSince1970: 1_000_000)
  private func at(_ seconds: TimeInterval) -> Date { start.addingTimeInterval(seconds) }

  func testAwayFromTheStart() {
    var delay = LeaveDelay()
    delay.update(near: false, now: at(0))
    XCTAssertFalse(delay.inRange(now: at(0)))
  }

  func testEnteringCountsAtOnce() {
    var delay = LeaveDelay()
    delay.update(near: true, now: at(0))
    XCTAssertTrue(delay.inRange(now: at(0)))
    XCTAssertNil(delay.remaining(now: at(0)))
  }

  func testLeavingCountsAfterThirtySeconds() {
    var delay = LeaveDelay()
    delay.update(near: true, now: at(0))
    delay.update(near: false, now: at(10))
    XCTAssertTrue(delay.inRange(now: at(39.9)))
    XCTAssertFalse(delay.inRange(now: at(40)))
  }

  func testRepeatedAwayReadingsDoNotRestartTheDelay() {
    var delay = LeaveDelay()
    delay.update(near: true, now: at(0))
    delay.update(near: false, now: at(10))
    delay.update(near: false, now: at(30))
    XCTAssertEqual(delay.remaining(now: at(30)), 10)
  }

  func testComingBackCancelsTheDelay() {
    var delay = LeaveDelay()
    delay.update(near: true, now: at(0))
    delay.update(near: false, now: at(10))
    delay.update(near: true, now: at(20))
    delay.update(near: false, now: at(100))
    XCTAssertEqual(delay.remaining(now: at(100)), 30)
  }

  func testSurvivesBeingSaved() throws {
    var delay = LeaveDelay()
    delay.update(near: true, now: at(0))
    delay.update(near: false, now: at(10))
    let loaded = try JSONDecoder().decode(LeaveDelay.self, from: JSONEncoder().encode(delay))
    XCTAssertEqual(loaded, delay)
  }

  func testMovingTheClockBackDoesNotStretchIt() {
    var delay = LeaveDelay()
    delay.update(near: true, now: at(0))
    delay.update(near: false, now: at(10))
    XCTAssertEqual(delay.remaining(now: at(-3600)), 30)
    delay.update(near: false, now: at(-3600))
    XCTAssertFalse(delay.inRange(now: at(-3570)))
  }
}
