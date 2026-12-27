package expo.modules.jasminering

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.text.format.DateFormat
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.view.accessibility.AccessibilityManager
import android.view.animation.DecelerateInterpolator
import android.widget.Button
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.Date
import java.util.concurrent.Future
import kotlin.math.roundToInt

/**
 * The pop-up. Native, so it is there at once, over the lock screen, even when the app is closed. It never opens the app or
 * its data: everything it says was given to it with the reminder.
 */
class RingActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var words: JSONObject
  private lateinit var colors: JSONObject
  private var trying = false
  private var white = false
  private lateinit var moments: Future<Bitmap>
  /** When it last came to the front, on the phone's running clock. */
  private var shownAt = 0L
  /** The number of the answer given, or null while it still asks. */
  private var answer: Long? = null
  private val leaveSoon = Runnable { leave() }

  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    open = WeakReference(this)
    white = Flower.chosen(this) == Flower.WHITE
    moments = FlowerView.read(this, white)
    read()
    ask()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handler.removeCallbacks(leaveSoon)
    answer = null
    read()
    ask()
  }

  private fun read() {
    val test = intent.getStringExtra(TEST)
    trying = test != null
    words = if (test != null) JSONObject(test).getJSONObject("look") else Ring.look(this)
    val night = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
    colors = words.optJSONObject(if (night) "dark" else "light") ?: JSONObject()
    window.setBackgroundDrawable(ColorDrawable(color("bg", if (night) Color.BLACK else Color.WHITE)))
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val dark = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
      // Asking for the decor view makes the window create it. Without that the next call crashes.
      window.decorView.windowInsetsController?.setSystemBarsAppearance(if (night) 0 else dark, dark)
    }
    if (RingService.ringing()) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
  }

  private fun color(name: String, other: Int): Int = colors.optString(name).let { if (it.isEmpty()) other else Color.parseColor(it) }
  private val ink get() = color("ink", Color.GRAY)
  private val ink2 get() = color("ink2", Color.GRAY)
  private val cta get() = color("cta", Color.DKGRAY)
  private fun word(name: String, other: String = "") = words.optString(name, other)
  private fun time(): String = DateFormat.getTimeFormat(this).format(Date())

  private fun ask() {
    screen(
      title = word("title", "Reminder"),
      line = word("line"),
      above = time(),
      tick = false,
      buttons = listOfNotNull(
        button(word("done", "Done"), FILLED) { answered("done") },
        button(word("later", "In 10 minutes"), OUTLINED) { if (!trying) Ring.later(this) else RingService.quiet(); leave() },
        if (word("skip").isEmpty()) null else button(word("skip"), PLAIN) { answered("skip") },
      ),
    )
  }

  private fun answered(action: String) {
    if (trying) {
      RingService.quiet()
      answer = 0
    } else {
      answer = Ring.answer(this, action)
    }
    window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    val done = action == "done"
    if (done && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) window.decorView.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
    screen(
      title = if (done) word("taken", "Done at {time}").replace("{time}", time()) else word("skipped", "Skipped"),
      line = if (done) word("after") else "",
      above = null,
      tick = done,
      buttons = listOf(button("Undo", PLAIN) { undo() }),
    )
    var wait = 6000
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      wait = (getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager)
        .getRecommendedTimeoutMillis(wait, AccessibilityManager.FLAG_CONTENT_CONTROLS or AccessibilityManager.FLAG_CONTENT_TEXT)
    }
    handler.postDelayed(leaveSoon, wait.toLong())
  }

  private fun undo() {
    handler.removeCallbacks(leaveSoon)
    if (!trying) answer?.let { Ring.takeBack(this, it) }
    answer = null
    ask()
  }

  private fun leave() {
    handler.removeCallbacks(leaveSoon)
    if (answer != null && !trying) Ring.tell(this)
    answer = null
    finishAndRemoveTask()
  }

  override fun onResume() {
    super.onResume()
    shownAt = SystemClock.elapsedRealtime()
  }

  override fun onStop() {
    super.onStop()
    // The pop-up keeps the screen on, so if it goes off then the power button was pressed. The first second does not count:
    // Android can stop and start the pop-up once while it wakes the screen.
    val off = !(getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive
    if (trying || (off && SystemClock.elapsedRealtime() - shownAt > 1000)) RingService.quiet()
    if (answer != null) leave()
  }

  override fun onDestroy() {
    handler.removeCallbacks(leaveSoon)
    if (open?.get() === this) open = null
    super.onDestroy()
  }

  /** The volume buttons silence it, as they do a call. */
  override fun onKeyDown(code: Int, event: KeyEvent): Boolean {
    val volume = code == KeyEvent.KEYCODE_VOLUME_DOWN || code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_MUTE
    if (!volume || !RingService.ringing()) return super.onKeyDown(code, event)
    RingService.quiet()
    return true
  }

  // What it looks like (DESIGN.md, "Reminder pop-up")

  private fun dp(x: Float): Int = (x * resources.displayMetrics.density).roundToInt()

  private fun screen(title: String, line: String, above: String?, tick: Boolean, buttons: List<View>) {
    val middle = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      if (above != null) addView(text(above, 17f, 500, ink2), below(36))
      clipChildren = false
      addView(picture(tick).apply { (layoutParams as LinearLayout.LayoutParams).bottomMargin = dp(44f) })
      addView(text(title, 32f, 800, ink).apply {
        letterSpacing = -0.02f
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) isAccessibilityHeading = true
      }, below(0))
      if (line.isNotEmpty()) addView(text(line, 17f, 400, ink2), below(0).apply { topMargin = dp(8f) })
    }
    val column = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(24f), dp(24f), dp(24f), dp(24f))
      clipChildren = false
      addView(middle, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, 1f))
      for (b in buttons) addView(b, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(10f) })
      // Screen readers say this when the screen changes.
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) accessibilityPaneTitle = title
    }
    val page = ScrollView(this).apply {
      isFillViewport = true
      addView(column, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
      setOnApplyWindowInsetsListener { v, insets ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
          v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
        } else {
          @Suppress("DEPRECATION")
          v.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop, insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
        }
        insets
      }
    }
    setContentView(page)
    if (answer != null) page.apply { alpha = 0f }.animate().alpha(1f).setDuration(200)
  }

  private fun below(space: Int) = LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { bottomMargin = dp(space.toFloat()) }

  /** The pill, or Jasmine's closed flower when the reminder is kept private. Once it is taken, the flower opens. */
  private fun picture(done: Boolean): View {
    val pill = if (done) 0 else when (word("picture")) { "yellow" -> R.drawable.ring_pill_yellow; "white" -> R.drawable.ring_pill_white; else -> 0 }
    val size = dp(200f)
    return FrameLayout(this).apply {
      layoutParams = LinearLayout.LayoutParams(size, size)
      clipChildren = false
      if (pill != 0) {
        // The picture is larger than the pill, to leave room for its shadow.
        addView(ImageView(context).apply { setImageResource(pill) }, FrameLayout.LayoutParams(dp(200f * ROOM), dp(200f * ROOM), Gravity.CENTER))
        return@apply
      }
      val flower = FlowerView(context, white, moments)
      addView(flower, FrameLayout.LayoutParams(dp(214f), dp(214f), Gravity.CENTER))
      if (done) {
        flower.open()
        val badge = TickView(context, cta, color("onCta", Color.WHITE), color("bg", Color.WHITE))
        addView(badge, FrameLayout.LayoutParams(dp(56f), dp(56f), Gravity.BOTTOM or Gravity.END))
        badge.apply { scaleX = 0.6f; scaleY = 0.6f; alpha = 0f }
          .animate().scaleX(1f).scaleY(1f).alpha(1f).setStartDelay(FlowerView.OPENING_MS * 2 / 3).setDuration(300).setInterpolator(DecelerateInterpolator())
      }
    }
  }

  private fun text(value: String, size: Float, weight: Int, color: Int) = TextView(this).apply {
    text = value
    textSize = size
    typeface = allo(weight)
    gravity = Gravity.CENTER
    setTextColor(color)
  }

  /**
   * Allo, as the app bundles it, or the phone's own font. Each file is read by itself: Expo writes the family file (xml_allo) for
   * the support library, and Android's own reader crashes on it. A font must never be the reason a reminder does not open.
   */
  private fun allo(weight: Int): Typeface {
    val file = when { weight >= 800 -> "allo_extra_bold"; weight >= 700 -> "allo_bold"; weight >= 500 -> "allo_medium"; else -> "allo_regular" }
    val id = resources.getIdentifier(file, "font", packageName)
    if (id != 0 && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        return resources.getFont(id)
      } catch (e: RuntimeException) {
        // The phone's own font, below.
      }
    }
    return Typeface.create(Typeface.DEFAULT, if (weight >= 600) Typeface.BOLD else Typeface.NORMAL)
  }

  private fun button(label: String, look: Int, act: () -> Unit) = Button(this).apply {
    text = label
    textSize = 17f
    typeface = allo(700)
    isAllCaps = false
    stateListAnimator = null
    minHeight = dp(56f)
    setPadding(dp(20f), dp(14f), dp(20f), dp(14f))
    setTextColor(when (look) { FILLED -> color("onCta", Color.WHITE); OUTLINED -> ink; else -> cta })
    val shape = GradientDrawable().apply {
      cornerRadius = dp(28f).toFloat()
      setColor(when (look) { FILLED -> cta; OUTLINED -> color("card", Color.WHITE); else -> Color.TRANSPARENT })
      if (look == OUTLINED) setStroke(dp(1.5f), color("line", Color.GRAY))
    }
    val touch = GradientDrawable().apply { cornerRadius = dp(28f).toFloat(); setColor(Color.WHITE) }
    background = RippleDrawable(ColorStateList.valueOf(ink and 0x00FFFFFF or 0x24000000), shape, touch)
    setOnClickListener { act() }
  }

  internal companion object {
    private const val TEST = "test"
    private const val FILLED = 0
    private const val OUTLINED = 1
    private const val PLAIN = 2
    private const val ROOM = 1.62f
    private var open: WeakReference<RingActivity>? = null

    fun intent(c: Context, test: JSONObject?): Intent =
      Intent(c, RingActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).apply { if (test != null) putExtra(TEST, test.toString()) }

    /** The beeps are over, so the screen may go off. */
    fun rest() {
      open?.get()?.window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    fun close() {
      open?.get()?.finishAndRemoveTask()
    }
  }
}
