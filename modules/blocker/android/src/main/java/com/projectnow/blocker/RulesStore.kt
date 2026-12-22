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

  @Volatile
  var rules: Rules = read("rules", Rules()) { PolicyJson.rules(JSONObject(it)) }
    private set

  @Volatile
  var passes: List<Pass> = read("passes", emptyList()) { PolicyJson.passes(JSONArray(it)) }
    private set

  /** Debug override for the Focus Device. Null follows the hardware. */
  @Volatile
  var debugInRange: Boolean? = if (prefs.contains("debugInRange")) prefs.getBoolean("debugInRange", false) else null
    private set

  fun setRules(next: Rules) {
    rules = next
    prefs.edit().putString("rules", PolicyJson.toJson(next).toString()).apply()
    notifyChanged()
  }

  fun setDebugInRange(next: Boolean?) {
    debugInRange = next
    prefs.edit().apply { if (next == null) remove("debugInRange") else putBoolean("debugInRange", next) }.apply()
    notifyChanged()
  }

  /** Service only: it re-evaluates by itself, so listeners are not told. */
  fun savePasses(next: List<Pass>) {
    if (next == passes) return
    passes = next
    prefs.edit().putString("passes", PolicyJson.toJson(next).toString()).apply()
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
