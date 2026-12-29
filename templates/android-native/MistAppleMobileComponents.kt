@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package mist.apple.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Mobile feature set inspired by Ant Design Mobile; HIG palette and native Compose semantics. */
@Composable
fun MistAppleBadge(label: String, modifier: Modifier = Modifier, tone: MistAppleFeedbackTone = MistAppleFeedbackTone.Info) {
    val p = LocalMistApplePalette.current
    val color = when (tone) {
        MistAppleFeedbackTone.Info -> p.link
        MistAppleFeedbackTone.Success -> p.success
        MistAppleFeedbackTone.Warning -> p.warning
        MistAppleFeedbackTone.Error -> p.danger
    }
    Surface(modifier, shape = RoundedCornerShape(50), border = BorderStroke(1.dp, color), color = p.card) {
        Text(label, Modifier.padding(horizontal = 8.dp, vertical = 3.dp), color = color, style = MaterialTheme.typography.labelMedium)
    }
}

/** A visible textual fallback; native image content is host-provided, with an optional description. */
@Composable
fun MistAppleAvatar(initials: String, modifier: Modifier = Modifier, description: String? = null, content: (@Composable () -> Unit)? = null) {
    val p = LocalMistApplePalette.current
    Surface(modifier.size(48.dp).then(if (description != null) Modifier.semantics { contentDescription = description } else Modifier),
        shape = CircleShape, color = p.tint, contentColor = p.text) {
        Box(contentAlignment = Alignment.Center) {
            if (content != null) content() else Text(initials.take(3), fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
fun MistAppleCard(title: String, modifier: Modifier = Modifier, subtitle: String? = null, content: @Composable ColumnScope.() -> Unit) {
    val p = LocalMistApplePalette.current
    Surface(modifier.fillMaxWidth(), color = p.card, shape = RoundedCornerShape(MistAppleDimensions.radius18), border = BorderStroke(1.dp, p.border)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.titleMedium, color = p.text)
            if (subtitle != null) Text(subtitle, color = p.muted)
            content()
        }
    }
}

@Composable
fun MistAppleNoticeBar(message: String, modifier: Modifier = Modifier, dismissLabel: String = "Dismiss", onDismiss: (() -> Unit)? = null) {
    val p = LocalMistApplePalette.current
    Surface(modifier.fillMaxWidth(), shape = RoundedCornerShape(MistAppleDimensions.radius12), color = p.tint) {
        Row(Modifier.padding(horizontal = 12.dp, vertical = 4.dp).heightIn(min = MistAppleDimensions.minTouch),
            verticalAlignment = Alignment.CenterVertically) {
            Text(message, Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite }, color = p.text)
            if (onDismiss != null) MistAppleIconButton(dismissLabel, onDismiss) { Text("×", color = p.text) }
        }
    }
}

@Composable
fun MistAppleTagRow(tags: List<String>, modifier: Modifier = Modifier) {
    LazyRow(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        items(tags) { MistAppleBadge(it) }
    }
}

/** User-directed pager, no autoplay; real horizontal paging and keyboard-accessible previous/next controls. */
@Composable
fun MistAppleCarousel(pageCount: Int, previousLabel: String, nextLabel: String, modifier: Modifier = Modifier,
    reduceMotion: Boolean = false, pageLabel: (Int, Int) -> String = { index, count -> "$index / $count" }, page: @Composable (Int) -> Unit) {
    if (pageCount <= 0) return
    val state = rememberPagerState(pageCount = { pageCount })
    val scope = rememberCoroutineScope()
    val current = state.currentPage.coerceIn(0, pageCount - 1)
    fun move(to: Int) = scope.launch {
        if (reduceMotion) state.scrollToPage(to) else state.animateScrollToPage(to)
    }
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        HorizontalPager(state, modifier = Modifier.fillMaxWidth()) { page(it) }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            MistAppleIconButton(previousLabel, onClick = { move(current - 1) }, enabled = current > 0) { Text("‹") }
            Text(pageLabel(current + 1, pageCount), Modifier.semantics { liveRegion = LiveRegionMode.Polite }, color = LocalMistApplePalette.current.muted)
            MistAppleIconButton(nextLabel, onClick = { move(current + 1) }, enabled = current < pageCount - 1) { Text("›") }
        }
    }
}

