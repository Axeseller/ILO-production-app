package com.projectnow.blocker

import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONException
import org.json.JSONObject

/** Where to report, and the DNS name that has to be entered in Android's Private DNS setting. */
data class DnsConnection(val server: String, val token: String, val hostname: String)

/** Calls to our DNS server (cloud/). They block: never call them on the main thread. */
object DnsServer {
  private const val TIMEOUT_MS = 15_000

  enum class Outcome { IN_SYNC, OUT_OF_SYNC, UNREACHABLE, REJECTED }

  sealed interface Connected {
    data class Ok(val connection: DnsConnection) : Connected
    data class Failed(val reason: String) : Connected
  }

  fun connect(server: String, code: String): Connected = try {
    val (status, body) = request(server, "POST", "/v1/connect", null, JSONObject().put("code", code))
    when (status) {
      200 -> Connected.Ok(DnsConnection(server, body.getString("token"), body.getString("dnsHostname")))
      403 -> Connected.Failed("wrong_code")
      429 -> Connected.Failed("too_many")
      else -> Connected.Failed("unreachable")
    }
  } catch (error: IOException) {
    failed("connect", error)
  } catch (error: JSONException) {
    failed("connect", error)
  }

  fun report(connection: DnsConnection, report: DnsReport) = send(connection, "PUT", report.toJson())

  /** Lifts the block. The phone must stay connected unless this is IN_SYNC or REJECTED. */
  fun disconnect(connection: DnsConnection) = send(connection, "DELETE", null)

  private fun send(connection: DnsConnection, method: String, body: JSONObject?): Outcome = try {
    val (status, answer) = request(connection.server, method, "/v1/state", connection.token, body)
    when {
      status == 401 -> Outcome.REJECTED
      status == 200 && answer.optBoolean("inSync") -> Outcome.IN_SYNC
      else -> {
        DebugLog.add("DNS server answered $status")
        Outcome.OUT_OF_SYNC
      }
    }
  } catch (error: IOException) {
    DebugLog.add("DNS server not reached", error)
    Outcome.UNREACHABLE
  } catch (error: JSONException) {
    DebugLog.add("DNS server not understood", error)
    Outcome.UNREACHABLE
  }

  private fun failed(what: String, error: Exception): Connected {
    DebugLog.add("DNS server: $what failed", error)
    return Connected.Failed("unreachable")
  }

  private fun request(server: String, method: String, path: String, token: String?, body: JSONObject?): Pair<Int, JSONObject> {
    val http = URL(server + path).openConnection() as HttpURLConnection
    try {
      http.requestMethod = method
      http.connectTimeout = TIMEOUT_MS
      http.readTimeout = TIMEOUT_MS
      http.instanceFollowRedirects = false
      if (token != null) http.setRequestProperty("Authorization", "Bearer $token")
      if (body != null) {
        val bytes = body.toString().toByteArray()
        http.doOutput = true
        http.setRequestProperty("Content-Type", "application/json")
        http.setFixedLengthStreamingMode(bytes.size)
        http.outputStream.use { it.write(bytes) }
      }
      val status = http.responseCode
      val text = (if (status < 400) http.inputStream else http.errorStream)?.bufferedReader()?.use { it.readText() }
      return status to if (status == 200) JSONObject(text.orEmpty()) else JSONObject()
    } finally {
      http.disconnect()
    }
  }
}
