package com.projectnow.blocker

import org.json.JSONArray
import org.json.JSONObject

/**
 * All the DNS server is told: which services to block and when. Never the app list, the names of
 * schedules, or apps the server cannot block. It has one list of hours for every service, so schedules
 * of a single group or app are left out.
 */
data class DnsReport(
  val services: List<String>,
  val schedules: List<Window>,
  val timeZone: String,
  val inRange: Boolean,
) {
  data class Window(val days: List<Int>, val startMin: Int, val endMin: Int)

  fun toJson(): JSONObject = JSONObject()
    .put("services", JSONArray(services))
    .put(
      "schedules",
      JSONArray().apply {
        schedules.forEach {
          put(JSONObject().put("days", JSONArray(it.days)).put("startMin", it.startMin).put("endMin", it.endMin))
        }
      },
    )
    .put("timeZone", timeZone)
    .put("inRange", inRange)

  companion object {
    fun of(input: EngineInput, websites: Websites) = DnsReport(
      services = input.rules.apps.mapNotNull { websites.service(it.packageName) }.distinct().sorted(),
      schedules = input.rules.schedules.filter { it.enabled && it.groupId == null && it.packageName == null }
       .map { Window(it.days.sorted(), it.startMin, it.endMin) },
      timeZone = input.timeZone,
      inRange = input.inRange,
    )
  }
}
