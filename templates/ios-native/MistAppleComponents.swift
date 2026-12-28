import SwiftUI

// Host may inject an independently selected light/dark token palette. Without
// injection every component follows the system color scheme.
private struct MistApplePaletteOverrideKey: EnvironmentKey {
    static let defaultValue: MistApplePalette? = nil
}

extension EnvironmentValues {
    var mistApplePaletteOverride: MistApplePalette? {
        get { self[MistApplePaletteOverrideKey.self] }
        set { self[MistApplePaletteOverrideKey.self] = newValue }
    }
}

@propertyWrapper
struct MistApplePaletteValue: DynamicProperty {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.mistApplePaletteOverride) private var paletteOverride
    var wrappedValue: MistApplePalette {
        paletteOverride ?? (colorScheme == .dark ? MistAppleTokens.dark : MistAppleTokens.light)
    }
}

// Use at the boundary of a screen or NavigationStack. No hard-coded app-wide
// preferredColorScheme: the host remains responsible for system/user preference.
struct MistAppleSurface<Content: View>: View {
    @MistApplePaletteValue private var palette
    private let content: Content
    init(@ViewBuilder content: () -> Content) { self.content = content() }

    var body: some View {
        content
            .tint(palette.primary)
            .foregroundStyle(palette.text)
            .background(palette.canvas.ignoresSafeArea())
    }
}

enum MistAppleTone: Equatable {
    case primary, neutral, danger
}

// Keep a real Button and its role/keyboard/VoiceOver semantics. The style is
// intentionally not tied to a custom touch gesture.
struct MistAppleButtonStyle: ButtonStyle {
    var tone: MistAppleTone = .primary
    init(tone: MistAppleTone = .primary) { self.tone = tone }
    @MistApplePaletteValue private var palette
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiate

    private var foreground: Color {
        guard enabled else { return palette.muted }
        switch tone {
        case .primary: return palette.onPrimary
        case .neutral: return palette.text
        case .danger: return palette.danger
        }
    }

    private func fill(_ pressed: Bool) -> Color {
        guard enabled else { return palette.well }
        switch tone {
        case .primary: return pressed ? palette.pressed : palette.primary
        case .neutral, .danger: return pressed ? palette.highlight : palette.card
        }
    }

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.body.weight(.semibold))
            .multilineTextAlignment(.center)
            .foregroundStyle(foreground)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .frame(minHeight: MistAppleTokens.minTouch)
            .background(fill(configuration.isPressed), in: RoundedRectangle(cornerRadius: 12))
            .overlay {
                RoundedRectangle(cornerRadius: 12)
                    .strokeBorder(tone == .primary && enabled ? Color.clear : palette.outline,
                                  lineWidth: differentiate ? 1.5 : 1)
                    .allowsHitTesting(false)
            }
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.985 : 1)
            .animation(reduceMotion ? nil : .easeOut(duration: MistAppleTokens.motionFeedback),
                       value: configuration.isPressed)
    }
}

struct MistAppleIconButton: View {
    @Environment(\.isEnabled) private var enabled
    var title: String
    var systemImage: String
    var action: () -> Void
    @MistApplePaletteValue private var palette

    var body: some View {
        Button(action: action) {
            Image(systemName: systemImage)
                .font(.body.weight(.semibold))
                .frame(minWidth: MistAppleTokens.minTouch, minHeight: MistAppleTokens.minTouch)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(enabled ? palette.primary : palette.muted)
        .accessibilityLabel(Text(title))
    }
}

// Semantic list group. Native Section + List provide grouped insets, automatic
// Dynamic Type and navigation integration; this card is for standalone panels.
struct MistAppleCard<Content: View>: View {
    var title: String
    var subtitle: String? = nil
    private let content: Content
    @MistApplePaletteValue private var palette

