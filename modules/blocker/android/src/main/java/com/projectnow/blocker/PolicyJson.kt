package com.projectnow.blocker

import org.json.JSONArray
import org.json.JSONObject

/** The one JSON codec for rules, passes and opens: storage, the JS bridge and the shared policy cases. */
object PolicyJson {
  /** Fields added after the first release are optional, so rules stored by an older app still load. */
  fun rules(json: JSONObject) = Rules(
    apps = json.getJSONArray("apps").objects().map { app ->
      AppRule(
        packageName = app.getString("packageName"),
        mode = mode(app),
        limit = limit(app),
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
        groupId = schedule.stringOrNull("groupId"),
        packageName = schedule.stringOrNull("packageName"),
      )
    },
    groups = json.optJSONArray("groups")?.objects().orEmpty().map { group ->
      val packages = group.getJSONArray("packages")
      AppGroup(
        id = group.getString("id"),
        name = group.getString("name"),
        packages = (0 until packages.length()).map(packages::getString).toSet(),
        mode = mode(group),
        limit = limit(group),
        sharedOpens = group.getBoolean("sharedOpens"),
      )
    },
    groupsEnabled = json.optBoolean("groupsEnabled", true),
  )

  fun toJson(rules: Rules): JSONObject = JSONObject()
    .put("apps", array(rules.apps) {
      JSONObject().put("packageName", it.packageName).put("mode", it.mode.id).put("limit", toJson(it.limit))
    })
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
          .put("groupId", it.groupId ?: JSONObject.NULL)
          .put("packageName", it.packageName ?: JSONObject.NULL)
      },
    )
    .put(
      "groups",
      array(rules.groups) {
        JSONObject()
          .put("id", it.id)
          .put("name", it.name)
          .put("packages", JSONArray(it.packages.toList()))
          .put("mode", it.mode.id)
          .put("limit", toJson(it.limit))
          .put("sharedOpens", it.sharedOpens)
      },
    )
    .put("groupsEnabled", rules.groupsEnabled)

  fun passes(json: JSONArray): List<Pass> = json.objects().map {
    Pass(it.getString("packageName"), it.getLong("startedAtMs"), it.getLong("endsAtMs"))
  }

  fun toJson(passes: List<Pass>): JSONArray = array(passes) {
    JSONObject().put("packageName", it.packageName).put("startedAtMs", it.startedAtMs).put("endsAtMs", it.endsAtMs)
  }

  fun opens(json: JSONArray): List<Open> = json.objects().map { Open(it.getString("packageName"), it.getLong("atMs")) }

  /** Not another toJson: on the JVM it could not be told apart from the one for passes. */
  fun opensToJson(opens: List<Open>): JSONArray = array(opens) {
    JSONObject().put("packageName", it.packageName).put("atMs", it.atMs)
  }

  private fun mode(json: JSONObject) = json.getString("mode").let { id -> BlockMode.entries.first { it.id == id } }

  private fun limit(json: JSONObject): Limit {
    val limit = json.optJSONObject("limit") ?: return Limit()
    // An earlier version could store null, for no limit.
    val opensPerDay = if (limit.isNull("opensPerDay")) Limit().opensPerDay else limit.getInt("opensPerDay")
    return Limit(opensPerDay, limit.getInt("minutes"))
  }

  private fun toJson(limit: Limit) =
    JSONObject().put("opensPerDay", limit.opensPerDay).put("minutes", limit.minutes)

  private fun JSONObject.stringOrNull(key: String) = if (isNull(key)) null else getString(key)

  fun JSONArray.objects(): List<JSONObject> = (0 until length()).map(::getJSONObject)

  private fun <T> array(items: List<T>, encode: (T) -> JSONObject) =
    JSONArray().apply { items.forEach { put(encode(it)) } }
}
