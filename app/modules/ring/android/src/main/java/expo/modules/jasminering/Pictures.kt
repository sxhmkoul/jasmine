package expo.modules.jasminering

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.view.View
import android.view.animation.LinearInterpolator
import java.util.concurrent.Future
import java.util.concurrent.FutureTask
import kotlin.concurrent.thread

/**
 * Jasmine's flower: a closed bud that can open once. It says nothing about what the reminder is for. The white one stands on its
 * green, because it would be lost on a pale screen. The pictures come from design/pill-art/flower.cjs, which the app's opening shares.
 */
internal class FlowerView(c: Context, private val white: Boolean, private val moments: Future<Bitmap>) : View(c) {
  private val bud = picture(if (white) R.drawable.jasmine_white_bud else R.drawable.jasmine_pink_bud)
  private val flower by lazy { picture(if (white) R.drawable.jasmine_white_open else R.drawable.jasmine_pink_open) }
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
  private val from = Rect()
  private val to = RectF()
  private var now = 0

  init { importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO }

  private fun picture(id: Int): Bitmap = BitmapFactory.decodeResource(resources, id)

  /** With animations turned off on the phone, the flower is open at once. */
  fun open() {
    ValueAnimator.ofInt(0, LAST).apply {
      duration = OPENING_MS
      interpolator = LinearInterpolator()
      addUpdateListener { now = it.animatedValue as Int; invalidate() }
      start()
    }
  }

  override fun onDraw(canvas: Canvas) {
    val size = width.toFloat()
    if (white) {
      paint.color = context.getColor(R.color.jasmine_leaf)
      canvas.drawCircle(size / 2, size / 2, size / 2, paint)
    }
    val room = if (white) size * 0.06f else 0f
    to.set(room, room, size - room, size - room)
    when (now) {
      0 -> canvas.drawBitmap(bud, null, to, paint)
      LAST -> canvas.drawBitmap(flower, null, to, paint)
      else -> {
        from.set(now % ACROSS * FRAME, now / ACROSS * FRAME, (now % ACROSS + 1) * FRAME, (now / ACROSS + 1) * FRAME)
        canvas.drawBitmap(moments.get(), from, to, paint)
      }
    }
  }

  internal companion object {
    const val OPENING_MS = 1050L
    /** All the moments of opening are in one picture, row by row. */
    private const val LAST = 29
    private const val ACROSS = 5
    private const val FRAME = 440

    /** Starts reading the moments, which takes too long to do when the button is pressed. */
    fun read(c: Context, white: Boolean): Future<Bitmap> =
      FutureTask { BitmapFactory.decodeResource(c.resources, if (white) R.drawable.jasmine_white_frames else R.drawable.jasmine_pink_frames) }
        .also { thread(block = it::run) }
  }
}

/** A tick in a disc, with a rim in the colour of the screen so it stands clear of the picture behind it. */
internal class TickView(c: Context, private val disc: Int, private val tick: Int, private val rim: Int) : View(c) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    strokeCap = Paint.Cap.ROUND
    strokeJoin = Paint.Join.ROUND
  }
  private val path = Path()

  init { importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO }

  override fun onDraw(canvas: Canvas) {
    val unit = width / 64f
    paint.style = Paint.Style.FILL
    paint.color = rim
    canvas.drawCircle(32 * unit, 32 * unit, 32 * unit, paint)
    paint.color = disc
    canvas.drawCircle(32 * unit, 32 * unit, 27 * unit, paint)
    paint.style = Paint.Style.STROKE
    paint.color = tick
    paint.strokeWidth = 4 * unit
    path.reset()
    path.moveTo(22.7f * unit, 32.7f * unit)
    path.lineTo(28.7f * unit, 38.7f * unit)
    path.lineTo(41.3f * unit, 26f * unit)
    canvas.drawPath(path, paint)
  }
}
