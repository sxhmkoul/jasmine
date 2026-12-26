package expo.modules.jasminering

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.view.View
import kotlin.math.cos
import kotlin.math.sin

/** Jasmine's ring of days. It says nothing about what the reminder is for. */
internal class MarkView(c: Context, private val color: Int) : View(c) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)

  init { importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO }

  override fun onDraw(canvas: Canvas) {
    val unit = width / 100f
    for (i in 0 until 12) {
      val angle = Math.toRadians(i * 30.0 - 90)
      paint.color = color
      if (i > 0) paint.alpha = 115
      canvas.drawCircle((50 + 38 * cos(angle)).toFloat() * unit, (50 + 38 * sin(angle)).toFloat() * unit, (if (i == 0) 9f else 6f) * unit, paint)
    }
  }
}

/** A tick in a disc, with a rim in the colour of the screen so it stands clear of the pill behind it. */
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
