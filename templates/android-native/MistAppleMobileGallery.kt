package mist.apple.design

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.YearMonth

/**
 * Actual interactable samples, mounted inside the original 4-tab native demo.
 * Only synthetic values are mutated. No account, network, storage or permissions.
 */
@Composable
fun ColumnScope.MistAppleMobileGallery(tab: String, report: (String) -> Unit, reduceMotion: Boolean = false) {
    when (tab) {
        "components" -> MistAppleDisplayGallery(report, reduceMotion)
        "form" -> MistAppleFormGallery(report)
        "list" -> MistAppleListGallery(report)
        "feedback" -> MistAppleOverlayGallery(report, reduceMotion)
    }
}

@Composable
private fun MistAppleDisplayGallery(report: (String) -> Unit, reduceMotion: Boolean) {
    var showNotice by rememberSaveable { mutableStateOf(true) }
    var activeTab by rememberSaveable { mutableStateOf("overview") }
    var stage by rememberSaveable { mutableIntStateOf(0) }
    var mediaItems by remember { mutableStateOf(listOf(MistAppleMediaItem("01", "示例图片 01"))) }
    var nextMedia by remember { mutableIntStateOf(2) }
    var viewing by remember { mutableStateOf<MistAppleMediaItem?>(null) }
    val tabs = listOf(MistAppleChoice("overview", "概览"), MistAppleChoice("summary", "概要"), MistAppleChoice("notes", "笔记"))
    MistAppleSection("Avatar · Badge · Card · Tag") {
        MistAppleCard("陈同学", subtitle = "Apple HIG 原生资料卡") {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                MistAppleAvatar("陈", description = "陈同学")
                Column {
                    MistAppleBadge("已验证", tone = MistAppleFeedbackTone.Success)
                    Spacer(Modifier.height(4.dp))
                    MistAppleBadge("2 条提醒", tone = MistAppleFeedbackTone.Info)
                }
            }
            MistAppleTagRow(listOf("学习", "资料", "收藏", "示例"))
        }
    }
    MistAppleSection("Grid · ImageUploader · ImageViewer · FloatingBubble", footer = "不读写图片文件，仅添加和预览合成占位。真实项目接入 Android Photo Picker 和图片加载器。") {
        MistAppleMediaGrid(mediaItems, { id -> viewing = mediaItems.firstOrNull { it.id == id } },
            addLabel = "添加占位图", removeLabel = { "移除 $it" },
            onAdd = { if (mediaItems.size < 6) { val id = nextMedia.toString(); nextMedia += 1; mediaItems = mediaItems + MistAppleMediaItem(id, "示例图片 $id") } else report("最多添加 6 张") },
            onRemove = { id -> mediaItems = mediaItems.filterNot { it.id == id } }) { Text("▧", Modifier.clearAndSetSemantics {}, style = MaterialTheme.typography.titleLarge) }
        MistAppleFloatingAction("快速新增", { report("已触发浮动示例动作") }) { Text("+") }
    }
    viewing?.let { item ->
        MistAppleMediaViewer(item, "关闭预览", { viewing = null }) { Text("▧\n合成预览", Modifier.padding(16.dp)) }
    }
    MistAppleSection("NoticeBar · Tabs · Steps") {
        if (showNotice) MistAppleNoticeBar("这是一条可以关闭的本地示例通知。", dismissLabel = "关闭提醒", onDismiss = { showNotice = false })
        else MistAppleButton("恢复提醒", { showNotice = true }, kind = MistAppleButtonKind.Quiet)
        MistAppleTabs(tabs, activeTab, { activeTab = it; report("已切换 ${tabs.first { tab -> tab.id == it }.title}") })
        Text("当前页面：${tabs.first { it.id == activeTab }.title}", style = MaterialTheme.typography.bodyMedium)
        MistAppleSteps(listOf("选择资料", "编辑内容", "确认完成"), stage, completedLabel = "已完成", currentLabel = "当前", pendingLabel = "未开始")
        MistAppleButton(if (stage < 2) "下一步" else "重新开始", { stage = if (stage < 2) stage + 1 else 0 })
    }
    MistAppleSection("Swiper · PageIndicator", footer = "手势翻页，也可单独使用上一页/下一页按钮；不自动轮播。") {
        MistAppleCarousel(3, "上一页", "下一页", reduceMotion = reduceMotion, pageLabel = { i, n -> "第 $i / $n 页" }) { index ->
            MistAppleCard(listOf("今日", "本周", "已完成")[index], subtitle = "示例内容 ${index + 1}") {
                Text("切换只影响本地可见页，不改变学习数据。")
                MistAppleButton("查看本页", { report("已查看第 ${index + 1} 页") }, kind = MistAppleButtonKind.Secondary)
            }
        }
    }
}

