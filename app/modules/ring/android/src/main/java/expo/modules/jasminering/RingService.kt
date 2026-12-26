package expo.modules.jasminering

import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import org.json.JSONObject
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Beeps until the phone is picked up or unlocked, the reminder is answered, or its minutes are over. */
class RingService : Service(), SensorEventListener {
  private val handler = Handler(Looper.getMainLooper())
  private var beeper: AudioTrack? = null
  private var awake: PowerManager.WakeLock? = null
  private var pickup = Pickup()
  private var listening = false
  private val stopAfter = Runnable { quieten() }

  private val unlocked = object : BroadcastReceiver() {
    override fun onReceive(c: Context, intent: Intent) = quieten()
  }

  override fun onBind(intent: Intent): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    live = this
    val notice = Notices.ringing(this, test != null)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(Notices.ID, notice, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED)
    } else {
      startForeground(Notices.ID, notice)
    }
    hush()
    begin(test?.getInt("minutes") ?: Ring.minutes(this))
    return START_NOT_STICKY
  }

  private fun begin(minutes: Int) {
    val length = minutes * 60_000L
    // The processor would sleep with the screen off, and the pick-up would not be noticed.
    awake = (getSystemService(Context.POWER_SERVICE) as PowerManager)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "jasmine:ring")
      .apply { acquire(length + 10_000L) }
    handler.postDelayed(stopAfter, length)

    when (loudness()) {
      AudioManager.RINGER_MODE_NORMAL -> beeper = beep()
      AudioManager.RINGER_MODE_VIBRATE -> buzz()
    }

    pickup = Pickup()
    val sensors = getSystemService(Context.SENSOR_SERVICE) as SensorManager
    for (type in intArrayOf(Sensor.TYPE_ACCELEROMETER, Sensor.TYPE_PROXIMITY)) {
      sensors.getDefaultSensor(type)?.let { sensors.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
    }
    registerReceiver(unlocked, IntentFilter(Intent.ACTION_USER_PRESENT))
    listening = true
  }

  /** The beeps use the alarm volume, so they are kept off by hand when the phone is on silent, in Do Not Disturb or in a call. */
  private fun loudness(): Int {
    val filter = Notices.manager(this).currentInterruptionFilter
    if (filter != NotificationManager.INTERRUPTION_FILTER_ALL && filter != NotificationManager.INTERRUPTION_FILTER_UNKNOWN) return AudioManager.RINGER_MODE_SILENT
    val audio = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    if (audio.mode != AudioManager.MODE_NORMAL && audio.ringerMode == AudioManager.RINGER_MODE_NORMAL) return AudioManager.RINGER_MODE_VIBRATE
    return audio.ringerMode
  }

  private val alarm: AudioAttributes
    get() = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()

  /** Repeats watch_beep.wav without a gap. The file is whole seconds of 16-bit mono sound after a 44-byte header. */
  private fun beep(): AudioTrack? {
    val id = resources.getIdentifier("watch_beep", "raw", packageName)
    if (id == 0) return null
    val wav = resources.openRawResource(id).use { it.readBytes() }
    val size = wav.size - 44
    return try {
      AudioTrack.Builder()
        .setAudioAttributes(alarm)
        .setAudioFormat(
          AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setSampleRate(ByteBuffer.wrap(wav).order(ByteOrder.LITTLE_ENDIAN).getInt(24))
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
            .build(),
        )
        .setTransferMode(AudioTrack.MODE_STATIC)
        .setBufferSizeInBytes(size)
        .build()
        .apply {
          write(wav, 44, size)
          setLoopPoints(0, size / 2, -1)
          play()
        }
    } catch (e: RuntimeException) {
      null
    }
  }

  /** The same four beats as the beeps, felt instead of heard. */
  @Suppress("DEPRECATION")
  private fun buzz() {
    val beats = longArrayOf(0, 90, 60, 90, 60, 90, 60, 90, 1000)
    val vibrator = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) vibrator.vibrate(VibrationEffect.createWaveform(beats, 0), alarm)
    else vibrator.vibrate(beats, 0, alarm)
  }

  override fun onSensorChanged(e: SensorEvent) {
    if (e.sensor.type == Sensor.TYPE_PROXIMITY) pickup.covered = e.values[0] < e.sensor.maximumRange && e.values[0] < NEAR_CM
    else if (pickup.feed(e.timestamp / 1_000_000L, e.values[0], e.values[1], e.values[2])) quieten()
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  /** Stops the beeps and leaves the quiet notification, because the reminder has not been answered. */
  private fun quieten() {
    if (live !== this) return
    hush()
    live = null
    RingActivity.rest()
    if (test == null) {
      stopForeground(STOP_FOREGROUND_DETACH)
      Notices.show(this, Notices.left(this))
    } else {
      stopForeground(STOP_FOREGROUND_REMOVE)
    }
    stopSelf()
  }

  /** Only the sound and what listens for the end of it. */
  private fun hush() {
    handler.removeCallbacks(stopAfter)
    beeper?.run { pause(); release() }
    beeper = null
    (getSystemService(Context.VIBRATOR_SERVICE) as Vibrator).cancel()
    if (listening) {
      (getSystemService(Context.SENSOR_SERVICE) as SensorManager).unregisterListener(this)
      unregisterReceiver(unlocked)
      listening = false
    }
    awake?.let { if (it.isHeld) it.release() }
    awake = null
  }

  override fun onDestroy() {
    hush()
    if (live === this) live = null
    super.onDestroy()
  }

  internal companion object {
    private const val NEAR_CM = 5f
    private var live: RingService? = null

    /** The settings being tried out, or null for the real reminder. */
    var test: JSONObject? = null
      private set

    fun start(c: Context, test: JSONObject?) {
      this.test = test
      val intent = Intent(c, RingService::class.java)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(intent) else c.startService(intent)
    }

    /** Rings now with settings that are not saved, and shows the pop-up. Nothing it is answered with is kept. */
    fun tryOut(c: Context, settings: JSONObject) {
      if (Ring.mayRingOnTime(c)) {
        start(c, settings)
      } else {
        test = settings
        Notices.show(c, Notices.once(c, test = true))
      }
      c.startActivity(RingActivity.intent(c, settings).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    fun quiet() {
      live?.quieten()
    }

    fun ringing(): Boolean = live != null
  }
}
