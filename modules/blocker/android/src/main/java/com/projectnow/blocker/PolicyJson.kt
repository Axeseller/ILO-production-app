package com.projectnow.blocker

import org.json.JSONArray
import org.json.JSONObject

/** The one JSON codec for rules and passes: storage, the JS bridge and the shared policy cases. */
object PolicyJson {
  fun rules(json: JSONObject) = Rules(
    apps = json.getJSONArray("apps").objects().map { app ->
      AppRule(
        packageName = app.getString("packageName"),
        mode = app.getString("mode").let { id -> BlockMode.entries.first { it.id == id } },
      )
    },
    schedules = json.getJSONArray("schedules").objects().map { schedule ->
      val days = schedule.getJSONArray("days")
      Schedule(
        id = schedule.getString("id"),
        name = schedule.getString("name"),
        days = (0 until days.length()).map(days::getInt).toSet(),
        startMin = schedule.getInt("startMin"),
        endMin = schedule.getInt("endMin"),
        enabled = schedule.getBoolean("enabled"),
      )
    },
  )

  fun toJson(rules: Rules): JSONObject = JSONObject()
    .put("apps", array(rules.apps) { JSONObject().put("packageName", it.packageName).put("mode", it.mode.id) })
    .put(
      "schedules",
      array(rules.schedules) {
        JSONObject()
          .put("id", it.id)
          .put("name", it.name)
          .put("days", JSONArray(it.days.sorted()))
          .put("startMin", it.startMin)
          .put("endMin", it.endMin)
          .put("enabled", it.enabled)
      },
    )

  fun passes(json: JSONArray): List<Pass> = json.objects().map {
    Pass(it.getString("packageName"), it.getLong("startedAtMs"), it.getLong("endsAtMs"))
  }

  fun toJson(passes: List<Pass>): JSONArray = array(passes) {
    JSONObject().put("packageName", it.packageName).put("startedAtMs", it.startedAtMs).put("endsAtMs", it.endsAtMs)
  }

  fun JSONArray.objects(): List<JSONObject> = (0 until length()).map(::getJSONObject)

  private fun <T> array(items: List<T>, encode: (T) -> JSONObject) =
    JSONArray().apply { items.forEach { put(encode(it)) } }
}
