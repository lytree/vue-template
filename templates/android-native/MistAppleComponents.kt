package mist.apple.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/**
 * Native Material 3 components using shared MIST Apple-HIG design tokens.
 * Host owns navigation, business state, persistence, permissions and translations.
 * No Apple fonts, icon frameworks, WebView or additional component dependencies.
 */
val LocalMistApplePalette = staticCompositionLocalOf { MistAppleLight }

@Composable
fun MistAppleComponentTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    palette: MistApplePalette = if (darkTheme) MistAppleDark else MistAppleLight,
    content: @Composable () -> Unit,
) {
    val colors = if (darkTheme) darkColorScheme(
        primary = palette.primary, onPrimary = palette.onPrimary,
        primaryContainer = palette.tint, onPrimaryContainer = palette.text,
        secondary = palette.link, onSecondary = palette.onPrimary,
        secondaryContainer = palette.highlight, onSecondaryContainer = palette.text,
        background = palette.canvas, onBackground = palette.text,
        surface = palette.card, onSurface = palette.text,
        surfaceVariant = palette.well, onSurfaceVariant = palette.muted,
        outline = palette.outline, outlineVariant = palette.border,
        error = palette.danger, errorContainer = palette.well, onErrorContainer = palette.danger,
    ) else lightColorScheme(
        primary = palette.primary, onPrimary = palette.onPrimary,
        primaryContainer = palette.tint, onPrimaryContainer = palette.text,
        secondary = palette.link, onSecondary = palette.onPrimary,
        secondaryContainer = palette.highlight, onSecondaryContainer = palette.text,
        background = palette.canvas, onBackground = palette.text,
        surface = palette.card, onSurface = palette.text,
        surfaceVariant = palette.well, onSurfaceVariant = palette.muted,
        outline = palette.outline, outlineVariant = palette.border,
        error = palette.danger, errorContainer = palette.well, onErrorContainer = palette.danger,
    )
    val typography = Typography(
        titleLarge = TextStyle(fontSize = MistAppleDimensions.heading, fontWeight = FontWeight.SemiBold),
        titleMedium = TextStyle(fontSize = MistAppleDimensions.headline, fontWeight = FontWeight.SemiBold),
        bodyLarge = TextStyle(fontSize = MistAppleDimensions.body),
        bodyMedium = TextStyle(fontSize = MistAppleDimensions.subhead),
        labelLarge = TextStyle(fontSize = MistAppleDimensions.subhead, fontWeight = FontWeight.Medium),
        labelMedium = TextStyle(fontSize = MistAppleDimensions.footnote),
        labelSmall = TextStyle(fontSize = MistAppleDimensions.caption),
    )
    CompositionLocalProvider(LocalMistApplePalette provides palette) {
        MaterialTheme(colorScheme = colors, typography = typography, content = content)
    }
}

enum class MistAppleButtonKind { Primary, Secondary, Quiet, Destructive }

@Composable
fun MistAppleButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    kind: MistAppleButtonKind = MistAppleButtonKind.Primary,
    enabled: Boolean = true,
) {
    val palette = LocalMistApplePalette.current
    val touch = modifier.sizeIn(minWidth = MistAppleDimensions.minTouch, minHeight = MistAppleDimensions.minTouch)
    val shape = RoundedCornerShape(MistAppleDimensions.radius14)
    when (kind) {
        MistAppleButtonKind.Primary -> Button(
            onClick = onClick, enabled = enabled, modifier = touch, shape = shape,
            colors = ButtonDefaults.buttonColors(containerColor = palette.primary, contentColor = palette.onPrimary),
        ) { Text(label) }
        MistAppleButtonKind.Secondary -> OutlinedButton(
            onClick = onClick, enabled = enabled, modifier = touch, shape = shape,
            border = BorderStroke(1.dp, if (enabled) palette.outline else palette.border),
        ) { Text(label) }
        MistAppleButtonKind.Quiet -> TextButton(onClick = onClick, enabled = enabled, modifier = touch) { Text(label) }
        MistAppleButtonKind.Destructive -> TextButton(
            onClick = onClick, enabled = enabled, modifier = touch,
            colors = ButtonDefaults.textButtonColors(contentColor = palette.danger),
        ) { Text(label) }
    }
}

/** Icon is a caller-provided native vector/image. Its semantics are superseded by label. */
@Composable
fun MistAppleIconButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: @Composable () -> Unit,
) {
    IconButton(
        onClick = onClick, enabled = enabled,
        modifier = modifier.sizeIn(minWidth = MistAppleDimensions.minTouch, minHeight = MistAppleDimensions.minTouch)
            .semantics { contentDescription = label },
    ) {
        Box(Modifier.clearAndSetSemantics {}, contentAlignment = Alignment.Center) { icon() }
    }
}

