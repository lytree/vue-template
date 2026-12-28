package mist.apple.design

import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/** Presentation state only: authorization, caching and retries belong to the host. */
enum class MistAppleContentState { Loading, Ready, Empty, Error, Offline, Forbidden }

@Composable
fun MistAppleStatePanel(
    state: MistAppleContentState,
    onRetry: () -> Unit,
    onReturn: () -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit = {}
) {
    val dark = isSystemInDarkTheme()
    val palette = if (dark) MistAppleDark else MistAppleLight
    val colors = if (dark) darkColorScheme(primary = palette.primary, onPrimary = palette.onPrimary,
        surface = palette.card, onSurface = palette.text, background = palette.canvas, error = palette.danger)
    else lightColorScheme(primary = palette.primary, onPrimary = palette.onPrimary,
        surface = palette.card, onSurface = palette.text, background = palette.canvas, error = palette.danger)
    MaterialTheme(colorScheme = colors) {
        Surface(modifier = modifier.fillMaxWidth(), shape = RoundedCornerShape(MistAppleDimensions.radius18), color = palette.card) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (state == MistAppleContentState.Ready) {
                    content()
                } else {
                    val title = when (state) {
                        MistAppleContentState.Loading -> "正在加载"
                        MistAppleContentState.Empty -> "暂时没有记录"
                        MistAppleContentState.Error -> "无法加载，请重试"
                        MistAppleContentState.Offline -> "离线 · 缓存只读"
                        MistAppleContentState.Forbidden -> "当前账户没有访问权限"
                        MistAppleContentState.Ready -> ""
                    }
                    val detail = when (state) {
                        MistAppleContentState.Loading -> "保持当前位置，等待结果。"
                        MistAppleContentState.Empty -> "没有记录，而不是请求失败。"
                        MistAppleContentState.Error -> "保留本地内容，重试不会重复提交。"
                        MistAppleContentState.Offline -> "可以查看缓存内容，写入操作暂不可用。"
                        MistAppleContentState.Forbidden -> "不显示未授权的内容和数量。"
                        MistAppleContentState.Ready -> ""
                    }
                    Column(Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite },
                        verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(title, fontSize = MistAppleDimensions.heading, fontWeight = FontWeight.SemiBold, color = palette.text)
                        Text(detail, fontSize = MistAppleDimensions.body, color = palette.muted)
                    }
                    when (state) {
                        MistAppleContentState.Loading -> LinearProgressIndicator(Modifier.fillMaxWidth())
                        MistAppleContentState.Offline -> {
                            // Host supplies safe read-only cached content only.
                            content()
                            Button(onClick = onRetry, modifier = Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch)) { Text("尝试重新连接") }
                        }
                        MistAppleContentState.Error, MistAppleContentState.Empty ->
                            Button(onClick = onRetry, modifier = Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch)) { Text("重试") }
                        MistAppleContentState.Forbidden ->
                            OutlinedButton(onClick = onReturn, modifier = Modifier.align(Alignment.End).heightIn(min = MistAppleDimensions.minTouch)) { Text("返回") }
                        MistAppleContentState.Ready -> Unit
                    }
                }
            }
        }
    }
}
