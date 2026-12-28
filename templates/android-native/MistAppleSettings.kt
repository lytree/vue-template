package mist.apple.design

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

/** Apple HIG-inspired Android settings screen; retains native TalkBack, Back,
 * window insets and font scaling. The host owns state and persistence. */
@Composable
fun MistAppleSettings(reminder: Boolean, focus: Boolean, onReminder: (Boolean)->Unit,
    onFocus: (Boolean)->Unit, onBack: ()->Unit, onFinish: ()->Unit) {
    val p = if (isSystemInDarkTheme()) MistAppleDark else MistAppleLight
    val colors = if (isSystemInDarkTheme()) darkColorScheme(primary = p.primary, onPrimary = p.onPrimary,
        background = p.canvas, surface = p.card, onSurface = p.text, onBackground = p.text, error = p.danger)
    else lightColorScheme(primary = p.primary, onPrimary = p.onPrimary, background = p.canvas,
        surface = p.card, onSurface = p.text, onBackground = p.text, error = p.danger)
    MaterialTheme(colorScheme = colors) {
        Column(Modifier.fillMaxSize().background(p.canvas).safeDrawingPadding().padding(horizontal = MistAppleDimensions.gutter)) {
            TextButton(onClick = onBack, modifier = Modifier.heightIn(min = MistAppleDimensions.minTouch)) { Text("返回") }
            Text("偏好设置", fontSize = MistAppleDimensions.display, fontWeight = FontWeight.Bold, color = p.text)
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(vertical = 16.dp)) {
                Surface(shape = RoundedCornerShape(MistAppleDimensions.radius18), color = p.card) {
                    Column(Modifier.padding(horizontal = 16.dp)) {
                        Row(Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch), verticalAlignment = Alignment.CenterVertically) {
                            Text("每日提醒", Modifier.weight(1f), fontSize = MistAppleDimensions.body, color = p.text)
                            Switch(modifier = Modifier.semantics { contentDescription = "每日提醒" }, checked = reminder, onCheckedChange = onReminder, colors = SwitchDefaults.colors(checkedTrackColor = p.success, checkedThumbColor = p.onPrimary))
                        }
                        HorizontalDivider(color = p.border)
                        Row(Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch), verticalAlignment = Alignment.CenterVertically) {
                            Text("专注静音", Modifier.weight(1f), fontSize = MistAppleDimensions.body, color = p.text)
                            Switch(modifier = Modifier.semantics { contentDescription = "专注静音" }, checked = focus, onCheckedChange = onFocus, colors = SwitchDefaults.colors(checkedTrackColor = p.success, checkedThumbColor = p.onPrimary))
                        }
                    }
                }
                Text("通知权限由 Android 系统管理。", Modifier.padding(12.dp), fontSize = MistAppleDimensions.footnote, color = p.muted)
                Button(onClick = onFinish, shape = RoundedCornerShape(MistAppleDimensions.radius14),
                    modifier = Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch)) { Text("完成") }
            }
        }
    }
}
