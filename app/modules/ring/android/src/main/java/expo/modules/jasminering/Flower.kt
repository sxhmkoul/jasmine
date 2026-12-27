package expo.modules.jasminering

import android.app.Activity
import android.app.Application
import android.content.ComponentName
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.content.res.Resources
import android.os.Build
import android.os.Bundle

/**
 * Which of Jasmine's two flowers is chosen: pink on cream, or white on leaf green. This is kept outside the encrypted database,
 * because the home screen, the start screen and the pop-up show the flower while that is closed.
 */
internal object Flower {
  const val PINK = "pink"
  const val WHITE = "white"

  private fun store(c: Context): SharedPreferences = c.applicationContext.getSharedPreferences("jasmine_flower", Context.MODE_PRIVATE)

  fun chosen(c: Context): String = store(c).getString("flower", PINK)!!

  fun choose(c: Context, flower: String) = store(c).edit().putString("flower", flower).apply()

  /** Puts the chosen flower on the home screen and the start screen. The app has an entry in the launcher for each (plugins/with-flower-icons.js). */
  private fun settle(a: Activity) {
    val white = chosen(a) == WHITE
    val entry = { name: String -> ComponentName(a.packageName, "${a.packageName}.$name") }
    val apps = a.packageManager
    if (white == (apps.getComponentEnabledSetting(entry("WhiteFlower")) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED)) return
    val (on, off) = if (white) "WhiteFlower" to "PinkFlower" else "PinkFlower" to "WhiteFlower"
    apps.setComponentEnabledSetting(entry(on), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
    apps.setComponentEnabledSetting(entry(off), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
    // Before Android 12 the start screen cannot change, so it stays pink there.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) a.splashScreen.setSplashScreenTheme(if (white) R.style.JasmineStartWhite else Resources.ID_NULL)
    // The alarm remembers which entry opens the app.
    Ring.arm(a)
  }

  /** Android may close an app when the entry it was opened from is turned off, so that waits until the app is out of sight. */
  object WhenAway : Application.ActivityLifecycleCallbacks {
    override fun onActivityStopped(a: Activity) { if (a !is RingActivity) settle(a) }
    override fun onActivityCreated(a: Activity, state: Bundle?) {}
    override fun onActivityStarted(a: Activity) {}
    override fun onActivityResumed(a: Activity) {}
    override fun onActivityPaused(a: Activity) {}
    override fun onActivitySaveInstanceState(a: Activity, state: Bundle) {}
    override fun onActivityDestroyed(a: Activity) {}
  }
}
