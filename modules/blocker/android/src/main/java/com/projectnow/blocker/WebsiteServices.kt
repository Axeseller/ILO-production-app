package com.projectnow.blocker

import android.content.Context
import org.json.JSONObject

/** Which apps have a website the DNS server can block. The list is shared/dns/services.json. */
class WebsiteServices(json: JSONObject) {
  private val byPackage: Map<String, String> = json.keys().asSequence().flatMap { service ->
    val packages = json.getJSONArray(service)
    (0 until packages.length()).map { packages.getString(it) to service }
  }.toMap()

  /** NextDNS service id, or null when only the app itself can be blocked. */
  operator fun get(packageName: String): String? = byPackage[packageName]

  companion object {
    @Volatile
    private var instance: WebsiteServices? = null

    fun get(context: Context): WebsiteServices = instance ?: synchronized(this) {
      instance ?: context.assets.open("services.json").bufferedReader().use { WebsiteServices(JSONObject(it.readText())) }
        .also { instance = it }
    }
  }
}