/** Back/forward actions belong to the host NavController/activity, including system Back. */
@Composable
fun MistAppleHeader(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    backLabel: String? = null,
    onBack: (() -> Unit)? = null,
    action: @Composable () -> Unit = {},
) {
    val p = LocalMistApplePalette.current
    Column(
        modifier.fillMaxWidth().background(p.card)
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal)),
    ) {
        Row(
            Modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.nav).padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            if (onBack != null && backLabel != null) {
                MistAppleIconButton(label = backLabel, onClick = onBack) {
                    // Visually text only; host may supply a vector in its own header.
                    Text(if (LocalLayoutDirection.current == LayoutDirection.Rtl) "›" else "‹", color = p.primary, fontSize = MistAppleDimensions.title)
                }
            }
            Column(Modifier.weight(1f)) {
                Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, color = p.text)
                if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.labelMedium, color = p.muted)
            }
            action()
        }
        HorizontalDivider(color = p.border)
    }
}

data class MistAppleTab(
    val id: String,
    val label: String,
    val icon: @Composable () -> Unit,
)

@Composable
fun MistAppleBottomNavigation(
    tabs: List<MistAppleTab>,
    selectedId: String,
    onSelected: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val p = LocalMistApplePalette.current
    Column(
        modifier.fillMaxWidth().background(p.card)
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom + WindowInsetsSides.Horizontal)),
    ) {
        HorizontalDivider(color = p.border)
        Row(Modifier.fillMaxWidth().selectableGroup(), horizontalArrangement = Arrangement.SpaceEvenly) {
            tabs.forEach { tab ->
                val active = tab.id == selectedId
                Column(
                    Modifier.weight(1f).sizeIn(minWidth = MistAppleDimensions.minTouch, minHeight = MistAppleDimensions.tabBar)
                        .selectable(selected = active, onClick = { onSelected(tab.id) }, role = Role.Tab)
                        .padding(horizontal = 4.dp, vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Box(Modifier.clearAndSetSemantics {}, contentAlignment = Alignment.Center) {
                        CompositionLocalProvider(LocalContentColor provides if (active) p.primary else p.muted) { tab.icon() }
                    }
                    Text(
                        tab.label, color = if (active) p.primary else p.muted,
                        fontSize = MistAppleDimensions.caption, textAlign = TextAlign.Center,
                        fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                    )
                }
            }
        }
    }
}

/** Insets consumed once. Do not additionally apply safeDrawingPadding to the same root. */
@Composable
fun MistAppleScaffold(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    backLabel: String? = null,
    onBack: (() -> Unit)? = null,
    tabs: List<MistAppleTab> = emptyList(),
    selectedTab: String = "",
    onTab: (String) -> Unit = {},
    action: @Composable () -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) {
    val p = LocalMistApplePalette.current
    Scaffold(
        modifier = modifier, containerColor = p.canvas,
        contentWindowInsets = WindowInsets.safeDrawing,
        topBar = { MistAppleHeader(title, subtitle = subtitle, backLabel = backLabel, onBack = onBack, action = action) },
        bottomBar = { if (tabs.isNotEmpty()) MistAppleBottomNavigation(tabs, selectedTab, onTab) },
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding(),
            content = content,
        )
    }
}

@Composable
fun MistAppleSection(
    title: String,
    modifier: Modifier = Modifier,
    footer: String? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val p = LocalMistApplePalette.current
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, Modifier.padding(start = 8.dp).semantics { heading() }, color = p.muted, fontSize = MistAppleDimensions.footnote)
        Surface(shape = RoundedCornerShape(MistAppleDimensions.radius18), color = p.card, contentColor = p.text) {
            Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 4.dp), content = content)
        }
        if (footer != null) Text(footer, Modifier.padding(horizontal = 8.dp), color = p.muted, fontSize = MistAppleDimensions.footnote)
    }
}

@Composable
fun MistAppleDivider(modifier: Modifier = Modifier) {
    HorizontalDivider(modifier = modifier, color = LocalMistApplePalette.current.border)
}

/** Trailing is decorative for tappable rows; do not nest a second actionable control. */
@Composable
fun MistAppleListRow(
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    enabled: Boolean = true,
    onClick: (() -> Unit)? = null,
    leading: @Composable () -> Unit = {},
    trailing: @Composable () -> Unit = {},
) {
    val p = LocalMistApplePalette.current
    val click = if (onClick != null) Modifier.clickable(enabled = enabled, role = Role.Button, onClick = onClick) else Modifier
    Row(
        modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch).then(click)
            .padding(horizontal = 4.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        leading()
        Column(Modifier.weight(1f)) {
            Text(title, color = if (enabled) p.text else p.muted, style = MaterialTheme.typography.bodyLarge)
            if (subtitle != null) Text(subtitle, color = p.muted, style = MaterialTheme.typography.labelMedium)
        }
        trailing()
    }
}

