package expo.modules.jasminering

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build

/** The notification behind the pop-up. It only ever says "Reminder", so it may show on the lock screen. */
internal object Notices {
  const val ID = 7301
  private const val RINGING = "ring"
  private const val ONCE = "ring_once"
  private const val LEFT = "ring_left"
  private const val FIXED = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

  fun manager(c: Context) = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  /** While it beeps. Android opens the pop-up over the lock screen, or shows this as a banner when the phone is in use. */
  fun ringing(c: Context, test: Boolean): Notification = base(c, if (test) LEFT else RINGING, test)
    .setOngoing(true)
    .apply { if (!test) setFullScreenIntent(popup(c, false), true) }
    .build()

  /** After the beeps, until it is answered. */
  fun left(c: Context): Notification = base(c, LEFT, false).setOnlyAlertOnce(true).build()

  /** One round of beeps, when Android does not let them go on. */
  fun once(c: Context, test: Boolean = false): Notification = base(c, ONCE, test).setAutoCancel(true).build()

  fun show(c: Context, n: Notification) = manager(c).notify(ID, n)

  fun clear(c: Context) = manager(c).cancel(ID)

  fun broadcast(c: Context, action: String): PendingIntent =
    PendingIntent.getBroadcast(c, 0, Intent(c, RingReceiver::class.java).setAction(action), FIXED)

  private fun popup(c: Context, test: Boolean): PendingIntent =
    PendingIntent.getActivity(c, if (test) 1 else 0, RingActivity.intent(c, if (test) RingService.test else null), FIXED)

  private fun resource(c: Context, name: String, type: String) = c.resources.getIdentifier(name, type, c.packageName)

  private fun beep(c: Context): Uri = Uri.parse("android.resource://${c.packageName}/raw/watch_beep")

  @Suppress("DEPRECATION")
  private fun base(c: Context, channel: String, test: Boolean): Notification.Builder {
    val b = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager(c).createNotificationChannels(
        listOf(
          NotificationChannel(RINGING, "Pill reminder", NotificationManager.IMPORTANCE_HIGH).apply {
            // The service makes the sound, so that it can go on and stop.
            setSound(null, null)
            enableVibration(false)
          },
          // No sound and no banner: it has already rung.
          NotificationChannel(LEFT, "Pill reminder, not answered yet", NotificationManager.IMPORTANCE_DEFAULT).apply {
            setSound(null, null)
            enableVibration(false)
          },
          NotificationChannel(ONCE, "Pill reminder, one round of beeps", NotificationManager.IMPORTANCE_HIGH).apply {
            setSound(beep(c), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
          },
        ),
      )
      Notification.Builder(c, channel)
    } else {
      Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).apply { if (channel == ONCE) setSound(beep(c)) }
    }
    val icon = resource(c, "notification_icon", "drawable")
    val color = resource(c, "notification_icon_color", "color")
    b.setContentTitle("Reminder")
      .setSmallIcon(if (icon != 0) icon else c.applicationInfo.icon)
      .setCategory(Notification.CATEGORY_REMINDER)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setAutoCancel(false)
      .setContentIntent(popup(c, test))
      .setDeleteIntent(broadcast(c, RingReceiver.QUIET))
    if (color != 0) b.setColor(c.getColor(color))
    // Trying the sound has nothing to answer.
    if (!test) {
      b.addAction(Notification.Action.Builder(null, "Done", broadcast(c, RingReceiver.DONE)).build())
      b.addAction(Notification.Action.Builder(null, "In 10 minutes", broadcast(c, RingReceiver.LATER)).build())
    }
    return b
  }
}
