package com.projectnow.blocker

import android.content.Context
import java.util.concurrent.CopyOnWriteArraySet
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** Everything enforcement needs to survive a restart. The UI writes here; the service reads. */
class RulesStore private constructor(context: Context) {
  private val prefs = context.getSharedPreferences("blocker", Context.MODE_PRIVATE)
  private val listeners = CopyOnWriteArraySet<() -> Unit>()

  init {
    // Before the reads below, so their errors can be logged.
    DebugLog.enabled = prefs.getBoolean("logging", false)
  }

  @Volatile
  var rules: Rules = read("rules", Rules()) { PolicyJson.rules(JSONObject(it)) }
    private set

  @Volatile
  var passes: List<Pass> = read("passes", emptyList()) { PolicyJson.passes(JSONArray(it)) }
    private set

  /** Today's opens, for the daily limits. */
  @Volatile
  var opens: List<Open> = read("opens", emptyList()) { PolicyJson.opens(JSONArray(it)) }
    private set

  /** Bluetooth address of the chosen Focus Device. */
  @Volatile
  var deviceAddress: String? = prefs.getString("deviceAddress", null)
    private set

  /** Test switch: count as near whatever the Focus Device says. */
  @Volatile
  var pretendNear: Boolean = prefs.getBoolean("pretendNear", false)
    private set

  /** "en" or "es". Null follows the phone. */
  @Volatile
  var language: String? = prefs.getString("language", null)
    private set

  @Volatile
  var setupDone: Boolean = prefs.getBoolean("setupDone", false)
    private set

  /** The DNS server that blocks websites. Null unless the person connected one. */
  @Volatile
  var dns: DnsConnection? = prefs.getString("dnsToken", null)?.let { token ->
    DnsConnection(prefs.getString("dnsServer", null)!!, token, prefs.getString("dnsHostname", null)!!)
  }
    private set

  fun setDns(next: DnsConnection?) {
    dns = next
    prefs.edit()
      .putString("dnsServer", next?.server)
      .putString("dnsToken", next?.token)
      .putString("dnsHostname", next?.hostname)
      .apply()
    notifyChanged()
  }

  fun setLanguage(next: String) {
    language = next
    prefs.edit().putString("language", next).apply()
  }

  fun setSetupDone() {
    setupDone = true
    prefs.edit().putBoolean("setupDone", true).apply()
  }

  fun setRules(next: Rules) {
    rules = next
    prefs.edit().putString("rules", PolicyJson.toJson(next).toString()).apply()
    notifyChanged()
  }

  fun setDeviceAddress(next: String?) {
    deviceAddress = next
    prefs.edit().putString("deviceAddress", next).apply()
    notifyChanged()
  }

  fun setPretendNear(next: Boolean) {
    pretendNear = next
    prefs.edit().putBoolean("pretendNear", next).apply()
    notifyChanged()
  }

  fun setLogging(next: Boolean) {
    prefs.edit().putBoolean("logging", next).apply()
    DebugLog.enabled = next
    if (next) DebugLog.add("Log on")
  }

  /** Service only: it re-evaluates by itself, so listeners are not told. */
  fun savePasses(next: List<Pass>) {
    if (next == passes) return
    passes = next
    prefs.edit().putString("passes", PolicyJson.toJson(next).toString()).apply()
  }

  /** Service only, like [savePasses]. */
  fun saveOpens(next: List<Open>) {
    if (next == opens) return
    opens = next
    prefs.edit().putString("opens", PolicyJson.opensToJson(next).toString()).apply()
  }

  /** Called on whichever thread made the change. */
  fun addListener(listener: () -> Unit) = listeners.add(listener)

  fun removeListener(listener: () -> Unit) = listeners.remove(listener)

  private fun notifyChanged() = listeners.forEach { it() }

  private fun <T> read(key: String, fallback: T, decode: (String) -> T): T {
    val stored = prefs.getString(key, null) ?: return fallback
    return try {
      decode(stored)
    } catch (error: JSONException) {
      DebugLog.add("Stored $key could not be read", error)
      fallback
    } catch (error: NoSuchElementException) {
      DebugLog.add("Stored $key has an unknown value", error)
      fallback
    }
  }

  companion object {
    @Volatile
    private var instance: RulesStore? = null

    fun get(context: Context): RulesStore = instance ?: synchronized(this) {
      instance ?: RulesStore(context.applicationContext).also { instance = it }
    }
  }
}