@Composable
private fun MistAppleFormGallery(report: (String) -> Unit) {
    var quantity by rememberSaveable { mutableIntStateOf(2) }
    var rating by rememberSaveable { mutableIntStateOf(3) }
    var slider by rememberSaveable { mutableFloatStateOf(.5f) }
    var code by remember { mutableStateOf("") } // intentionally not saved
    var note by rememberSaveable { mutableStateOf("") }
    var chosen by rememberSaveable { mutableStateOf("b") }
    var path by remember { mutableStateOf(listOf("z", "h")) }
    var range by remember { mutableStateOf(MistAppleDateRange(LocalDate.of(2026, 12, 29), LocalDate.of(2026, 12, 30))) }
    var date by remember { mutableStateOf(MistAppleDateRange(LocalDate.of(2026, 12, 29), LocalDate.of(2026, 12, 29))) }
    var popup by rememberSaveable { mutableStateOf("") }
    val regions = listOf(
        MistAppleTreeOption("z", "浙江", listOf(MistAppleTreeOption("h", "杭州"), MistAppleTreeOption("n", "宁波"))),
        MistAppleTreeOption("s", "上海", listOf(MistAppleTreeOption("p", "浦东"), MistAppleTreeOption("x", "徐汇", enabled = false))),
    )
    val options = listOf(MistAppleChoice("a", "基础"), MistAppleChoice("b", "进阶"), MistAppleChoice("c", "高级", enabled = false))
    val pathNames = path.indices.mapNotNull { i -> MistAppleMobileModels.optionsAt(regions, path.take(i)).firstOrNull { it.id == path[i] }?.title }
    MistAppleSection("Picker · Cascader · DatePicker", footer = "弹层使用临时选择，取消后保留已确认值；禁用选项不可选择。") {
        MistAppleListRow("选择类别", subtitle = options.first { it.id == chosen }.title, onClick = { popup = "picker" }, trailing = { Text("›", Modifier.clearAndSetSemantics {}) })
        MistAppleDivider()
        MistAppleListRow("归属地区", subtitle = pathNames.joinToString(" / "), onClick = { popup = "cascade" }, trailing = { Text("›", Modifier.clearAndSetSemantics {}) })
        MistAppleDivider()
        MistAppleListRow("选择日期", subtitle = date.start.toString(), onClick = { popup = "date" }, trailing = { Text("›", Modifier.clearAndSetSemantics {}) })
        MistAppleDivider()
        MistAppleListRow("选择日期范围", subtitle = "${range.start} — ${range.end}", onClick = { popup = "range" }, trailing = { Text("›", Modifier.clearAndSetSemantics {}) })
    }
    MistAppleSection("Stepper · Slider · Rate") {
        MistAppleStepper("数量", quantity, { quantity = it }, "减一", "加一", minimum = 1, maximum = 9)
        MistAppleSlider("目标进度", slider, { slider = it }, steps = 9)
        Text("满意度：$rating / 5", style = MaterialTheme.typography.labelMedium)
        MistAppleRating(rating, { rating = it }, { "评分 $it 分" })
    }
    MistAppleSection("TextArea · PasscodeInput", footer = "验证码仅为本地测试，不保留或提交真实凭证。") {
        MistAppleTextArea(note, { note = it }, "添加说明", 60)
        MistApplePasscodeInput(code, { code = it }, "示例 6 位数字")
        MistAppleButton("校验位数", { report("示例位数校验通过"); code = "" }, Modifier.fillMaxWidth(), enabled = code.length == 6)
    }
    when (popup) {
        "picker" -> MistApplePicker("选择类别", options, chosen, "确认", "取消", { chosen = it; popup = "" }, { popup = "" })
        "cascade" -> MistAppleCascadePicker("选择地区", regions, path, "上一级", "确认", "取消", { path = it; popup = "" }, { popup = "" })
        "date" -> MistAppleDatePicker("选择日期", date, false, "确认", "取消", "上个月", "下个月", { date = it; popup = "" }, { popup = "" })
        "range" -> MistAppleDatePicker("选择日期范围", range, true, "确认", "取消", "上个月", "下个月", { range = it; popup = "" }, { popup = "" })
    }
}

