package com.projectnow.blocker

import android.content.Context
import android.net.ConnectivityManager
import android.net.LinkProperties
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Handler
import android.os.SystemClock
import java.util.concurrent.Executors

/** Whether Android sends its DNS questions to our NextDNS profile. */
enum class PrivateDns(val id: String) { OFF("off"), OTHER("other"), OURS("ours") }

/**
 * Keeps the DNS server informed. A second, slower layer: the block screen never waits for it, and
 * without a connection to the server nothing here runs. Main thread only.
 */
class DnsSync(context: Context, private val handler: Handler, private val store: RulesStore, private val onChange: () -> Unit) {
  /** [vpn]: this app's traffic goes through a VPN, where Private DNS often does not work. */
  data class Status(val inSync: Boolean, val privateDns: PrivateDns, val vpn: Boolean)

  /** Null while not connected to a server. */
  val status: Status?
    get() = store.dns?.let { Status(inSync, privateDns(it), vpn) }

  private val connectivity = context.getSystemService(ConnectivityManager::class.java)
  private val network = Executors.newSingleThreadExecutor()
  private var links: LinkProperties? = null
  private var vpn = false
  private var wanted: DnsReport? = null
  private var sent: DnsReport? = null
  private var sentTo: DnsConnection? = null
  private var sentAtMs = 0L
  private var inSync = false
  private var busy = false
  private var retryDelayMs = FIRST_RETRY_MS
  private var retryPending = false
  private var stopped = false

  private val tick = Runnable {
    retryPending = false
    pump()
  }

  private val callback = object : ConnectivityManager.NetworkCallback() {
    override fun onAvailable(network: Network) {
      handler.post { if (!inSync) sendSoon() }
    }

    override fun onLinkPropertiesChanged(network: Network, properties: LinkProperties) {
      handler.post {
        links = properties
        if (!stopped) onChange()
      }
    }

    override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) {
      val next = capabilities.hasTransport(NetworkCapabilities.TRANSPORT_VPN)
      handler.post {
        // Also called for every change in signal strength.
        if (stopped || next == vpn) return@post
        vpn = next
        if (!inSync) sendSoon()
        onChange()
      }
    }

    override fun onLost(network: Network) {
      handler.post {
        links = null
        vpn = false
        if (!stopped) onChange()
      }
    }
  }

  fun start() = connectivity.registerDefaultNetworkCallback(callback)

  fun stop() {
    stopped = true
    connectivity.unregisterNetworkCallback(callback)
    handler.removeCallbacks(tick)
    network.shutdown()
  }

  /** Called on every evaluation; sends only what is new, or a sign of life when one is due. */
  fun update(report: DnsReport) {
    val changed = report != wanted
    wanted = report
    // News does not wait for the pause after a failure.
    if (changed) sendSoon() else pump()
  }

  private fun sendSoon() {
    retryPending = false
    retryDelayMs = FIRST_RETRY_MS
    pump()
  }

  private fun pump() {
    val connection = store.dns
    val report = wanted
    if (connection == null || report == null) {
      sent = null
      inSync = false
      retryPending = false
      retryDelayMs = FIRST_RETRY_MS
      handler.removeCallbacks(tick)
      return
    }
    if (stopped || busy || retryPending) return

    val everyMs = if (report.inRange) NEAR_EVERY_MS else AWAY_EVERY_MS
    val dueInMs = sentAtMs + everyMs - SystemClock.elapsedRealtime()
    if (sent == report && sentTo == connection && dueInMs > 0) {
      runIn(dueInMs)
      return
    }
    busy = true
    network.execute {
      val outcome = DnsServer.report(connection, report)
      handler.post { finish(connection, report, outcome) }
    }
  }

  private fun finish(connection: DnsConnection, report: DnsReport, outcome: DnsServer.Outcome) {
    busy = false
    if (stopped) return
    if (store.dns != connection) return pump()
    val wasInSync = inSync
    inSync = outcome == DnsServer.Outcome.IN_SYNC
    if (inSync != wasInSync) DebugLog.add(if (inSync) "DNS in sync" else "DNS out of sync")
    when (outcome) {
      DnsServer.Outcome.IN_SYNC -> {
        sent = report
        sentTo = connection
        sentAtMs = SystemClock.elapsedRealtime()
        retryDelayMs = FIRST_RETRY_MS
        pump()
      }
      // Another phone took over, or the server was reset. Connecting again is up to the person.
      DnsServer.Outcome.REJECTED -> store.setDns(null)
      DnsServer.Outcome.OUT_OF_SYNC, DnsServer.Outcome.UNREACHABLE -> {
        sent = null
        if (wanted != report) {
          pump()
        } else {
          retryPending = true
          runIn(retryDelayMs)
          retryDelayMs = minOf(retryDelayMs * 2, MAX_RETRY_MS)
        }
      }
    }
    if (inSync != wasInSync) onChange()
  }

  private fun runIn(delayMs: Long) {
    handler.removeCallbacks(tick)
    handler.postDelayed(tick, delayMs)
  }

  private fun privateDns(connection: DnsConnection): PrivateDns {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return PrivateDns.OFF
    // A name is set only in the strict mode, where the person typed it in.
    val name = links?.privateDnsServerName ?: return PrivateDns.OFF
    // NextDNS also accepts "device-name-abc123.dns.nextdns.io".
    return if (name.endsWith(connection.hostname, ignoreCase = true)) PrivateDns.OURS else PrivateDns.OTHER
  }

  private companion object {
    /** The server counts a phone as away after 30 minutes of silence, and as gone after 48 hours. */
    const val NEAR_EVERY_MS = 5 * 60_000L
    const val AWAY_EVERY_MS = 6 * 60 * 60_000L
    const val FIRST_RETRY_MS = 5_000L
    const val MAX_RETRY_MS = 5 * 60_000L
  }
}