@Composable
fun MistAppleSteps(steps: List<String>, activeIndex: Int, modifier: Modifier = Modifier, completedLabel: String = "Completed", pendingLabel: String = "Pending", currentLabel: String = "Current") {
    val p = LocalMistApplePalette.current
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        steps.forEachIndexed { index, title ->
            Row(Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                Surface(Modifier.size(32.dp), shape = CircleShape, color = if (index <= activeIndex) p.tint else p.well) {
                    Box(contentAlignment = Alignment.Center) { Text(if (index < activeIndex) "✓" else "${index + 1}", color = p.text, modifier = Modifier.clearAndSetSemantics {}) }
                }
                Column(Modifier.weight(1f)) {
                    Text(title, color = p.text)
                    Text(when { index < activeIndex -> completedLabel; index == activeIndex -> currentLabel; else -> pendingLabel }, color = p.muted, style = MaterialTheme.typography.labelMedium)
                }
            }
        }
    }
}

/** Separate "show actions" button is also the non-gesture alternative for accessibility. */
data class MistAppleRowAction(val id: String, val label: String, val destructive: Boolean = false)
@Composable
fun MistAppleSwipeAction(title: String, subtitle: String?, expanded: Boolean, onExpandedChange: (Boolean) -> Unit,
    actions: List<MistAppleRowAction>, onAction: (String) -> Unit, modifier: Modifier = Modifier, moreLabel: String = "Actions") {
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val threshold = with(LocalDensity.current) { 28.dp.toPx() }
    val latest by rememberUpdatedState(onExpandedChange)
    Column(modifier.fillMaxWidth().pointerInput(rtl, threshold) {
        var total = 0f
        detectHorizontalDragGestures(
            onDragStart = { total = 0f },
            onHorizontalDrag = { change, amount -> change.consume(); total += amount },
            onDragEnd = { if (kotlin.math.abs(total) >= threshold) latest(if (rtl) total > 0 else total < 0) },
            onDragCancel = { total = 0f },
        )
    }) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            MistAppleListRow(title, modifier = Modifier.weight(1f), subtitle = subtitle)
            MistAppleIconButton(moreLabel, { onExpandedChange(!expanded) }) { Text(if (expanded) "⌃" else "•••") }
        }
        if (expanded) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                actions.forEach { action ->
                    MistAppleButton(action.label, { onExpandedChange(false); onAction(action.id) },
                        kind = if (action.destructive) MistAppleButtonKind.Destructive else MistAppleButtonKind.Quiet)
                }
            }
        }
    }
}

/** Indexed sections use native lazy scroll plus visible index buttons ( TalkBack/keyboard equivalent ). */
data class MistAppleIndexedSection(val label: String, val items: List<MistAppleChoice>)
@Composable
fun MistAppleIndexedList(sections: List<MistAppleIndexedSection>, onSelected: (String) -> Unit, modifier: Modifier = Modifier) {
    val state = rememberLazyListState()
    val scope = rememberCoroutineScope()
    val p = LocalMistApplePalette.current
    val offsets = sections.indices.map { index -> sections.take(index).sumOf { it.items.size + 1 } }
    Column(modifier.heightIn(min = 240.dp, max = 420.dp)) {
        LazyRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            items(sections.indices.toList()) { index ->
                MistAppleButton(sections[index].label, { scope.launch { state.scrollToItem(offsets[index]) } }, kind = MistAppleButtonKind.Quiet)
            }
        }
        LazyColumn(Modifier.fillMaxWidth().weight(1f), state = state) {
            sections.forEachIndexed { index, section ->
                item(key = "header:$index") {
                    Text(section.label, Modifier.fillMaxWidth().background(p.well).padding(8.dp).semantics { heading() }, color = p.muted)
                }
                items(section.items, key = { "item:$index:${it.id}" }) { item ->
                    MistAppleListRow(item.title, subtitle = item.subtitle, enabled = item.enabled, onClick = { onSelected(item.id) })
                    MistAppleDivider()
                }
            }
        }
    }
}

/**
 * Host owns request, refresh and retry functions; no side effects on composition other than
 * one near-end pagination request per new data count. Use a separate key for a new query.
 */
