package expo.modules.jasminering

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.ApplicationInfo
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

/**
 * The daily reminder: when it rings next, and what was answered. The app works out the next day that needs it and gives it
 * here. If the app is not opened for a while the reminder simply goes on every day.
 *
 * This file is kept outside the encrypted database, because it must work while the app is closed. So it holds the time, the
 * words of the pop-up and answers the app has not read yet, and no history.
 */
internal object Ring {
  const val LATER_MS = 10 * 60_000L

  private fun store(c: Context): SharedPreferences = c.applicationContext.getSharedPreferences("jasmine_ring", Context.MODE_PRIVATE)

  /** `next` is the first day to ring, as YYYY-MM-DD. */
  fun set(c: Context, s: JSONObject) {
    store(c).edit()
      .putString("next", s.getString("next"))
      .putInt("hour", s.getInt("hour"))
      .putInt("minute", s.getInt("minute"))
      .putInt("minutes", s.getInt("minutes"))
      .putString("look", s.getJSONObject("look").toString())
      .apply()
    arm(c)
  }

  /** No reminder any more, so nothing about it stays on the phone. */
  fun off(c: Context) {
    alarms(c).cancel(fire(c, RingReceiver.RING))
    calm(c)
    store(c).edit().clear().commit()
  }

  fun minutes(c: Context): Int = store(c).getInt("minutes", 5)

  /** The words and colours of the pop-up. The day of the pack is left out when it was written for another day. */
  fun look(c: Context): JSONObject {
    val look = JSONObject(store(c).getString("look", null) ?: return JSONObject())
    if (look.optString("day") != store(c).getString("ringing", null)) {
      look.remove("line")
      look.remove("after")
    }
    return look
  }

  /** Android only rings at the exact minute, and only lets the beeps go on, with this permission. */
  fun mayRingOnTime(c: Context): Boolean = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms(c).canScheduleExactAlarms()

  /** Sets the alarms again. Android forgets them when the phone restarts. */
  fun arm(c: Context, restarted: Boolean = false) {
    val s = store(c)
    val now = System.currentTimeMillis()
    val later = s.getLong("later", 0L)
    if (later > now) alarm(c, later, RingReceiver.RING_LATER)

    val next = s.getString("next", null) ?: return
    if (moment(s, next) <= now) {
      // The phone was off, or its clock moved past the time.
      s.edit().putString("ringing", next).putString("next", dayAfter(s, next, now)).apply()
      if (restarted) Notices.show(c, Notices.left(c))
    }
    alarm(c, moment(s, s.getString("next", next)!!), RingReceiver.RING)
  }

  /** The alarm has gone off. */
  fun ring(c: Context, later: Boolean) {
    val s = store(c)
    if (later) {
      if (s.getLong("later", 0L) == 0L) return
      s.edit().remove("later").apply()
    } else {
      val today = s.getString("next", null) ?: return
      alarms(c).cancel(fire(c, RingReceiver.RING_LATER))
      s.edit().putString("ringing", today).putString("next", dayAfter(s, today, System.currentTimeMillis())).remove("later").apply()
      arm(c)
    }
    // With notifications off there would be beeps and nothing on the screen to stop them with.
    if (!Notices.manager(c).areNotificationsEnabled()) return
    // Without the permission Android refuses a service that goes on beeping, so it beeps once instead.
    if (!mayRingOnTime(c)) return Notices.show(c, Notices.once(c))
    try {
      RingService.start(c, test = null)
    } catch (e: RuntimeException) {
      Notices.show(c, Notices.once(c))
    }
  }

  /** Rings again in ten minutes, for the same day. */
  fun later(c: Context) {
    calm(c)
    val at = System.currentTimeMillis() + LATER_MS
    store(c).edit().putLong("later", at).apply()
    alarm(c, at, RingReceiver.RING_LATER)
  }

  /** Stops the beeps, the pop-up's notification and a pending "in ten minutes". */
  fun calm(c: Context) {
    store(c).edit().remove("later").apply()
    alarms(c).cancel(fire(c, RingReceiver.RING_LATER))
    c.stopService(Intent(c, RingService::class.java))
    Notices.clear(c)
  }

  /** Keeps an answer ("done", "skip" or "undo") for the day that rang, until the app has saved it. Returns its number. */
  fun answer(c: Context, action: String): Long {
    val id = System.currentTimeMillis()
    val s = store(c)
    val day = s.getString("ringing", null)
    if (day != null) {
      val all = JSONArray(s.getString("answers", "[]")).put(JSONObject().put("id", id).put("day", day).put("action", action))
      s.edit().putString("answers", all.toString()).commit()
    }
    calm(c)
    return id
  }

  fun answers(c: Context): String = store(c).getString("answers", "[]")!!

  /** Drops an answer. Returns false if the app has already read it. */
  fun forget(c: Context, id: Long): Boolean {
    val all = JSONArray(answers(c))
    val kept = JSONArray()
    for (i in 0 until all.length()) if (all.getJSONObject(i).getLong("id") != id) kept.put(all.getJSONObject(i))
    store(c).edit().putString("answers", kept.toString()).commit()
    return kept.length() < all.length()
  }

  fun takeBack(c: Context, id: Long) {
    if (!forget(c, id)) answer(c, "undo")
    Notices.show(c, Notices.left(c))
  }

  /** Lets the app save the answers now. A development build that is closed cannot run, so there they wait for it to open. */
  fun tell(c: Context) {
    if (RingModule.tell()) return
    if (c.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) return
    try {
      c.startService(Intent(c, AnswerService::class.java))
    } catch (e: IllegalStateException) {
      // Not allowed right now. The app reads the answers when it opens.
    }
  }

  private fun alarms(c: Context) = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  private fun fire(c: Context, action: String): PendingIntent = Notices.broadcast(c, action)

  private fun alarm(c: Context, at: Long, action: String) {
    val fire = fire(c, action)
    if (mayRingOnTime(c)) {
      val open = c.packageManager.getLaunchIntentForPackage(c.packageName)
      val show = open?.let { PendingIntent.getActivity(c, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }
      try {
        alarms(c).setAlarmClock(AlarmManager.AlarmClockInfo(at, show), fire)
        return
      } catch (e: SecurityException) {
        // The permission was taken away in between.
      }
    }
    alarms(c).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire)
  }

  private fun calendar(s: SharedPreferences, day: String): Calendar {
    val (y, m, d) = day.split("-").map(String::toInt)
    return Calendar.getInstance().apply {
      clear()
      set(y, m - 1, d, s.getInt("hour", 20), s.getInt("minute", 0))
    }
  }

  /** The time of the reminder on a day, in the time zone the phone is in now. */
  private fun moment(s: SharedPreferences, day: String): Long = calendar(s, day).timeInMillis

  private fun dayAfter(s: SharedPreferences, day: String, now: Long): String {
    val next = calendar(s, day)
    do next.add(Calendar.DAY_OF_MONTH, 1) while (next.timeInMillis <= now)
    return String.format(Locale.ROOT, "%04d-%02d-%02d", next.get(Calendar.YEAR), next.get(Calendar.MONTH) + 1, next.get(Calendar.DAY_OF_MONTH))
  }
}
