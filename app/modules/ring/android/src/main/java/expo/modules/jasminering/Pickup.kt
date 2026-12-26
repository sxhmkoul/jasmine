package expo.modules.jasminering

import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * Tells from the accelerometer whether a phone that was lying still has been picked up. Gravity turns as a phone is lifted
 * to be looked at, so a lasting change in the smoothed reading counts, and a knock on the table or the phone's own
 * vibration does not. A phone that is already moving when the reminder starts, in a bag on a walk, never counts.
 */
internal class Pickup {
  /** Something is close to the screen: the phone is in a pocket or lies face down. A lift counts once this ends. */
  var covered = false

  private var began = -1L
  private var last = 0L
  private val now = FloatArray(3)
  private val low = FloatArray(3)
  private val high = FloatArray(3)
  private var still: FloatArray? = null
  private var moving = false
  private var since = -1L
  private var lifted = false

  /** One reading, in m/s², at a time in milliseconds. True once the phone has been picked up. */
  fun feed(t: Long, x: Float, y: Float, z: Float): Boolean {
    val reading = floatArrayOf(x, y, z)
    if (began < 0) {
      began = t
      last = t
      for (i in 0..2) { now[i] = reading[i]; low[i] = reading[i]; high[i] = reading[i] }
      return false
    }
    val dt = (t - last).toFloat()
    last = t
    for (i in 0..2) now[i] += (reading[i] - now[i]) * dt / (SMOOTH_MS + dt)
    if (moving) return false

    val rest = still
    if (rest == null) {
      for (i in 0..2) { low[i] = min(low[i], now[i]); high[i] = max(high[i], now[i]) }
      if (t - began < WATCH_MS) return false
      if ((0..2).any { high[it] - low[it] > STILL }) moving = true
      else still = now.copyOf()
      return false
    }

    var sum = 0f
    for (i in 0..2) sum += (now[i] - rest[i]) * (now[i] - rest[i])
    if (sqrt(sum) < LIFT) since = -1L
    else if (since < 0) since = t
    else if (t - since >= HOLD_MS) lifted = true
    return lifted && !covered
  }

  private companion object {
    const val SMOOTH_MS = 200f
    /** How long the phone is watched first, to learn how it lies. */
    const val WATCH_MS = 1000L
    /** The most a phone at rest may drift while it is watched. */
    const val STILL = 0.8f
    /** About ten degrees of tilt. */
    const val LIFT = 1.7f
    const val HOLD_MS = 250L
  }
}
