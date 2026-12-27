package com.projectnow.blocker

import com.projectnow.blocker.PolicyJson.objects
import java.io.File
import java.time.OffsetDateTime
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.Parameterized

@RunWith(Parameterized::class)
class PolicyEngineTest(@Suppress("unused") private val name: String, private val case: JSONObject) {
  private val packageName = case.getString("packageName")
  private val expect = case.getJSONObject("expect")
  private val input = EngineInput(
    nowMs = epoch(case.getString("now")),
    timeZone = case.getString("timeZone"),
    inRange = case.getBoolean("inRange"),
    passes = case.getJSONArray("passes").objects().map {
      Pass(it.getString("packageName"), epoch(it.getString("startedAt")), epoch(it.getString("endsAt")))
    },
    rules = PolicyJson.rules(case),
    opens = case.optJSONArray("opens")?.objects().orEmpty().map { Open(it.getString("packageName"), epoch(it.getString("at"))) },
  )

  @Test
  fun decides() {
    val decision = PolicyEngine.decide(input, packageName)
    assertEquals(expect.getString("verdict"), decision.verdict.id)
    assertEquals(expect.getString("reason"), decision.reason.id)
    assertEquals(epochOrNull("nextChangeAt"), decision.nextChangeAtMs)
    assertEquals(epochOrNull("passEndsAt"), decision.passEndsAtMs)
    assertEquals(if (expect.has("opensLeft")) expect.getInt("opensLeft") else null, decision.opensLeft)
    val minutes = if (decision.verdict == AppVerdict.GATED) expect.optInt("openMinutes", 15) else null
    assertEquals(minutes, decision.openMinutes)
  }

  @Test
  fun prunesPasses() {
    val expected = expect.getJSONArray("survivingPasses").let { list -> (0 until list.length()).map(list::getString) }
    assertEquals(expected, PolicyEngine.survivingPasses(input).map { it.packageName })
  }

  @Test
  fun startsAPassOnlyWhenGated() {
    val pass = PolicyEngine.startPass(input, packageName)
    assertEquals(expect.getString("verdict") == "gated", pass != null)
    if (pass != null) {
      assertEquals(expect.optInt("openMinutes", 15) * 60_000L, pass.endsAtMs - pass.startedAtMs)
      val after = input.copy(passes = input.passes + pass)
      assertEquals(AppVerdict.OPEN, PolicyEngine.decide(after, packageName).verdict)
    }
  }

  @Test
  fun jsonRoundTrips() {
    assertEquals(input.rules, PolicyJson.rules(JSONObject(PolicyJson.toJson(input.rules).toString())))
    val passes = PolicyJson.toJson(input.passes).toString()
    assertEquals(input.passes, PolicyJson.passes(JSONArray(passes)))
    assertEquals(input.opens, PolicyJson.opens(JSONArray(PolicyJson.opensToJson(input.opens).toString())))
  }

  private fun epochOrNull(key: String) = if (expect.isNull(key)) null else epoch(expect.getString(key))

  companion object {
    private fun epoch(iso: String) = OffsetDateTime.parse(iso).toInstant().toEpochMilli()

    @JvmStatic
    @Parameterized.Parameters(name = "{0}")
    fun cases(): List<Array<Any>> {
      val file = JSONObject(File(System.getProperty("policyCases")!!).readText())
      return file.getJSONArray("cases").objects().map { arrayOf<Any>(it.getString("name"), it) }
        .also { assertTrue("no policy cases found", it.isNotEmpty()) }
    }
  }
}