@Composable
fun MistAppleSwitchRow(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    enabled: Boolean = true,
) {
    val p = LocalMistApplePalette.current
    // One toggleable accessibility target for the row; child visual Switch has no listener.
    Row(
        modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch)
            .toggleable(value = checked, enabled = enabled, role = Role.Switch, onValueChange = onCheckedChange)
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.bodyLarge, color = if (enabled) p.text else p.muted)
            if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.labelMedium, color = p.muted)
        }
        Switch(
            checked = checked, enabled = enabled, onCheckedChange = null,
            colors = SwitchDefaults.colors(checkedTrackColor = p.primary, checkedThumbColor = p.onPrimary),
        )
    }
}

data class MistAppleChoice(val id: String, val title: String, val subtitle: String? = null, val enabled: Boolean = true)

@Composable
fun MistAppleChoiceRow(
    label: String,
    selectedValue: Boolean,
    onSelected: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    multiple: Boolean = false,
    enabled: Boolean = true,
) {
    val p = LocalMistApplePalette.current
    val interaction = if (multiple) Modifier.toggleable(
        value = selectedValue, enabled = enabled, role = Role.Checkbox, onValueChange = onSelected,
    ) else Modifier.selectable(
        selected = selectedValue, enabled = enabled, role = Role.RadioButton, onClick = { onSelected(true) },
    )
    Row(
        modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch).then(interaction).padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label, color = if (enabled) p.text else p.muted, style = MaterialTheme.typography.bodyLarge)
            if (subtitle != null) Text(subtitle, color = p.muted, style = MaterialTheme.typography.labelMedium)
        }
        if (multiple) Checkbox(checked = selectedValue, onCheckedChange = null, enabled = enabled)
        else RadioButton(selected = selectedValue, onClick = null, enabled = enabled)
    }
}

@Composable
fun MistAppleChoiceGroup(
    choices: List<MistAppleChoice>,
    selectedIds: Set<String>,
    onChange: (Set<String>) -> Unit,
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
) {
    Column(if (multiple) modifier else modifier.selectableGroup()) {
        choices.forEachIndexed { index, choice ->
            if (index > 0) MistAppleDivider()
            MistAppleChoiceRow(
                label = choice.title, subtitle = choice.subtitle,
                selectedValue = choice.id in selectedIds, multiple = multiple, enabled = choice.enabled,
                onSelected = { selected ->
                    onChange(
                        if (!multiple) setOf(choice.id)
                        else if (selected) selectedIds + choice.id
                        else selectedIds - choice.id,
                    )
                },
            )
        }
    }
}

@Composable
fun MistAppleInput(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    hint: String? = null,
    error: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    singleLine: Boolean = true,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
) {
    OutlinedTextField(
        value = value, onValueChange = onValueChange, enabled = enabled, readOnly = readOnly,
        modifier = modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch),
        label = { Text(label) },
        placeholder = if (hint != null) ({ Text(hint) }) else null,
        supportingText = if (error != null) ({ Text(error) }) else null,
        isError = error != null, singleLine = singleLine,
        shape = RoundedCornerShape(MistAppleDimensions.radius12),
        keyboardOptions = keyboardOptions, keyboardActions = keyboardActions,
    )
}

@Composable
fun MistAppleSearch(
    query: String,
    onQueryChange: (String) -> Unit,
    label: String,
    clearLabel: String,
    modifier: Modifier = Modifier,
    onSearch: (String) -> Unit = {},
) {
    OutlinedTextField(
        value = query, onValueChange = onQueryChange,
        modifier = modifier.fillMaxWidth().heightIn(min = MistAppleDimensions.minTouch),
        label = { Text(label) }, singleLine = true,
        shape = RoundedCornerShape(MistAppleDimensions.radius12),
        leadingIcon = { Text("⌕", Modifier.clearAndSetSemantics {}, fontSize = MistAppleDimensions.heading) },
        trailingIcon = if (query.isNotEmpty()) ({
            MistAppleIconButton(clearLabel, { onQueryChange("") }) { Text("×", fontSize = MistAppleDimensions.heading) }
        }) else null,
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
        keyboardActions = KeyboardActions(onSearch = { onSearch(query) }),
    )
}