@Composable
fun MistAppleRefreshList(itemCount: Int, refreshing: Boolean, loadingMore: Boolean, hasMore: Boolean, loadFailed: Boolean,
    onRefresh: () -> Unit, onLoadMore: () -> Unit, modifier: Modifier = Modifier,
    retryLabel: String = "Retry", refreshLabel: String = "Refresh", loadingLabel: String = "Loading", endLabel: String = "All items loaded",
    content: LazyListScope.() -> Unit) {
    val state = rememberLazyListState()
    var requestedCount by remember { mutableIntStateOf(-1) }
    val nearEnd by remember(itemCount) { derivedStateOf {
        itemCount > 0 && (state.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: -1) >= itemCount - 2
    } }
    LaunchedEffect(nearEnd, itemCount, refreshing, loadingMore, hasMore, loadFailed) {
        if (!refreshing && nearEnd && hasMore && !loadingMore && !loadFailed && requestedCount != itemCount) {
            requestedCount = itemCount
            onLoadMore()
        }
    }
    PullToRefreshBox(isRefreshing = refreshing, onRefresh = {
        requestedCount = -1
        onRefresh()
    }, modifier = modifier.fillMaxWidth().heightIn(min = 200.dp, max = 420.dp)) {
        LazyColumn(state = state, modifier = Modifier.fillMaxWidth()) {
            item(key = "mist.refresh") {
                MistAppleButton("↻  " + refreshLabel, onClick = { requestedCount = -1; onRefresh() },
                    enabled = !refreshing, kind = MistAppleButtonKind.Quiet)
            }
            content()
            item(key = "mist.pagination") {
                when {
                    loadingMore -> MistAppleProgress(loadingLabel, null)
                    loadFailed || hasMore -> MistAppleButton(retryLabel, onClick = { requestedCount = itemCount; onLoadMore() }, enabled = !refreshing)
                    else -> Text(endLabel, Modifier.fillMaxWidth().padding(12.dp), textAlign = TextAlign.Center, color = LocalMistApplePalette.current.muted)
                }
            }
        }
    }
}
/** Controlled value; editing draft is staged in the picker and cancelled on dismiss. */
@Composable
fun MistApplePicker(title: String, options: List<MistAppleChoice>, selectedId: String?, confirmLabel: String,
    cancelLabel: String, onSelect: (String) -> Unit, onDismiss: () -> Unit) {
    var draft by remember(selectedId) { mutableStateOf(selectedId) }
    val p = LocalMistApplePalette.current
    AlertDialog(onDismissRequest = onDismiss, title = { Text(title, Modifier.semantics { heading() }) },
        text = { Column(Modifier.heightIn(max = 280.dp).verticalScroll(rememberScrollState())) {
            MistAppleChoiceGroup(options, draft?.let { setOf(it) } ?: emptySet(), { draft = it.firstOrNull() })
        } },
        confirmButton = { MistAppleButton(confirmLabel, { draft?.let(onSelect) }, enabled = options.any { it.id == draft && it.enabled }) },
        dismissButton = { MistAppleButton(cancelLabel, onDismiss, kind = MistAppleButtonKind.Quiet) },
        containerColor = p.card, shape = RoundedCornerShape(MistAppleDimensions.radius18))
}

