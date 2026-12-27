package com.projectnow.blocker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SiteTrackerTest {
  private val bar = Bar(2000, 2100)
  private val page = BarReading.Page("youtube.com", bar)

  @Test
  fun `finds the host in what browsers show`() {
    mapOf(
      "youtube.com" to "youtube.com",
      "https://www.YouTube.com/watch?v=1" to "www.youtube.com",
      "m.youtube.com:443/a" to "m.youtube.com",
      "example.com/path. Search or enter address" to "example.com",
      "example.com. Buscar o ingresar dirección" to "example.com",
      "https://youtube.com@evil.example/" to "evil.example",
    ).forEach { (shown, host) -> assertEquals(shown, host, SiteTracker.host(shown)) }
    listOf(null, "", "Search or enter address", "youtube", "about:blank", "chrome://version", "how to use youtube.com")
      .forEach { assertNull("$it", SiteTracker.host(it)) }
  }

  @Test
  fun `typing and the tab switcher are never covered`() {
    val tracker = SiteTracker()
    tracker.update(page, covered = false)
    assertEquals("youtube.com", tracker.host)
    tracker.update(BarReading.Typing, covered = true)
    assertNull(tracker.host)
    tracker.update(page, covered = false)
    tracker.update(BarReading.NoBar, covered = true)
    assertNull(tracker.host)
  }

  @Test
  fun `a full screen video still counts as its website, also once covered`() {
    val tracker = SiteTracker()
    tracker.update(page, covered = false)
    tracker.update(BarReading.NoBar, covered = false)
    tracker.update(BarReading.NoBar, covered = true)
    assertEquals("youtube.com", tracker.host)
    assertEquals(bar, tracker.bar)
  }

  @Test
  fun `a new tab is no website`() {
    val tracker = SiteTracker()
    tracker.update(page, covered = true)
    tracker.update(BarReading.Page(null, bar), covered = true)
    assertNull(tracker.host)
  }
}
