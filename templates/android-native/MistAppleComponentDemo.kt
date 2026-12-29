package mist.apple.design

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp

/**
 * Interactive host-embeddable preview: synthetic strings and state, no network, files,
 * permissions or data-layer changes. Native vector icons can replace sample glyphs.
 */
@Composable
fun MistAppleComponentDemo(
    modifier: Modifier = Modifier,
    darkTheme: Boolean = isSystemInDarkTheme(),
    palette: MistApplePalette = if (darkTheme) MistAppleDark else MistAppleLight,
    onBack: (() -> Unit)? = null,
    reduceMotion: Boolean = false,
) {
    var tab by rememberSaveable { mutableStateOf("components") }
    var segment by rememberSaveable { mutableStateOf("all") }
    var query by rememberSaveable { mutableStateOf("") }
    var name by rememberSaveable { mutableStateOf("") }
    var tried by rememberSaveable { mutableStateOf(false) }
    var notes by rememberSaveable { mutableStateOf("") }
    var notices by rememberSaveable { mutableStateOf(true) }
    var compact by rememberSaveable { mutableStateOf(false) }
    var selection by rememberSaveable { mutableStateOf("daily") }
    var filters by rememberSaveable { mutableStateOf(arrayListOf("a")) }
    var multiple by rememberSaveable { mutableStateOf(arrayListOf("a")) }
    var progress by rememberSaveable { mutableStateOf(.35f) }
    var loading by rememberSaveable { mutableStateOf(false) }
    var dialog by rememberSaveable { mutableStateOf("") }
    var message by rememberSaveable { mutableStateOf("可切换下方控件，状态仅保留在示例界面。") }
    var toneName by rememberSaveable { mutableStateOf("Info") }
    val tone = MistAppleFeedbackTone.valueOf(toneName)

    val tabs = listOf(
        MistAppleTab("components", "组件") { Text("▦", Modifier.clearAndSetSemantics {}) },
        MistAppleTab("form", "表单") { Text("≡", Modifier.clearAndSetSemantics {}) },
        MistAppleTab("list", "列表") { Text("☷", Modifier.clearAndSetSemantics {}) },
        MistAppleTab("feedback", "反馈") { Text("◉", Modifier.clearAndSetSemantics {}) },
    )
    val segments = listOf(MistAppleChoice("all", "全部"), MistAppleChoice("recent", "最近"), MistAppleChoice("saved", "收藏"))
    val categories = listOf(MistAppleChoice("a", "学习资料"), MistAppleChoice("b", "视频"), MistAppleChoice("c", "文档"), MistAppleChoice("d", "图片"))
    val sampleItems = listOf(
        MistAppleChoice("01", "资料分析 · 示例 01", "20 道题 · 已完成"),
        MistAppleChoice("02", "判断推理 · 示例 02", "15 道题 · 进行中"),
        MistAppleChoice("03", "申论材料 · 示例 03", "合成内容 · 收藏"),
    )
    fun report(text: String, tone: MistAppleFeedbackTone = MistAppleFeedbackTone.Info) {
        message = text
        toneName = tone.name
    }

    MistAppleComponentTheme(darkTheme = darkTheme, palette = palette) {
        MistAppleScaffold(
            title = tabs.first { it.id == tab }.label + " · Apple HIG",
            subtitle = "Material3 原生示例 · 不联网",
            modifier = modifier,
            backLabel = if (onBack != null) "返回" else null,
            onBack = onBack,
            tabs = tabs,
            selectedTab = tab,
            onTab = { tab = it },
            action = {
                MistAppleIconButton("查看说明", { dialog = "about" }) {
                    Text("?", fontSize = MistAppleDimensions.heading, color = palette.primary)
                }
            },
        ) {
            Column(
                Modifier.fillMaxWidth().weight(1f).verticalScroll(rememberScrollState())
                    .padding(horizontal = MistAppleDimensions.gutter, vertical = 16.dp),
                verticalArrangement = Arrangement.spacedBy(20.dp),
            ) {
                key(tab) {
                    when (tab) {
                        "components" -> {
                            MistAppleSection("按钮与操作", footer = "按钮及图标点击区域至少 48dp，文字随系统字号扩展。") {
                                MistAppleButton("主要操作", { report("主要操作已触发", MistAppleFeedbackTone.Success) }, Modifier.fillMaxWidth())
                                MistAppleButton("次要操作", { report("次要操作已触发") }, Modifier.fillMaxWidth(), MistAppleButtonKind.Secondary)
                                MistAppleButton("文本操作", { report("文本操作已触发") }, Modifier.fillMaxWidth(), MistAppleButtonKind.Quiet)
                                MistAppleButton("删除示例", { dialog = "delete" }, Modifier.fillMaxWidth(), MistAppleButtonKind.Destructive)
                                MistAppleButton("不可用操作", {}, Modifier.fillMaxWidth(), enabled = false)
                            }
                            MistAppleSection("分段与筛选") {
                                MistAppleSegmented(segments, segment, { segment = it })
                                MistAppleDivider(Modifier.padding(vertical = 4.dp))
                                MistAppleFilterRow(categories, filters.toSet(), { filters = ArrayList(it) })
                                Text("当前分段：${segments.first { it.id == segment }.title}", style = MaterialTheme.typography.labelMedium)
                                Text("选中分类：${filters.size}", style = MaterialTheme.typography.labelMedium)
                            }
                            MistAppleSection("开关与设置") {
                                MistAppleSwitchRow("通知提醒", notices, { notices = it }, subtitle = "仅演示开关，不请求通知权限。")
                                MistAppleDivider()
                                MistAppleSwitchRow("紧凑模式", compact, { compact = it })
                            }
                        }
                        "form" -> {
                            MistAppleSection("输入与验证", footer = "系统键盘、字体缩放及 IME 避让由原生 Compose 处理。") {
                                MistAppleInput(
                                    name, { name = it }, "示例名称",
                                    hint = "输入名称", error = if (tried && name.isBlank()) "名称不能为空" else null,
                                )
                                Spacer(Modifier.height(8.dp))
                                MistAppleInput(notes, { notes = it }, "备注", hint = "可输入多行内容", singleLine = false)
                                Spacer(Modifier.height(8.dp))
                                MistAppleInput("DEMO-001", {}, "只读编号", readOnly = true)
                                Spacer(Modifier.height(8.dp))
                                MistAppleButton("验证表单", {
                                    tried = true
                                    if (name.isBlank()) report("请完成名称输入", MistAppleFeedbackTone.Error)
                                    else report("本地表单校验通过", MistAppleFeedbackTone.Success)
                                }, Modifier.fillMaxWidth())
                            }
                            MistAppleSection("单选与多选") {
                                MistAppleChoiceGroup(
                                    listOf(MistAppleChoice("daily", "每日训练"), MistAppleChoice("weekly", "每周复习")),
                                    setOf(selection), onChange = { selection = it.first() },
                                )
                                MistAppleDivider(Modifier.padding(vertical = 8.dp))
                                MistAppleChoiceGroup(categories, multiple.toSet(), { multiple = ArrayList(it) }, multiple = true)
                            }
                        }
                        "list" -> {
                            MistAppleSection("搜索与列表", footer = "搜索和选择仅操作下方合成数据，不调用真实题库。") {
                                MistAppleSearch(
                                    query, { query = it }, "搜索示例", "清空搜索",
                                    onSearch = { report("搜索已执行") },
                                )
                                Spacer(Modifier.height(8.dp))
                                val filtered = sampleItems.filter { it.title.contains(query, ignoreCase = true) || it.subtitle?.contains(query, ignoreCase = true) == true }
                                if (filtered.isEmpty()) {
                                    MistAppleFeedback("无匹配结果", "请更换关键词或清空搜索。", MistAppleFeedbackTone.Info,
                                        actionLabel = "清空搜索", onAction = { query = "" })
                                } else {
                                    filtered.forEachIndexed { index, item ->
                                        if (index > 0) MistAppleDivider()
                                        MistAppleListRow(
                                            item.title, subtitle = item.subtitle,
                                            onClick = { report("已打开 ${item.title}") },
                                            leading = { Text("▤", Modifier.clearAndSetSemantics {}) },
                                            trailing = { Text("›", Modifier.clearAndSetSemantics {}, color = palette.muted) },
                                        )
                                    }
                                }
                            }
                        }
                        else -> {
                            MistAppleSection("进度与状态") {
                                MistAppleProgress("示例进度", if (loading) null else progress)
                                Spacer(Modifier.height(8.dp))
                                MistAppleButton("增加进度", { progress = (progress + .15f).coerceAtMost(1f) },
                                    Modifier.fillMaxWidth(), enabled = !loading)
                                MistAppleSwitchRow("模拟加载", loading, { loading = it })
                            }
                            MistAppleSection("反馈与确认") {
                                MistAppleFeedback("连接成功", "示例已就绪，不存在实际服务连接。", MistAppleFeedbackTone.Success)
                                Spacer(Modifier.height(8.dp))
                                MistAppleFeedback("需要注意", "这是一条状态提示，不依赖颜色表达。", MistAppleFeedbackTone.Warning)
                                Spacer(Modifier.height(8.dp))
                                MistAppleFeedback("模拟失败", "可通过重试恢复示例状态。", MistAppleFeedbackTone.Error,
                                    actionLabel = "重试", onAction = { report("示例重试成功", MistAppleFeedbackTone.Success) })
                                MistAppleButton("确认示例操作", { dialog = "confirm" }, Modifier.fillMaxWidth())
                                MistAppleButton("删除示例", { dialog = "delete" }, Modifier.fillMaxWidth(), MistAppleButtonKind.Destructive)
                            }
                        }
                    }
                }
                MistAppleMobileGallery(tab, { report(it) }, reduceMotion = reduceMotion)
                MistAppleFeedback(
                    label = when (tone) {
                        MistAppleFeedbackTone.Info -> "状态"
                        MistAppleFeedbackTone.Success -> "成功"
                        MistAppleFeedbackTone.Warning -> "提示"
                        MistAppleFeedbackTone.Error -> "错误"
                    },
                    message = message, tone = tone,
                )
            }
        }

        if (dialog.isNotEmpty()) {
            val destructive = dialog == "delete"
            MistAppleConfirmDialog(
                title = when (dialog) { "about" -> "关于组件示例"; "delete" -> "删除示例？"; else -> "确认操作？" },
                message = when (dialog) {
                    "about" -> "本界面仅展示原生组件；不读取用户数据，不访问网络，不创建真实业务记录。"
                    "delete" -> "这只会清空本次演示输入，不修改任何实际文件。"
                    else -> "确认后显示本地反馈，不向外部服务发送请求。"
                },
                confirmLabel = if (destructive) "删除示例" else "确认",
                cancelLabel = "取消",
                destructive = destructive,
                onConfirm = {
                    if (destructive) { name = ""; notes = ""; tried = false; query = "" }
                    report(if (destructive) "示例已清空" else "操作已确认", MistAppleFeedbackTone.Success)
                    dialog = ""
                },
                onDismiss = { dialog = "" },
            )
        }
    }
}