/** CascadePicker / Cascader / TreeSelect share one enabled-path model; only leaf paths commit. */
@Composable
fun MistAppleCascadePicker(title: String, roots: List<MistAppleTreeOption>, selectedPath: List<String>,
    backLabel: String, confirmLabel: String, cancelLabel: String, onSelect: (List<String>) -> Unit, onDismiss: () -> Unit) {
    var draft by remember(roots, selectedPath) { mutableStateOf(MistAppleMobileModels.validPath(roots, selectedPath)) }
    val remaining = MistAppleMobileModels.optionsAt(roots, draft)
    val leaf = draft.isNotEmpty() && remaining.isEmpty()
    AlertDialog(onDismissRequest = onDismiss, title = { Text(title, Modifier.semantics { heading() }) },
        text = { Column(Modifier.heightIn(max = 300.dp).verticalScroll(rememberScrollState())) {
            if (draft.isNotEmpty()) {
                val labels = draft.indices.mapNotNull { i -> MistAppleMobileModels.optionsAt(roots, draft.take(i)).firstOrNull { it.id == draft[i] }?.title }
                Text(labels.joinToString(" / "), color = LocalMistApplePalette.current.muted)
                MistAppleButton(backLabel, { draft = draft.dropLast(1) }, kind = MistAppleButtonKind.Quiet)
            }
            remaining.forEach { option ->
                MistAppleListRow(option.title, enabled = option.enabled, onClick = { draft = draft + option.id },
                    trailing = { Text("›", Modifier.clearAndSetSemantics {}) })
            }
        } },
        confirmButton = { MistAppleButton(confirmLabel, { onSelect(draft) }, enabled = leaf) },
        dismissButton = { MistAppleButton(cancelLabel, onDismiss, kind = MistAppleButtonKind.Quiet) },
        containerColor = LocalMistApplePalette.current.card, shape = RoundedCornerShape(MistAppleDimensions.radius18))
}

/**
 * Calendar/DatePicker view. LocalDate avoids UTC timestamp drift. Day names, labels and
 * date formatting are supplied by the host. Narrow or large-font screens switch to linear days.
 */