/** At narrow widths/large font scale, segmented controls become vertical without truncation. */
@Composable
fun MistAppleSegmented(
    choices: List<MistAppleChoice>,
    selectedId: String,
    onSelected: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val p = LocalMistApplePalette.current
    val fontScale = LocalDensity.current.fontScale
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val vertical = maxWidth < 320.dp || fontScale >= 1.3f || choices.size > 4
        val segment: @Composable (MistAppleChoice, Modifier) -> Unit = { option, itemModifier ->
            val active = option.id == selectedId
            OutlinedButton(
                onClick = { onSelected(option.id) }, enabled = option.enabled,
                modifier = itemModifier.sizeIn(minWidth = MistAppleDimensions.minTouch, minHeight = MistAppleDimensions.minTouch)
                    .semantics { selected = active },
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = if (active) p.tint else Color.Transparent,
                    contentColor = if (active) p.primary else p.text,
                ),
                border = BorderStroke(1.dp, if (active) p.focus else p.border),
                shape = RoundedCornerShape(MistAppleDimensions.radius10),
                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 8.dp),
            ) { Text(option.title, fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal) }
        }
        if (vertical) Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            choices.forEach { segment(it, Modifier.fillMaxWidth()) }
        } else Row(Modifier.selectableGroup(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            choices.forEach { segment(it, Modifier.weight(1f)) }
        }
    }
}

@Composable
fun MistAppleFilterRow(
    choices: List<MistAppleChoice>,
    selectedIds: Set<String>,
    onChanged: (Set<String>) -> Unit,
    modifier: Modifier = Modifier,
) {
    val p = LocalMistApplePalette.current
    LazyRow(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(choices, key = { it.id }) { option ->
            val selected = option.id in selectedIds
            FilterChip(
                selected = selected, enabled = option.enabled,
                onClick = { onChanged(if (selected) selectedIds - option.id else selectedIds + option.id) },
                label = { Text(option.title) },
                modifier = Modifier.sizeIn(minWidth = MistAppleDimensions.minTouch, minHeight = MistAppleDimensions.minTouch),
                colors = FilterChipDefaults.filterChipColors(
                    selectedContainerColor = p.tint, selectedLabelColor = p.primary,
                ),
            )
        }
    }
}

enum class MistAppleFeedbackTone { Info, Success, Warning, Error }

@Composable
fun MistAppleFeedback(
    label: String,
    message: String,
    tone: MistAppleFeedbackTone,
    modifier: Modifier = Modifier,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    val p = LocalMistApplePalette.current
    val toneColor = when (tone) {
        MistAppleFeedbackTone.Info -> p.info
        MistAppleFeedbackTone.Success -> p.success
        MistAppleFeedbackTone.Warning -> p.warning
        MistAppleFeedbackTone.Error -> p.danger
    }
    Surface(modifier.fillMaxWidth(), shape = RoundedCornerShape(MistAppleDimensions.radius12), color = p.well) {
        Column(Modifier.padding(12.dp).semantics { liveRegion = LiveRegionMode.Polite }) {
            Text(label, color = toneColor, style = MaterialTheme.typography.titleMedium)
            Text(message, color = p.text, modifier = Modifier.padding(top = 4.dp))
            if (actionLabel != null && onAction != null) {
                MistAppleButton(actionLabel, onAction, kind = MistAppleButtonKind.Quiet)
            }
        }
    }
}

/** Native AlertDialog provides focus trapping, Back/scrim dismissal and accessibility. */
@Composable
fun MistAppleConfirmDialog(
    title: String,
    message: String,
    confirmLabel: String,
    cancelLabel: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
    destructive: Boolean = false,
) {
    val p = LocalMistApplePalette.current
    AlertDialog(
        onDismissRequest = onDismiss, title = { Text(title, Modifier.semantics { heading() }) },
        text = { Text(message) },
        confirmButton = {
            MistAppleButton(
                confirmLabel, onConfirm,
                kind = if (destructive) MistAppleButtonKind.Destructive else MistAppleButtonKind.Primary,
            )
        },
        dismissButton = { MistAppleButton(cancelLabel, onDismiss, kind = MistAppleButtonKind.Quiet) },
        shape = RoundedCornerShape(MistAppleDimensions.radius18), containerColor = p.card,
    )
}

/** null = indeterminate. Caller provides localized label; values are bounded 0..1. */
@Suppress("DEPRECATION")
@Composable
fun MistAppleProgress(
    label: String,
    progress: Float?,
    modifier: Modifier = Modifier,
) {
    val p = LocalMistApplePalette.current
    val bounded = progress?.takeIf { it.isFinite() }?.coerceIn(0f, 1f)
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, Modifier.weight(1f), color = p.text)
            if (bounded != null) Text(
                "${(bounded * 100).toInt()}%", Modifier.clearAndSetSemantics {}, color = p.muted,
            )
        }
        // Material3 supplies native progress semantics and honors platform animation scale.
        if (bounded == null) LinearProgressIndicator(
            modifier = Modifier.fillMaxWidth().semantics { contentDescription = label },
            color = p.primary, trackColor = p.well,
        ) else LinearProgressIndicator(
            progress = bounded, modifier = Modifier.fillMaxWidth().semantics { contentDescription = label },
            color = p.primary, trackColor = p.well,
        )
    }
}