@Composable
private fun MistAppleListGallery(report: (String) -> Unit) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    var deleted by rememberSaveable { mutableStateOf(false) }
    var confirm by rememberSaveable { mutableStateOf(false) }
    var count by rememberSaveable { mutableIntStateOf(6) }
    var refreshing by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val indexed = listOf("A" to listOf("安静模式", "安全中心"), "B" to listOf("帮助", "备份记录"), "C" to listOf("收藏", "存储"))
        .map { (key, titles) -> MistAppleIndexedSection(key, titles.mapIndexed { i, title -> MistAppleChoice("$key$i", title) }) }
    MistAppleSection("SwipeAction · IndexBar", footer = "水平滑动露出操作，亦可使用更多按钮。删除需要确认且可恢复。") {
        if (deleted) MistAppleButton("恢复示例行", { deleted = false })
        else MistAppleSwipeAction("学习资料示例", "向左滑动或点更多", expanded, { expanded = it },
            listOf(MistAppleRowAction("pin", "收藏"), MistAppleRowAction("delete", "删除", true)),
            { if (it == "delete") confirm = true else report("已收藏本地示例") }, moreLabel = "更多资料操作")
        MistAppleIndexedList(indexed, { report("已选中索引项 $it") })
    }
    MistAppleSection("PullToRefresh · InfiniteScroll", footer = "仅模拟等待、首次加载失败、重试与到末尾；无网络调用。") {
        MistAppleRefreshList(count, refreshing, loading, count < 18, failed,
            onRefresh = {
                if (!refreshing && !loading) scope.launch {
                    refreshing = true; failed = false
                    delay(250); count = 6; refreshing = false
                    report("已刷新合成列表")
                }
            },
            onLoadMore = {
                if (!refreshing && !loading && count < 18) scope.launch {
                    loading = true
                    delay(200)
                    if (count == 6 && !failed) { failed = true; report("已模拟首次分页失败") }
                    else { count = (count + 6).coerceAtMost(18); failed = false }
                    loading = false
                }
            }, retryLabel = if (failed) "重试" else "加载更多", refreshLabel = "下拉刷新 / 手动刷新", loadingLabel = "加载中", endLabel = "已显示全部 18 条",
            modifier = Modifier.fillMaxWidth().height(320.dp)) {
            items((1..count).toList(), key = { it }) { index ->
                MistAppleListRow("第 $index 条资料", subtitle = "本地合成数据")
            }
        }
    }
    if (confirm) MistAppleConfirmDialog("删除示例行？", "仅影响当前示例，可通过恢复按钮撤销。", "删除", "取消",
        onConfirm = { deleted = true; confirm = false }, onDismiss = { confirm = false }, destructive = true)
}

@Composable
private fun MistAppleOverlayGallery(report: (String) -> Unit, reduceMotion: Boolean) {
    var panel by rememberSaveable { mutableStateOf("") }
    var status by rememberSaveable { mutableStateOf("loading") }
    var progress by rememberSaveable { mutableFloatStateOf(.6f) }
    val toast = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    MistAppleSection("ActionSheet · Popup · Dropdown · Toast") {
        MistAppleButton("打开操作面板", { panel = "actions" }, Modifier.fillMaxWidth())
        MistAppleButton("打开底部弹层", { panel = "sheet" }, Modifier.fillMaxWidth(), MistAppleButtonKind.Secondary)
        MistAppleButton("打开中心弹层", { panel = "center" }, Modifier.fillMaxWidth(), MistAppleButtonKind.Secondary)
        MistAppleDropdown("展开排序菜单", listOf(MistAppleChoice("recent", "最近"), MistAppleChoice("name", "名称"), MistAppleChoice("size", "不可用", enabled = false)),
            { report("已选择 $it") })
        MistAppleButton("显示 Toast", { scope.launch { toast.showSnackbar("本地示例已保存", actionLabel = "知道了") } }, Modifier.fillMaxWidth(), MistAppleButtonKind.Quiet)
        MistAppleToastHost(toast)
    }
    MistAppleSection("Loading · Skeleton · Empty · Error · Result · ProgressCircle") {
        MistAppleSegmented(listOf(MistAppleChoice("loading", "加载"), MistAppleChoice("empty", "空态"), MistAppleChoice("error", "失败"), MistAppleChoice("ready", "成功")),
            status, { status = it })
        Spacer(Modifier.height(8.dp))
        when (status) {
            "loading" -> {
                MistAppleLoading("正在加载示例", reduceMotion = reduceMotion)
                MistAppleSkeleton("占位结构")
            }
            "empty" -> MistAppleResult("暂无记录", "这是空列表，而不是网络故障。", MistAppleFeedbackTone.Info, actionLabel = "生成示例", onAction = { status = "ready" })
            "error" -> MistAppleResult("加载失败", "重试可以恢复示例状态。", MistAppleFeedbackTone.Error, actionLabel = "重试", onAction = { status = "ready" })
            else -> MistAppleResult("处理成功", "显示的全部为合成示例。", MistAppleFeedbackTone.Success)
        }
        MistAppleCircularProgress("圆形进度", progress, reduceMotion = reduceMotion)
        MistAppleButton("提高进度", { progress = if (progress >= 1f) 0f else (progress + .2f).coerceAtMost(1f) }, kind = MistAppleButtonKind.Secondary)
    }
    when (panel) {
        "actions" -> MistAppleActionSheet("更多操作", listOf(MistAppleRowAction("share", "模拟分享"), MistAppleRowAction("copy", "复制示例名称")), "取消",
            { report("已触发本地操作：$it") }, { panel = "" })
        "sheet" -> MistAppleBottomSheet("可滚动面板", "关闭", { panel = "" }) {
            MistAppleListRow("示例条目", subtitle = "由原生 ModalBottomSheet 管理安全区、焦点和返回。")
        }
        "center" -> MistAppleCenteredPopup("中心弹层", "关闭", { panel = "" }) {
            Text("关闭、系统返回和点击遮罩只退出本地弹层。")
        }
    }
}