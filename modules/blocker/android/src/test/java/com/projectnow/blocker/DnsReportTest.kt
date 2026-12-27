package com.projectnow.blocker

import java.io.File
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DnsReportTest {
  private val websites = File(System.getProperty("dnsServices")!!).let { folder ->
    Websites(JSONObject(File(folder, "services.json").readText()), JSONObject(File(folder, "domains.json").readText()))
  }

  @Test
  fun `apps map to services, and WhatsApp never does`() {
    assertEquals("instagram", websites.service("com.instagram.android"))
    assertNull(websites.service("com.whatsapp"))
    assertNull(websites.service("com.whatsapp.w4b"))
  }

  @Test
  fun `websites belong to their apps`() {
    assertEquals(listOf("com.twitter.android", "com.twitter.android.lite"), websites.packages("mobile.x.com"))
    assertEquals(websites.packages("youtu.be"), websites.packages("m.youtube.com"))
    listOf("netflix.com.example.org", "notyoutube.com", "web.whatsapp.com", "com").forEach {
      assertEquals(it, emptyList<String>(), websites.packages(it))
    }
  }

  @Test
  fun `tells the server nothing it does not need`() {
    val rules = Rules(
      apps = listOf("com.instagram.lite", "com.instagram.android", "com.private.diary", "com.discord")
        .map { AppRule(it, BlockMode.NEAR) },
      schedules = listOf(
        Schedule("a", "Therapy", setOf(5, 1), 60, 120, enabled = true),
        Schedule("b", "Off", setOf(2), 0, 60, enabled = false),
        Schedule("c", "One group", setOf(3), 0, 60, enabled = true, groupId = "social"),
        Schedule("d", "One app", setOf(4), 0, 60, enabled = true, packageName = "com.discord"),
      ),
    )
    val pass = Pass("com.discord", 0, 1)
    val report = DnsReport.of(EngineInput(0, "America/Mexico_City", true, listOf(pass), rules), websites)
    val expected = JSONObject(
      """{"services":["discord","instagram"],"schedules":[{"days":[1,5],"startMin":60,"endMin":120}],
        "timeZone":"America/Mexico_City","inRange":true}""",
    )
    assertEquals(expected.toString(), JSONObject(report.toJson().toString()).toString())
  }
}
