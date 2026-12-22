package com.projectnow.blocker

/**
 * Android runs one GATT operation at a time; starting a second before the first one's callback makes
 * it fail silently. This runs them one after another. Main thread only.
 */
class GattQueue {
  private val pending = ArrayDeque<() -> Boolean>()

  var busy = false
    private set

  /** [start] returns false if Android refused to start the operation. */
  fun add(start: () -> Boolean) {
    pending.addLast(start)
    if (!busy) next()
  }

  /** Call from every callback that ends an operation. */
  fun finished() {
    busy = false
    next()
  }

  fun clear() {
    pending.clear()
    busy = false
  }

  private fun next() {
    while (!busy && pending.isNotEmpty()) busy = pending.removeFirst()()
  }
}