@Composable
fun MistAppleCalendar(month: YearMonth, range: MistAppleDateRange, onMonthChange: (YearMonth) -> Unit,
    onDateSelected: (LocalDate) -> Unit, previousLabel: String, nextLabel: String, modifier: Modifier = Modifier,
    minimum: LocalDate? = null, maximum: LocalDate? = null, weekStartsOn: Int = 1, weekdays: List<String> = listOf("M", "T", "W", "T", "F", "S", "S"),
    monthLabel: (YearMonth) -> String = { it.format(DateTimeFormatter.ofPattern("LLLL yyyy", Locale.getDefault())) },
    dayLabel: (LocalDate) -> String = { it.format(DateTimeFormatter.ofPattern("yyyy-MM-dd", Locale.getDefault())) }) {
    require(weekStartsOn in 1..7 && weekdays.size == 7)
    val p = LocalMistApplePalette.current
    val cells = remember(month, weekStartsOn) { MistAppleMobileModels.monthCells(month, weekStartsOn) }
    val fontScale = LocalDensity.current.fontScale
    val daysHeader = List(7) { weekdays[(weekStartsOn - 1 + it) % 7] }
    val monthBefore = month.minusMonths(1)
    val monthAfter = month.plusMonths(1)
    val canPrevious = minimum == null || monthBefore.atEndOfMonth() >= minimum
    val canNext = maximum == null || monthAfter.atDay(1) <= maximum
    fun inRange(date: LocalDate): Boolean {
        val start = range.start ?: return false
        val end = range.end ?: start
        return date in start..end
    }
    @Composable fun Day(date: LocalDate, item: Modifier, linear: Boolean) {
        val enabled = (minimum == null || date >= minimum) && (maximum == null || date <= maximum)
        val selected = inRange(date)
        Box(item.heightIn(min = MistAppleDimensions.minTouch).background(
            if (selected) p.tint else Color.Transparent, RoundedCornerShape(MistAppleDimensions.radius10))
            .selectable(selected, enabled = enabled, role = Role.Button, onClick = { onDateSelected(date) })
            .semantics { contentDescription = dayLabel(date) }, contentAlignment = Alignment.Center) {
            Text(if (linear) dayLabel(date) else date.dayOfMonth.toString(), color = if (enabled) p.text else p.muted,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal, modifier = Modifier.clearAndSetSemantics {})
        }
    }
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val linear = maxWidth < MistAppleDimensions.minTouch * 7 || fontScale >= 1.3f
        Column(Modifier.fillMaxWidth()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                MistAppleIconButton(previousLabel, { onMonthChange(monthBefore) }, enabled = canPrevious) { Text("‹", color = p.primary) }
                Text(monthLabel(month), Modifier.weight(1f).semantics { heading() }, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
                MistAppleIconButton(nextLabel, { onMonthChange(monthAfter) }, enabled = canNext) { Text("›", color = p.primary) }
            }
            if (linear) {
                LazyColumn(Modifier.fillMaxWidth().heightIn(max = 300.dp)) {
                    items(cells.mapNotNull { it.date }) { date -> Day(date, Modifier.fillMaxWidth(), true) }
                }
            } else {
                Row(Modifier.fillMaxWidth()) {
                    daysHeader.forEach { label -> Text(label, Modifier.weight(1f), textAlign = TextAlign.Center, color = p.muted) }
                }
                cells.chunked(7).forEach { week ->
                    Row(Modifier.fillMaxWidth().selectableGroup()) {
                        week.forEach { cell ->
                            if (cell.date != null) Day(cell.date, Modifier.weight(1f), false)
                            else Spacer(Modifier.weight(1f).height(MistAppleDimensions.minTouch))
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun MistAppleDatePicker(title: String, initial: MistAppleDateRange, rangeMode: Boolean, confirmLabel: String, cancelLabel: String,
    previousLabel: String, nextLabel: String, onConfirm: (MistAppleDateRange) -> Unit, onDismiss: () -> Unit,
    minimum: LocalDate? = null, maximum: LocalDate? = null) {
    var draft by remember(initial) { mutableStateOf(initial) }
    var month by remember(initial) { mutableStateOf(YearMonth.from(initial.start ?: LocalDate.now())) }
    AlertDialog(onDismissRequest = onDismiss, title = { Text(title, Modifier.semantics { heading() }) },
        text = { MistAppleCalendar(month, draft, { month = it }, { date ->
            draft = if (rangeMode) MistAppleMobileModels.pickDate(draft, date, minimum, maximum) else MistAppleDateRange(date, date)
        }, previousLabel, nextLabel, minimum = minimum, maximum = maximum) },
        confirmButton = { MistAppleButton(confirmLabel, { onConfirm(draft) }, enabled = draft.start != null && (!rangeMode || draft.end != null)) },
        dismissButton = { MistAppleButton(cancelLabel, onDismiss, kind = MistAppleButtonKind.Quiet) },
        containerColor = LocalMistApplePalette.current.card, shape = RoundedCornerShape(MistAppleDimensions.radius18))
}

@Composable
fun MistAppleTextArea(value: String, onChange: (String) -> Unit, label: String, maximumLength: Int,
    modifier: Modifier = Modifier, counterLabel: (Int, Int) -> String = { n, max -> "$n / $max" }) {
    require(maximumLength > 0)
    Column(modifier.fillMaxWidth(), horizontalAlignment = Alignment.End) {
        OutlinedTextField(value, { onChange(MistAppleMobileModels.limitCodePoints(it, maximumLength)) }, Modifier.fillMaxWidth(),
            label = { Text(label) }, minLines = 3, maxLines = 6, shape = RoundedCornerShape(MistAppleDimensions.radius12))
        Text(counterLabel(value.codePointCount(0, value.length), maximumLength), style = MaterialTheme.typography.labelMedium, color = LocalMistApplePalette.current.muted)
    }
}

@Composable
fun MistApplePasscodeInput(value: String, onChange: (String) -> Unit, label: String, length: Int = 6, modifier: Modifier = Modifier,
    countLabel: (Int, Int) -> String = { n, max -> "$n / $max" }) {
    require(length in 1..16)
    val normalized = MistAppleMobileModels.passcode(value, length)
    OutlinedTextField(normalized, { onChange(MistAppleMobileModels.passcode(it, length)) },
        modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch),
        label = { Text(label) }, supportingText = { Text(countLabel(normalized.length, length)) },
        singleLine = true, visualTransformation = PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
        shape = RoundedCornerShape(MistAppleDimensions.radius12))
}

@Composable
fun MistAppleStepper(label: String, value: Int, onChange: (Int) -> Unit, decrementLabel: String, incrementLabel: String,
    modifier: Modifier = Modifier, minimum: Int = 0, maximum: Int = 100, step: Int = 1) {
    require(minimum <= maximum && step > 0)
    val safeValue = value.coerceIn(minimum, maximum)
    val p = LocalMistApplePalette.current
    Row(modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(label, Modifier.weight(1f), color = p.text)
        MistAppleIconButton(decrementLabel, { onChange(MistAppleMobileModels.step(safeValue, -step, minimum, maximum)) }, enabled = safeValue > minimum) { Text("−", color = p.primary) }
        Text(safeValue.toString(), Modifier.padding(horizontal = 6.dp).semantics { liveRegion = LiveRegionMode.Polite })
        MistAppleIconButton(incrementLabel, { onChange(MistAppleMobileModels.step(safeValue, step, minimum, maximum)) }, enabled = safeValue < maximum) { Text("+", color = p.primary) }
    }
}

@Composable
fun MistAppleSlider(label: String, value: Float, onChange: (Float) -> Unit, modifier: Modifier = Modifier, range: ClosedFloatingPointRange<Float> = 0f..1f,
    steps: Int = 0, valueLabel: (Float) -> String = { "${(it * 100).toInt()}%" }, enabled: Boolean = true) {
    require(range.start.isFinite() && range.endInclusive.isFinite() && range.start < range.endInclusive && steps >= 0)
    val bounded = if (value.isFinite()) value.coerceIn(range.start, range.endInclusive) else range.start
    Column(modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, Modifier.weight(1f), color = LocalMistApplePalette.current.text)
            Text(valueLabel(bounded), color = LocalMistApplePalette.current.muted)
        }
        Slider(bounded, onValueChange = onChange, modifier = Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch)
            .semantics { contentDescription = label }, valueRange = range, steps = steps, enabled = enabled)
    }
}

/** Native selection semantics; large fonts/narrow layouts switch to a vertically stacked list. */
@Composable
fun MistAppleRating(value: Int, onChange: (Int) -> Unit, ratingLabel: (Int) -> String, modifier: Modifier = Modifier, maximum: Int = 5) {
    require(maximum in 1..10)
    val p = LocalMistApplePalette.current
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val small = maxWidth < MistAppleDimensions.minTouch * maximum || LocalDensity.current.fontScale >= 1.3f
        val control: @Composable (Int, Modifier) -> Unit = { star, mod ->
            Box(mod.heightIn(min = MistAppleDimensions.minTouch).selectable(star == value, role = Role.RadioButton,
                onClick = { onChange(star) }).semantics { contentDescription = ratingLabel(star) },
                contentAlignment = Alignment.Center) {
                Text(if (star <= value) "★" else "☆", Modifier.clearAndSetSemantics {}, color = if (star <= value) p.link else p.muted, style = MaterialTheme.typography.titleLarge)
            }
        }
        if (small) Column(Modifier.selectableGroup()) { (1..maximum).forEach { control(it, Modifier.fillMaxWidth()) } }
        else Row(Modifier.fillMaxWidth().selectableGroup()) { (1..maximum).forEach { control(it, Modifier.weight(1f)) } }
    }
}
/** Modal sheet uses the native Material3 dialog, focus, scrim and Back dismissal. */
@Composable
fun MistAppleBottomSheet(title: String, cancelLabel: String, onDismiss: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = LocalMistApplePalette.current.card,
        shape = RoundedCornerShape(topStart = MistAppleDimensions.radius18, topEnd = MistAppleDimensions.radius18)) {
        Column(Modifier.fillMaxWidth().heightIn(max = 480.dp).verticalScroll(rememberScrollState())
            .padding(horizontal = MistAppleDimensions.gutter, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
            content()
            MistAppleButton(cancelLabel, onDismiss, modifier = Modifier.fillMaxWidth(), kind = MistAppleButtonKind.Secondary)
        }
    }
}

@Composable
fun MistAppleActionSheet(title: String, actions: List<MistAppleRowAction>, cancelLabel: String, onAction: (String) -> Unit, onDismiss: () -> Unit) {
    MistAppleBottomSheet(title, cancelLabel, onDismiss) {
        actions.forEach { action ->
            MistAppleButton(action.label, { onAction(action.id); onDismiss() }, Modifier.fillMaxWidth(),
                if (action.destructive) MistAppleButtonKind.Destructive else MistAppleButtonKind.Quiet)
        }
    }
}

/** CenterPopup/Modal/Mask; choose Dialog when host needs expandable, arbitrary contents. */
@Composable
fun MistAppleCenteredPopup(title: String, closeLabel: String, onDismiss: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    AlertDialog(onDismissRequest = onDismiss, title = { Text(title, Modifier.semantics { heading() }) },
        text = { Column(Modifier.heightIn(max = 360.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp), content = content) },
        confirmButton = { MistAppleButton(closeLabel, onDismiss) },
        containerColor = LocalMistApplePalette.current.card, shape = RoundedCornerShape(MistAppleDimensions.radius18))
}

/** Dropdown/PopoverMenu: material Popup positions around anchor; native dismissal and focus. */
@Composable
fun MistAppleDropdown(label: String, options: List<MistAppleChoice>, onOption: (String) -> Unit, modifier: Modifier = Modifier) {
    var expanded by remember { mutableStateOf(false) }
    Box(modifier) {
        MistAppleButton(label, { expanded = true }, kind = MistAppleButtonKind.Secondary)
        DropdownMenu(expanded, onDismissRequest = { expanded = false }) {
            options.forEach { option ->
                DropdownMenuItem(text = { Text(option.title) }, enabled = option.enabled,
                    onClick = { expanded = false; onOption(option.id) },
                    modifier = Modifier.heightIn(min = MistAppleDimensions.minTouch))
            }
        }
    }
}

@Composable
fun MistAppleTabs(choices: List<MistAppleChoice>, selectedId: String, onSelected: (String) -> Unit, modifier: Modifier = Modifier) {
    val p = LocalMistApplePalette.current
    val selectedIndex = choices.indexOfFirst { it.id == selectedId }
    if (choices.isEmpty()) return
    ScrollableTabRow(selectedTabIndex = selectedIndex.coerceAtLeast(0), modifier = modifier.fillMaxWidth(),
        containerColor = p.card, contentColor = p.text, edgePadding = 0.dp) {
        choices.forEach { choice ->
            Tab(choice.id == selectedId, { onSelected(choice.id) },
                enabled = choice.enabled, modifier = Modifier.heightIn(min = MistAppleDimensions.minTouch),
                selectedContentColor = p.link, unselectedContentColor = p.muted,
                text = { Text(choice.title) })
        }
    }
}

/** Indeterminate loading is replaced by a fixed progress display when Reduce Motion is requested. */
@Composable
fun MistAppleLoading(label: String, modifier: Modifier = Modifier, reduceMotion: Boolean = false) {
    val p = LocalMistApplePalette.current
    Row(modifier.fillMaxWidth().padding(8.dp).semantics { liveRegion = LiveRegionMode.Polite }, horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
        if (reduceMotion) Text("•••", Modifier.clearAndSetSemantics {}, color = p.primary)
        else CircularProgressIndicator(Modifier.size(24.dp).clearAndSetSemantics {}, color = p.primary, strokeWidth = 2.dp)
        Text(label, color = p.text)
    }
}

@Composable
fun MistAppleSkeleton(label: String, modifier: Modifier = Modifier, rows: Int = 3) {
    val p = LocalMistApplePalette.current
    Column(modifier.fillMaxWidth().semantics { contentDescription = label; liveRegion = LiveRegionMode.Polite },
        verticalArrangement = Arrangement.spacedBy(8.dp)) {
        repeat(rows.coerceIn(1, 10)) { i ->
            Box(Modifier.fillMaxWidth(if (i % 2 == 0) 1f else .65f).height(18.dp)
                .background(p.well, RoundedCornerShape(5.dp)).clearAndSetSemantics {})
        }
    }
}

@Composable
fun MistAppleResult(title: String, message: String, tone: MistAppleFeedbackTone, modifier: Modifier = Modifier, actionLabel: String? = null, onAction: (() -> Unit)? = null) {
    MistAppleFeedback(title, message, tone, modifier, actionLabel, onAction)
}

@Suppress("DEPRECATION")
@Composable
fun MistAppleCircularProgress(label: String, value: Float?, modifier: Modifier = Modifier, reduceMotion: Boolean = false) {
    val p = LocalMistApplePalette.current
    val bounded = value?.takeIf(Float::isFinite)?.coerceIn(0f, 1f)
    Row(modifier, horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
        if (bounded != null) CircularProgressIndicator(progress = bounded, modifier = Modifier.size(44.dp).semantics { contentDescription = label }, color = p.primary)
        else if (reduceMotion) Text("•••", Modifier.clearAndSetSemantics {}, color = p.primary)
        else CircularProgressIndicator(Modifier.size(44.dp).semantics { contentDescription = label }, color = p.primary)
        Text(label + (bounded?.let { " ${(it * 100).toInt()}%" } ?: ""), color = p.text)
    }
}

/** Host creates a SnackbarHostState and calls its suspend showSnackbar; no hidden timers or globals. */
@Composable
fun MistAppleToastHost(state: SnackbarHostState, modifier: Modifier = Modifier) {
    val p = LocalMistApplePalette.current
    SnackbarHost(state, modifier = modifier) { data ->
        Snackbar(data, shape = RoundedCornerShape(MistAppleDimensions.radius12),
            containerColor = p.card, contentColor = p.text, actionColor = p.link)
    }
}
/** Native fixed/adaptive grid with content slots, avoiding another layout dependency. */
@Composable
fun MistAppleGrid(count: Int, modifier: Modifier = Modifier, columns: Int = 2, content: @Composable (Int) -> Unit) {
    require(columns in 1..6)
    val fontScale = LocalDensity.current.fontScale
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val actual = if (fontScale >= 1.3f) 1 else minOf(columns, (maxWidth / 140.dp).toInt().coerceAtLeast(1))
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            (0 until count.coerceAtLeast(0)).chunked(actual).forEach { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    row.forEach { index -> Box(Modifier.weight(1f)) { content(index) } }
                    repeat(actual - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
    }
}

data class MistAppleMediaItem(val id: String, val title: String)

/**
 * Native image attachment cells; host supplies real Image/vector/AsyncImage content and
 * opens the Android Photo Picker/permission flow. This never reads files or uploads them.
 */
@Composable
fun MistAppleMediaGrid(items: List<MistAppleMediaItem>, onPreview: (String) -> Unit, modifier: Modifier = Modifier,
    addLabel: String = "Add", removeLabel: (String) -> String = { "Remove $it" }, onAdd: (() -> Unit)? = null,
    onRemove: ((String) -> Unit)? = null, media: @Composable (MistAppleMediaItem) -> Unit) {
    val p = LocalMistApplePalette.current
    MistAppleGrid(items.size + if (onAdd != null) 1 else 0, modifier, columns = 2) { index ->
        if (index == items.size) {
            MistAppleButton(addLabel, { onAdd?.invoke() }, Modifier.fillMaxWidth().heightIn(min = 80.dp), kind = MistAppleButtonKind.Secondary)
        } else {
            val item = items[index]
            Column(Modifier.fillMaxWidth()) {
                Surface(Modifier.fillMaxWidth().heightIn(min = 80.dp).clickable(role = Role.Button, onClick = { onPreview(item.id) }),
                    color = p.well, shape = RoundedCornerShape(MistAppleDimensions.radius12)) {
                    Box(contentAlignment = Alignment.Center) {
                        Column(Modifier.padding(8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                            media(item)
                            Text(item.title, textAlign = TextAlign.Center, style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }
                if (onRemove != null) MistAppleButton(removeLabel(item.title), { onRemove(item.id) }, Modifier.fillMaxWidth(), kind = MistAppleButtonKind.Destructive)
            }
        }
    }
}

@Composable
fun MistAppleMediaViewer(item: MistAppleMediaItem, closeLabel: String, onDismiss: () -> Unit, preview: @Composable () -> Unit) {
    MistAppleCenteredPopup(item.title, closeLabel, onDismiss, content = { Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { preview() } })
}

/** Floating actions should live in host scaffold's floatingActionButton slot. */
@Composable
fun MistAppleFloatingAction(label: String, onClick: () -> Unit, modifier: Modifier = Modifier, icon: @Composable () -> Unit) {
    val p = LocalMistApplePalette.current
    FloatingActionButton(onClick, modifier.sizeIn(minWidth = MistAppleDimensions.minTouch, minHeight = MistAppleDimensions.minTouch)
        .semantics { contentDescription = label }, shape = CircleShape, containerColor = p.primary, contentColor = p.onPrimary) {
        Box(Modifier.clearAndSetSemantics {}) { icon() }
    }
}