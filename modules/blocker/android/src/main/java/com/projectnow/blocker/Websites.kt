package com.projectnow.blocker

import android.content.Context
import org.json.JSONObject

/** Which website belongs to which app. The lists are shared/dns/services.json and domains.json. */
class Websites(services: JSONObject, domains: JSONObject) {
  private val packagesByService = services.lists()
  private val serviceByPackage = packagesByService.flatMap { (service, packages) -> packages.map { it to service } }.toMap()
  private val serviceByDomain = domains.lists().flatMap { (service, names) -> names.map { it to service } }.toMap()

  /** NextDNS service id, or null when only the app itself can be blocked. */
  fun service(packageName: String): String? = serviceByPackage[packageName]

  /** The apps whose website this host is: "m.youtube.com" belongs to every YouTube app. */
  fun packages(host: String): List<String> {
    var name = host
    while (true) {
      serviceByDomain[name]?.let { return packagesByService.getValue(it) }
      name = name.substringAfter('.', "").ifEmpty { return emptyList() }
    }
  }

  companion object {
    @Volatile
    private var instance: Websites? = null

    fun get(context: Context): Websites = instance ?: synchronized(this) {
      instance ?: Websites(read(context, "services.json"), read(context, "domains.json")).also { instance = it }
    }

    private fun read(context: Context, name: String) =
      JSONObject(context.assets.open(name).bufferedReader().use { it.readText() })

    private fun JSONObject.lists(): Map<String, List<String>> = keys().asSequence().associateWith { key ->
      val list = getJSONArray(key)
      (0 until list.length()).map(list::getString)
    }
  }
}