    init(_ title: String, subtitle: String? = nil, @ViewBuilder content: () -> Content) {
        self.title = title
        self.subtitle = subtitle
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if !title.isEmpty {
                Text(title)
                    .font(.headline)
                    .accessibilityAddTraits(.isHeader)
            }
            if let subtitle {
                Text(subtitle)
                    .font(.subheadline)
                    .foregroundStyle(palette.muted)
            }
            content
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(palette.card, in: RoundedRectangle(cornerRadius: 18))
        .overlay {
            RoundedRectangle(cornerRadius: 18).strokeBorder(palette.border)
                .allowsHitTesting(false)
        }
    }
}

struct MistAppleRow: View {
    var title: String
    var subtitle: String? = nil
    var systemImage: String? = nil
    @MistApplePaletteValue private var palette

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            if let systemImage {
                Image(systemName: systemImage)
                    .foregroundStyle(palette.primary)
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(title).foregroundStyle(palette.text)
                if let subtitle {
                    Text(subtitle).font(.footnote).foregroundStyle(palette.muted)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(.vertical, 4)
        .frame(minHeight: MistAppleTokens.minTouch, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

struct MistAppleInput: View {
    var title: String
    var placeholder: String
    @Binding var text: String
    var error: String? = nil
    var secure = false
    @MistApplePaletteValue private var palette
    @Environment(\.isEnabled) private var enabled
    @FocusState private var focused: Bool

    private var outline: Color {
        if error != nil { return palette.danger }
        return focused ? palette.focus : palette.outline
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.subheadline.weight(.medium))
            Group {
                if secure {
                    SecureField(placeholder, text: $text)
                } else {
                    TextField(placeholder, text: $text)
                }
            }
            .focused($focused)
            .font(.body)
            .foregroundStyle(enabled ? palette.text : palette.muted)
            .padding(.horizontal, 12)
            .padding(.vertical, 9)
            .frame(minHeight: MistAppleTokens.minTouch)
            .background(enabled ? palette.card : palette.well, in: RoundedRectangle(cornerRadius: 10))
            .overlay {
                RoundedRectangle(cornerRadius: 10)
                    .strokeBorder(outline, lineWidth: focused || error != nil ? 2 : 1)
                    .allowsHitTesting(false)
            }
            .accessibilityLabel(Text(title))
            .accessibilityHint(Text(error ?? ""))
            if let error {
                Label(error, systemImage: "exclamationmark.circle")
                    .font(.footnote)
                    .foregroundStyle(palette.danger)
            }
        }
    }
}

struct MistAppleSearchField: View {
    @Binding var query: String
    var prompt = "搜索"
    @MistApplePaletteValue private var palette

    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(palette.muted)
                .accessibilityHidden(true)
            TextField(prompt, text: $query)
                .submitLabel(.search)
                .accessibilityLabel(Text(prompt))
            if !query.isEmpty {
                MistAppleIconButton(title: "清除搜索", systemImage: "xmark.circle.fill") { query = "" }
            }
        }
        .padding(.leading, 12)
        .padding(.trailing, 4)
        .frame(minHeight: MistAppleTokens.minTouch)
        .background(palette.well, in: RoundedRectangle(cornerRadius: 10))
        .overlay {
            RoundedRectangle(cornerRadius: 10).strokeBorder(palette.border).allowsHitTesting(false)
        }
    }
}

// Native Picker adapts to VoiceOver and platform interaction. Long labels or
// accessibility text sizes use a menu rather than squeezed or clipped text.
struct MistAppleSegmented: View {
    var title: String
    var options: [String]
    @Binding var selection: String
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @MistApplePaletteValue private var palette

    var body: some View {
        if dynamicTypeSize.isAccessibilitySize || options.count > 4 {
            Picker(title, selection: $selection) {
                ForEach(options, id: \.self) { Text($0).tag($0) }
            }
            .pickerStyle(.menu)
            .frame(minHeight: MistAppleTokens.minTouch)
            .tint(palette.primary)
        } else {
            Picker(title, selection: $selection) {
                ForEach(options, id: \.self) { Text($0).tag($0) }
            }
            .pickerStyle(.segmented)
            .frame(minHeight: MistAppleTokens.minTouch)
        }
    }
}

struct MistAppleToggle: View {
    var title: String
    @Binding var isOn: Bool
    @MistApplePaletteValue private var palette

    var body: some View {
        Toggle(title, isOn: $isOn)
            .font(.body)
            .tint(palette.primary)
            .frame(minHeight: MistAppleTokens.minTouch)
    }
}

struct MistAppleSelectionRow: View {
    var title: String
    var selected: Bool
    var action: () -> Void
    @MistApplePaletteValue private var palette

