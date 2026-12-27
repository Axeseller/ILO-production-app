package com.projectnow.blocker

/** Vertical extent of a browser's toolbar on screen, in pixels. */
data class Bar(val top: Int, val bottom: Int)

/** One look at a browser. */
sealed interface BarReading {
  /** A page is open. [host] is null for a new tab or anything that is not a website. */
  data class Page(val host: String?, val bar: Bar) : BarReading

  /** An address is being typed; the page is not in use. */
  data object Typing : BarReading

  /** No address bar: the tab switcher, a menu, or a video in full screen. */
  data object NoBar : BarReading
}

/** Which website is in front, from successive looks. No Android here, so it can be tested. */
class SiteTracker {
  var host: String? = null
    private set

  /**
   * Stays uncovered, so another address or tab is always in reach. Kept while the toolbar is hidden:
   * if it were covered too, Android would report it as not visible and it could never be found again.
   */
  var bar: Bar? = null
    private set

  private var barOnScreen = false

  /** [covered]: the block screen is over the page right now. */
  fun update(reading: BarReading, covered: Boolean) {
    when (reading) {
      is BarReading.Page -> set(reading.host, reading.bar)
      BarReading.Typing -> set(null, null)
      // Next to the block screen only the toolbar can be used, so this is its menu or tab switcher.
      // Without it, the page may just have gone full screen: still the same website.
      BarReading.NoBar -> if (covered && barOnScreen) set(null, null) else barOnScreen = false
    }
  }

  fun clear() = set(null, null)

  private fun set(host: String?, bar: Bar?) {
    this.host = host
    this.bar = bar
    barOnScreen = bar != null
  }

  companion object {
    private val HOST = Regex("""^(?:https?://)?(?:[^/\s@]*@)?([\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)\.?(?=[/:?#\s]|$)""", RegexOption.IGNORE_CASE)

    /** Browsers shorten what they show, and Firefox adds a hint after it: "example.com/a. Search or enter address". */
    fun host(shown: String?): String? = shown?.trim()?.let(HOST::find)?.groupValues?.get(1)?.lowercase()
  }
}
