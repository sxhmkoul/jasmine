package expo.modules.jasminering

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** The alarms, the notification's buttons, and the moments Android makes the app set its alarms again. */
class RingReceiver : BroadcastReceiver() {
  override fun onReceive(c: Context, intent: Intent) {
    when (intent.action) {
      RING -> Ring.ring(c, later = false)
      RING_LATER -> Ring.ring(c, later = true)
      DONE -> {
        Ring.answer(c, "done")
        RingActivity.close()
        Ring.tell(c)
      }
      LATER -> {
        Ring.later(c)
        RingActivity.close()
      }
      QUIET -> RingService.quiet()
      Intent.ACTION_BOOT_COMPLETED -> Ring.arm(c, restarted = true)
      else -> Ring.arm(c)
    }
  }

  internal companion object {
    const val RING = "expo.modules.jasminering.RING"
    const val RING_LATER = "expo.modules.jasminering.RING_LATER"
    const val DONE = "expo.modules.jasminering.DONE"
    const val LATER = "expo.modules.jasminering.LATER"
    const val QUIET = "expo.modules.jasminering.QUIET"
  }
}