    var body: some View {
        Button(action: action) {
            HStack {
                Text(title).font(.body).foregroundStyle(palette.text)
                Spacer()
                Image(systemName: selected ? "checkmark.circle.fill" : "circle")
                    .foregroundStyle(selected ? palette.primary : palette.outline)
                    .accessibilityHidden(true)
            }
            .frame(minHeight: MistAppleTokens.minTouch)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

enum MistAppleStatus: String {
    case success, warning, error, info

    var label: String {
        switch self {
        case .success: return "成功"
        case .warning: return "警告"
        case .error: return "失败"
        case .info: return "提示"
        }
    }

    var symbol: String {
        switch self {
        case .success: return "checkmark.circle.fill"
        case .warning: return "exclamationmark.triangle.fill"
        case .error: return "xmark.circle.fill"
        case .info: return "info.circle.fill"
        }
    }

    func color(in palette: MistApplePalette) -> Color {
        switch self {
        case .success: return palette.success
        case .warning: return palette.warning
        case .error: return palette.danger
        case .info: return palette.info
        }
    }
}

struct MistAppleBadge: View {
    var status: MistAppleStatus
    var title: String
    @MistApplePaletteValue private var palette

    var body: some View {
        Label(title, systemImage: status.symbol)
            .font(.footnote.weight(.medium))
            .foregroundStyle(status.color(in: palette))
            .padding(.horizontal, 9)
            .padding(.vertical, 6)
            .background(palette.well, in: Capsule())
            .accessibilityLabel(Text("\(status.label)：\(title)"))
    }
}

struct MistAppleNotice: View {
    var status: MistAppleStatus
    var title: String
    var message: String
    @MistApplePaletteValue private var palette

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Label(title, systemImage: status.symbol)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(status.color(in: palette))
            Text(message)
                .font(.subheadline)
                .foregroundStyle(palette.text)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(palette.well, in: RoundedRectangle(cornerRadius: 10))
        .accessibilityElement(children: .combine)
    }
}

enum MistAppleContentState: String, CaseIterable, Identifiable {
    case loading = "加载中"
    case empty = "暂无内容"
    case error = "加载失败"
    case offline = "离线"
    case ready = "完成"
    case forbidden = "无权限"
    var id: String { rawValue }

    var symbol: String {
        switch self {
        case .loading: return "hourglass"
        case .empty: return "tray"
        case .error: return "exclamationmark.circle"
        case .offline: return "wifi.slash"
        case .ready: return "checkmark.circle"
        case .forbidden: return "lock.shield"
        }
    }

    var message: String {
        switch self {
        case .loading: return "正在获取内容，请稍候。"
        case .empty: return "没有匹配的内容，尝试其他条件。"
        case .error: return "暂时无法加载，请重试。"
        case .offline: return "网络不可用，已有记录仍可查看。"
        case .ready: return "内容已经准备好。"
        case .forbidden: return "你没有查看此内容的权限。"
        }
    }
}

struct MistAppleStatePanel: View {
    var state: MistAppleContentState
    var actionTitle: String? = nil
    var action: (() -> Void)? = nil
    @MistApplePaletteValue private var palette

    var body: some View {
        VStack(spacing: 12) {
            if state == .loading {
                ProgressView()
                    .accessibilityLabel("正在加载")
            } else {
                Image(systemName: state.symbol)
                    .font(.system(size: 30))
                    .foregroundStyle(state == .error ? palette.danger : palette.primary)
                    .accessibilityHidden(true)
            }
            Text(state.rawValue).font(.headline)
            Text(state.message)
                .font(.subheadline)
                .foregroundStyle(palette.muted)
                .multilineTextAlignment(.center)
            if let actionTitle, let action, state != .loading {
                Button(actionTitle, action: action)
                    .buttonStyle(MistAppleButtonStyle())
            }
        }
        .padding(20)
        .frame(maxWidth: .infinity)
        .background(palette.card, in: RoundedRectangle(cornerRadius: 14))
    }
}

struct MistAppleProgress: View {
    var title: String
    var value: Double
    var total: Double = 1
    @MistApplePaletteValue private var palette

    private var fraction: Double {
        total > 0 && value.isFinite && total.isFinite ? max(0, min(1, value / total)) : 0
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(title)
                Spacer()
                Text(fraction, format: .percent.precision(.fractionLength(0)))
                    .monospacedDigit()
                    .foregroundStyle(palette.muted)
            }
            .accessibilityHidden(true)
            ProgressView(value: fraction)
                .tint(palette.primary)
                .accessibilityLabel(Text(title))
                .accessibilityValue(Text(fraction, format: .percent.precision(.fractionLength(0))))
        }
    }
}
