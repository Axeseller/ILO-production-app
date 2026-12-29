import XCTest

@testable import BlockerCore

/// The same cases Android and the cloud answer.
final class PolicyTests: XCTestCase {
  private func ms(_ iso: Any?) -> Int64? {
    (iso as? String).map { Int64(ISO8601DateFormatter().date(from: $0)!.timeIntervalSince1970 * 1000) }
  }

  func testSharedCases() throws {
    var url = URL(fileURLWithPath: #filePath)
    for _ in 0..<5 { url.deleteLastPathComponent() }
    let data = try Data(contentsOf: url.appendingPathComponent("shared/policy-cases.json"))
    let file = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
    let cases = try XCTUnwrap(file["cases"] as? [[String: Any]])
    XCTAssertFalse(cases.isEmpty)

    for item in cases {
      let name = item["name"] as! String
      let expect = item["expect"] as! [String: Any]
      let rules = try JSONDecoder().decode(Rules.self, from: JSONSerialization.data(withJSONObject: item))
      var policy = Policy(
        nowMs: ms(item["now"])!, timeZone: TimeZone(identifier: item["timeZone"] as! String)!,
        inRange: item["inRange"] as! Bool,
        passes: (item["passes"] as! [[String: Any]]).map {
          Pass(packageName: $0["packageName"] as! String, startedAtMs: ms($0["startedAt"])!, endsAtMs: ms($0["endsAt"])!)
        },
        rules: rules,
        opens: (item["opens"] as? [[String: Any]] ?? []).map {
          Open(packageName: $0["packageName"] as! String, atMs: ms($0["at"])!)
        })
      let packageName = item["packageName"] as! String
      let decision = policy.decide(packageName)
      XCTAssertEqual(decision.verdict.rawValue, expect["verdict"] as? String, name)
      XCTAssertEqual(decision.reason.rawValue, expect["reason"] as? String, name)
      XCTAssertEqual(decision.nextChangeAtMs, ms(expect["nextChangeAt"]), name)
      XCTAssertEqual(decision.passEndsAtMs, ms(expect["passEndsAt"]), name)
      XCTAssertEqual(decision.opensLeft, expect["opensLeft"] as? Int, name)
      XCTAssertEqual(
        decision.openMinutes, decision.verdict == .gated ? (expect["openMinutes"] as? Int ?? 15) : nil, name)
      XCTAssertEqual(policy.survivingPasses().map(\.packageName), expect["survivingPasses"] as? [String], name)
      let pass = policy.startPass(packageName)
      XCTAssertEqual(pass != nil, decision.verdict == .gated, name)
      if let pass {
        policy.passes.append(pass)
        XCTAssertEqual(policy.decide(packageName).verdict, .open, name)
      }
    }
  }

  func testRulesKeepNullAndForgetRemovedApps() throws {
    var rules = Rules(
      apps: [AppRule(packageName: "a"), AppRule(packageName: "b")],
      schedules: [Schedule(id: "s", name: "n", days: [1], startMin: 0, endMin: 1, enabled: true, packageName: "a")],
      groups: [AppGroup(id: "g", name: "g", packages: ["a", "b"], mode: "always", limit: Limit(), sharedOpens: true)])
    let json = String(data: try JSONEncoder().encode(rules), encoding: .utf8)!
    XCTAssertTrue(json.contains("\"groupId\":null"))
    rules.remove(["a"])
    XCTAssertEqual(rules.apps.map(\.packageName), ["b"])
    XCTAssertEqual(rules.schedules, [])
    XCTAssertEqual(rules.groups[0].packages, ["b"])
  }
}
