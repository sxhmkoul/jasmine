package expo.modules.jasminering

import android.app.Application
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject
import java.lang.ref.WeakReference

class RingModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val app: Application?
    get() = appContext.reactContext?.applicationContext as? Application

  override fun definition() = ModuleDefinition {
    Name("JasmineRing")

    Events(ANSWER)

    OnCreate {
      live = WeakReference(this@RingModule)
      app?.registerActivityLifecycleCallbacks(Flower.WhenAway)
    }

    OnDestroy {
      if (live?.get() === this@RingModule) live = null
      app?.unregisterActivityLifecycleCallbacks(Flower.WhenAway)
    }

    Function("flower") { Flower.chosen(context) }

    Function("setFlower") { flower: String -> Flower.choose(context, flower) }

    Function("set") { settings: String -> Ring.set(context, JSONObject(settings)) }

    Function("off") { Ring.off(context) }

    /** The day that rang was answered inside the app. */
    Function("calm") {
      Ring.calm(context)
      RingActivity.close()
    }

    Function("tryOut") { settings: String -> RingService.tryOut(context, JSONObject(settings)) }

    Function("answers") { Ring.answers(context) }

    Function("forget") { id: Double -> Ring.forget(context, id.toLong()) }

    Function("mayPopUp") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE ||
        (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).canUseFullScreenIntent()
    }

    Function("askToPopUp") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        context.startActivity(
          Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${context.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
      }
    }
  }

  internal companion object {
    private const val ANSWER = "onAnswer"
    private var live: WeakReference<RingModule>? = null

    /** Tells the app to read the answers. False when it is not running. */
    fun tell(): Boolean {
      val module = live?.get() ?: return false
      return try {
        module.sendEvent(ANSWER)
        true
      } catch (e: RuntimeException) {
        false
      }
    }
  }
}
