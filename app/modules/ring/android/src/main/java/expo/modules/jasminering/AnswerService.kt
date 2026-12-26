package expo.modules.jasminering

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/** Runs the app's own code without a screen, so an answer is saved while the app is closed. See src/reminder-task.ts. */
class AnswerService : HeadlessJsTaskService() {
  override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig =
    HeadlessJsTaskConfig("JasmineRing", Arguments.createMap(), 30_000L, true)
}
