import SwiftUI
import UIKit
import PhotosUI
import Photos
import Foundation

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

// MARK: - Native mobile controls (Ant Design Mobile feature reference, Apple HIG appearance)

struct MistAppleAvatar: View {
    var name: String
    var systemImage: String? = nil
    var size: CGFloat = 44
    @MistApplePaletteValue private var palette
    var body: some View {
        Group {
            if let systemImage {
                Image(systemName: systemImage).font(.title3)
            } else {
                Text(String(name.prefix(2))).font(.headline).minimumScaleFactor(0.7)
            }
        }
        .frame(width: max(32, size), height: max(32, size))
        .foregroundStyle(palette.link)
        .background(palette.tint, in: Circle())
        .accessibilityLabel(Text(name))
    }
}

struct MistAppleCountBadge: View {
    var count: Int
    var title = "通知"
    var maxCount = 99
    @MistApplePaletteValue private var palette
    var body: some View {
        HStack(spacing: 8) {
            Text(title)
            if count > 0 {
                Text(count > max(1, maxCount) ? "\(max(1, maxCount))+" : String(count))
                    .font(.caption.weight(.semibold))
                    .monospacedDigit()
                    .padding(.horizontal, 8).padding(.vertical, 4)
                    .foregroundStyle(palette.onPrimary)
                    .background(palette.primary, in: Capsule())
                    .accessibilityHidden(true)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("\(title)，\(max(0, count)) 条"))
    }
}

struct MistAppleGrid<Content: View>: View {
    var minimum: CGFloat = 110
    private let content: Content
    @Environment(\.dynamicTypeSize) private var dynamicType
    init(minimum: CGFloat = 110, @ViewBuilder content: () -> Content) {
        self.minimum = minimum
        self.content = content()
    }
    var body: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: dynamicType.isAccessibilitySize ? 220 : max(44, minimum)), spacing: 12)], spacing: 12) {
            content
        }
    }
}

/// A controlled multi-selector. The host owns the selection and any business limit.
struct MistAppleMultiSelector: View {
    var title: String
    var options: [String]
    @Binding var selection: Set<String>
    var maximum: Int? = nil
    @MistApplePaletteValue private var palette
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.headline)
            if options.isEmpty {
                Text("没有选项").foregroundStyle(palette.muted)
            }
            ForEach(options, id: \.self) { option in
                MistAppleSelectionRow(title: option, selected: selection.contains(option)) {
                    if selection.contains(option) {
                        selection.remove(option)
                    } else if maximum.map({ selection.count < max(0, $0) }) ?? true {
                        selection.insert(option)
                    }
                }
                .disabled(!selection.contains(option) && (maximum.map { selection.count >= max(0, $0) } ?? false))
            }
            Text(maximum.map { "已选 \(selection.count) / \($0)" } ?? "已选 \(selection.count) 项")
                .font(.footnote).foregroundStyle(palette.muted)
        }
    }
}

/// Controlled hierarchical selection; changing the parent clears a stale child.
struct MistAppleCascadeOption: Identifiable, Hashable {
    var id: String
    var title: String
    var children: [MistAppleCascadeOption] = []
}
struct MistAppleCascadePicker: View {
    var title: String
    var options: [MistAppleCascadeOption]
    @Binding var path: [String]
    @MistApplePaletteValue private var palette
    private func children(at depth: Int) -> [MistAppleCascadeOption] {
        var level = options
        for selected in path.prefix(depth) {
            guard let option = level.first(where: { $0.id == selected }) else { return [] }
            level = option.children
        }
        return level
    }
    private var levels: [Int] {
        (0...path.count).filter { !children(at: $0).isEmpty }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.headline)
            if options.isEmpty {
                Text("没有选项").foregroundStyle(palette.muted)
            }
            ForEach(levels, id: \.self) { depth in
                Picker("第 \(depth + 1) 级", selection: Binding<String>(
                    get: { path.count > depth ? path[depth] : "" },
                    set: { next in
                        var prefix = Array(path.prefix(depth))
                        if !next.isEmpty && children(at: depth).contains(where: { $0.id == next }) { prefix.append(next) }
                        path = prefix
                    }
                )) {
                    Text("请选择").tag("")
                    ForEach(children(at: depth)) { option in Text(option.title).tag(option.id) }
                }
                .pickerStyle(.menu)
                .frame(minHeight: MistAppleTokens.minTouch)
            }
        }
    }
}

/// Date range using system DatePicker; enforces a non-reversed range.
struct MistAppleDateRange: View {
    @Binding var start: Date
    @Binding var end: Date
    var body: some View {
        VStack(spacing: 12) {
            DatePicker("开始日期", selection: $start, displayedComponents: .date)
                .frame(minHeight: MistAppleTokens.minTouch)
            DatePicker("结束日期", selection: $end, in: Date.distantPast...Date.distantFuture, displayedComponents: .date)
                .frame(minHeight: MistAppleTokens.minTouch)
        }
        .onAppear { if end < start { end = start } }
        .onChange(of: start) { _, value in if end < value { end = value } }
        .onChange(of: end) { _, value in if start > value { start = value } }
    }
}

struct MistAppleTextArea: View {
    var title: String
    @Binding var text: String
    var limit = 500
    var error: String? = nil
    @FocusState private var focused: Bool
    @MistApplePaletteValue private var palette
    private var maxLength: Int { max(0, limit) }
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.headline)
            TextEditor(text: $text)
                .font(.body)
                .focused($focused)
                .scrollContentBackground(.hidden)
                .foregroundStyle(palette.text)
                .frame(minHeight: 112)
                .padding(8)
                .background(palette.card, in: RoundedRectangle(cornerRadius: 12))
                .overlay {
                    RoundedRectangle(cornerRadius: 12)
                        .strokeBorder(error != nil ? palette.danger : focused ? palette.focus : palette.outline,
                                      lineWidth: focused || error != nil ? 2 : 1)
                        .allowsHitTesting(false)
                }
                .accessibilityLabel(Text(title))
                .accessibilityHint(Text(error ?? "最多 \(maxLength) 字"))
                .onChange(of: text) { _, value in if value.count > maxLength { text = String(value.prefix(maxLength)) } }
            HStack {
                if let error {
                    Label(error, systemImage: "exclamationmark.circle").foregroundStyle(palette.danger)
                }
                Spacer()
                Text("\(text.count)/\(maxLength)").monospacedDigit().foregroundStyle(palette.muted)
            }
            .font(.footnote)
        }
    }
}

/// Numeric passcode entry retains the system keyboard and one-time-code autofill;
/// never persists or logs the code. The host controls validation/submission.
struct MistApplePasscode: View {
    var title = "验证码"
    @Binding var code: String
    var length = 6
    var masked = false
    @MistApplePaletteValue private var palette
    @FocusState private var focused: Bool
    private var digits: Int { min(12, max(1, length)) }
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.headline)
            Group {
                if masked {
                    SecureField("输入 \(digits) 位数字", text: $code)
                } else {
                    TextField("输入 \(digits) 位数字", text: $code)
                }
            }
            .keyboardType(.numberPad)
            .textContentType(.oneTimeCode)
            .font(.title3.monospacedDigit().weight(.medium))
            .focused($focused)
            .padding(.horizontal, 12)
            .frame(minHeight: MistAppleTokens.minTouch)
            .background(palette.well, in: RoundedRectangle(cornerRadius: 10))
            .overlay {
                RoundedRectangle(cornerRadius: 10).strokeBorder(focused ? palette.focus : palette.outline, lineWidth: focused ? 2 : 1)
                    .allowsHitTesting(false)
            }
            .accessibilityLabel(Text(title))
            .accessibilityHint(Text("输入 \(digits) 位数字"))
            .onChange(of: code) { _, value in
                let sanitized = String(value.filter { "0123456789".contains($0) }.prefix(digits))
                if sanitized != value { code = sanitized }
            }
            Text("\(code.count) / \(digits) 位").font(.footnote).foregroundStyle(palette.muted)
        }
    }
}

struct MistAppleRating: View {
    var title = "评分"
    @Binding var value: Int
    var maximum = 5
    @MistApplePaletteValue private var palette
    @Environment(\.dynamicTypeSize) private var dynamicType
    private var count: Int { max(1, min(maximum, 10)) }
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.headline)
            if dynamicType.isAccessibilitySize || count > 5 {
                Stepper("\(value) / \(count)", value: $value, in: 0...count)
                    .frame(minHeight: MistAppleTokens.minTouch)
                    .accessibilityLabel(Text(title))
            } else {
                HStack(spacing: 0) {
                    ForEach(1...count, id: \.self) { index in
                        Button { value = value == index ? 0 : index } label: {
                            Image(systemName: index <= value ? "star.fill" : "star")
                                .foregroundStyle(index <= value ? palette.primary : palette.outline)
                                .frame(minWidth: MistAppleTokens.minTouch, minHeight: MistAppleTokens.minTouch)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(Text("\(index) 星"))
                        .accessibilityAddTraits(value == index ? .isSelected : [])
                    }
                }
            }
            Text("\(value) / \(count)").font(.footnote).foregroundStyle(palette.muted)
        }
        .onAppear { value = min(count, max(0, value)) }
    }
}

struct MistAppleDisclosure<Content: View>: View {
    var title: String
    @Binding var expanded: Bool
    private let content: Content
    init(title: String, expanded: Binding<Bool>, @ViewBuilder content: () -> Content) {
        self.title = title
        self._expanded = expanded
        self.content = content()
    }
    var body: some View {
        DisclosureGroup(isExpanded: $expanded) {
            content.padding(.vertical, 8)
        } label: {
            Text(title).frame(minHeight: MistAppleTokens.minTouch, alignment: .leading)
        }
    }
}

struct MistApplePageIndicator: View {
    var selected: Int
    var total: Int
    @MistApplePaletteValue private var palette
    var body: some View {
        HStack(spacing: 6) {
            if total > 0 && total <= 10 {
                ForEach(0..<total, id: \.self) { index in
                    Capsule()
                        .fill(index == selected ? palette.primary : palette.outline)
                        .frame(width: index == selected ? 16 : 7, height: 7)
                }
                .accessibilityHidden(true)
            }
            Text(total > 0 ? "\(min(max(0, selected), total - 1) + 1) / \(total)" : "0 / 0")
                .foregroundStyle(palette.muted)
                .font(.footnote.monospacedDigit())
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(total > 0 ? "第 \(min(max(0, selected), total - 1) + 1) 页，共 \(total) 页" : "暂无页面"))
    }
}

/// Page-style TabView is backed by native scroll gestures. Previous/next buttons
/// also offer keyboard and assistive-technology navigation.
struct MistApplePager<Content: View>: View {
    var count: Int
    @Binding var page: Int
    private let content: (Int) -> Content
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    init(count: Int, page: Binding<Int>, @ViewBuilder content: @escaping (Int) -> Content) {
        self.count = count
        self._page = page
        self.content = content
    }
    private func move(_ delta: Int) {
        withAnimation(reduceMotion ? nil : .easeOut(duration: MistAppleTokens.motionContent)) {
            page = max(0, min(count - 1, page + delta))
        }
    }
    var body: some View {
        VStack(spacing: 8) {
            if count > 0 {
                TabView(selection: $page) {
                    ForEach(0..<count, id: \.self) { index in content(index).tag(index) }
                }
                .tabViewStyle(.page(indexDisplayMode: .never))
                .frame(minHeight: 180)
                HStack {
                    MistAppleIconButton(title: "上一页", systemImage: "chevron.left") { move(-1) }
                        .disabled(page <= 0)
                    Spacer()
                    MistApplePageIndicator(selected: page, total: count)
                    Spacer()
                    MistAppleIconButton(title: "下一页", systemImage: "chevron.right") { move(1) }
                        .disabled(page >= count - 1)
                }
            } else {
                MistAppleStatePanel(state: .empty)
            }
        }
        .onAppear { page = max(0, min(count - 1, page)) }
        .onChange(of: count) { _, value in page = max(0, min(value - 1, page)) }
    }
}

struct MistAppleStep: Identifiable {
    var id: String
    var title: String
    var detail: String? = nil
}
struct MistAppleSteps: View {
    var steps: [MistAppleStep]
    var current: Int
    @MistApplePaletteValue private var palette
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            ForEach(Array(steps.enumerated()), id: \.element.id) { index, step in
                HStack(alignment: .top, spacing: 12) {
                    Image(systemName: index < current ? "checkmark.circle.fill" : index == current ? "largecircle.fill.circle" : "circle")
                        .font(.title3)
                        .foregroundStyle(index <= current ? palette.primary : palette.outline)
                        .frame(width: 26, height: 26)
                        .accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(step.title).font(.body.weight(index == current ? .semibold : .regular))
                        if let detail = step.detail { Text(detail).font(.footnote).foregroundStyle(palette.muted) }
                    }
                    Spacer()
                }
                .accessibilityElement(children: .combine)
                .accessibilityValue(Text(index < current ? "已完成" : index == current ? "进行中" : "未开始"))
            }
        }
    }
}

struct MistAppleProgressRing: View {
    var title: String
    var value: Double
    var total: Double = 1
    @MistApplePaletteValue private var palette
    private var fraction: Double { total > 0 && total.isFinite && value.isFinite ? min(1, max(0, value / total)) : 0 }
    var body: some View {
        VStack(spacing: 8) {
            ZStack {
                Circle().stroke(palette.well, lineWidth: 8)
                Circle().trim(from: 0, to: fraction)
                    .stroke(palette.primary, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                Text(fraction, format: .percent.precision(.fractionLength(0)))
                    .font(.headline.monospacedDigit()).minimumScaleFactor(0.6)
            }
            .frame(width: 84, height: 84)
            Text(title).font(.body)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(title))
        .accessibilityValue(Text(fraction, format: .percent.precision(.fractionLength(0))))
    }
}

struct MistAppleNoticeBar: View {
    var title: String
    var status: MistAppleStatus = .info
    var onClose: (() -> Void)? = nil
    @MistApplePaletteValue private var palette
    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: status.symbol).foregroundStyle(status.color(in: palette)).accessibilityHidden(true)
            Text(title).font(.subheadline).frame(maxWidth: .infinity, alignment: .leading)
            if let onClose {
                MistAppleIconButton(title: "关闭通知", systemImage: "xmark", action: onClose)
            }
        }.padding(.leading, 12).padding(.trailing, onClose == nil ? 12 : 4)
            .frame(minHeight: MistAppleTokens.minTouch)
            .background(palette.well, in: RoundedRectangle(cornerRadius: 10))
    }
}

struct MistAppleToastMessage: Identifiable {
    var id = UUID()
    var title: String
    var status: MistAppleStatus
}

private struct MistAppleToastModifier: ViewModifier {
    @Binding var toast: MistAppleToastMessage?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @MistApplePaletteValue private var palette
    func body(content: Content) -> some View {
        content.overlay(alignment: .bottom) {
            if let message = toast {
                HStack(spacing: 8) {
                    Image(systemName: message.status.symbol).foregroundStyle(message.status.color(in: palette))
                        .accessibilityHidden(true)
                    Text(message.title).frame(maxWidth: .infinity, alignment: .leading)
                    MistAppleIconButton(title: "关闭反馈", systemImage: "xmark") { toast = nil }
                }
                .padding(.leading, 16).padding(.trailing, 6)
                .background(palette.card, in: RoundedRectangle(cornerRadius: 14))
                .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(palette.outline).allowsHitTesting(false) }
                .padding(16)
                .transition(reduceMotion ? .identity : .opacity)
                .accessibilityElement(children: .contain)
                .accessibilityLabel(Text(message.status.label + "：" + message.title))
                .task(id: message.id) {
                    UIAccessibility.post(notification: .announcement, argument: message.status.label + "：" + message.title)
                    // Task cancels on replacement/dismissal/view removal. Stay on screen longer for VoiceOver.
                    try? await Task.sleep(for: .seconds(UIAccessibility.isVoiceOverRunning ? 8 : 3))
                    if !Task.isCancelled && toast?.id == message.id { toast = nil }
                }
            }
        }
        .animation(reduceMotion ? nil : .easeOut(duration: MistAppleTokens.motionFeedback), value: toast?.id)
    }
}

extension View {
    func mistAppleToast(_ toast: Binding<MistAppleToastMessage?>) -> some View {
        modifier(MistAppleToastModifier(toast: toast))
    }
}

struct MistAppleSkeleton: View {
    var rows = 3
    @MistApplePaletteValue private var palette
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(0..<max(1, min(rows, 12)), id: \.self) { index in
                RoundedRectangle(cornerRadius: 5).fill(palette.well)
                    .frame(height: 14)
                    .padding(.trailing, index % 2 == 0 ? 28 : 0)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("正在加载")
        // No perpetual shimmer; this avoids motion and CPU load.
    }
}

struct MistAppleIndexSection: Identifiable {
    var id: String
    var title: String
    var items: [String]
}

/// Jump targets are real scrolling anchors. An accessible horizontal index is
/// used instead of an inaccessible, narrow side gesture strip.
struct MistAppleIndexedList: View {
    var sections: [MistAppleIndexSection]
    var onSelect: (String) -> Void
    @MistApplePaletteValue private var palette
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        ScrollViewReader { proxy in
            VStack(alignment: .leading, spacing: 8) {
                ScrollView(.horizontal) {
                    HStack(spacing: 4) {
                        ForEach(sections) { section in
                            Button(section.title) {
                                withAnimation(reduceMotion ? nil : .easeOut(duration: MistAppleTokens.motionContent)) {
                                    proxy.scrollTo(section.id, anchor: .top)
                                }
                            }
                            .buttonStyle(MistAppleButtonStyle(tone: .neutral))
                            .frame(minWidth: MistAppleTokens.minTouch)
                            .accessibilityLabel(Text("跳到 " + section.title))
                        }
                    }
                }
                ScrollView {
                    LazyVStack(alignment: .leading, pinnedViews: .sectionHeaders) {
                        ForEach(sections) { section in
                            Section {
                                ForEach(Array(section.items.enumerated()), id: \.offset) { _, item in
                                    Button { onSelect(item) } label: {
                                        MistAppleRow(title: item, systemImage: "person.crop.circle")
                                            .frame(maxWidth: .infinity, alignment: .leading)
                                            .contentShape(Rectangle())
                                    }
                                    .buttonStyle(.plain)
                                    Divider()
                                }
                            } header: {
                                Text(section.title).font(.headline)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                    .padding(8).background(palette.card)
                                    .accessibilityAddTraits(.isHeader)
                            }
                            .id(section.id)
                        }
                    }
                }
            }
        }
    }
}

/// Paging does not invent network state. Callers own items, hasMore, failures
/// and cursors. Single-flight guard prevents duplicate requests within the list.
struct MistApplePagingList<Item: Identifiable, Row: View>: View {
    var items: [Item]
    var hasMore: Bool
    var error: String? = nil
    var onRefresh: () async -> Void
    var onLoadMore: () async -> Void
    @ViewBuilder var row: (Item) -> Row
    @State private var busy = false
    @MistApplePaletteValue private var palette
    @MainActor private func loadNext() async {
        guard hasMore && !busy && error == nil else { return }
        busy = true
        defer { busy = false }
        await onLoadMore()
    }
    var body: some View {
        List {
            ForEach(items) { item in
                row(item).listRowBackground(palette.card)
                    .task(id: items.last?.id) {
                        if item.id == items.last?.id { await loadNext() }
                    }
            }
            if let error {
                MistAppleNotice(status: .error, title: "加载失败", message: error)
                Button("重试") {
                    Task { @MainActor in
                        guard !busy else { return }
                        busy = true
                        defer { busy = false }
                        await onLoadMore()
                    }
                }.frame(minHeight: MistAppleTokens.minTouch).disabled(busy)
            } else if hasMore {
                Button(busy ? "加载中…" : "加载更多") { Task { await loadNext() } }
                    .frame(minHeight: MistAppleTokens.minTouch).disabled(busy)
            } else if items.isEmpty {
                MistAppleStatePanel(state: .empty)
            } else {
                Text("没有更多了").font(.footnote).foregroundStyle(palette.muted)
            }
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
        .refreshable {
            guard !busy else { return }
            busy = true
            await onRefresh()
            busy = false
        }
    }
}

struct MistApplePhotoInput: View {
    @Binding var image: UIImage?
    @State private var choice: PhotosPickerItem? = nil
    @State private var error: String? = nil
    @State private var loading = false
    @MistApplePaletteValue private var palette
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            PhotosPicker(selection: $choice, matching: .images, photoLibrary: .shared()) {
                Label("选择本地图像", systemImage: "photo.on.rectangle")
                    .frame(minHeight: MistAppleTokens.minTouch)
            }.buttonStyle(MistAppleButtonStyle(tone: .neutral))
            if loading { ProgressView("读取图像…") }
            if let error {
                MistAppleNotice(status: .error, title: "无法读取图像", message: error)
            }
            if let image {
                Image(uiImage: image).resizable().scaledToFit().frame(maxHeight: 120)
                    .accessibilityLabel("已选择图像预览")
                Button("移除图像", role: .destructive) {
                    choice = nil
                    self.image = nil
                    error = nil
                }.buttonStyle(MistAppleButtonStyle(tone: .danger))
            }
            Text("从系统照片选择器一次读取一张；不会上传、联网或写入照片库。")
                .font(.footnote).foregroundStyle(palette.muted)
        }
        .task(id: choice) {
            error = nil
            guard let selected = choice else { loading = false; return }
            loading = true
            do {
                let bytes = try await selected.loadTransferable(type: Data.self)
                if !Task.isCancelled && choice == selected {
                    loading = false
                    if let bytes, bytes.count <= 20 * 1024 * 1024,
                       let decoded = UIImage(data: bytes) {
                        image = decoded
                    } else {
                        error = "图像无效或超过 20 MB，请选择其他图像。"
                    }
                }
            } catch {
                if !Task.isCancelled && choice == selected {
                    loading = false
                    self.error = "请重新选择。"
                }
            }
        }
    }
}

struct MistAppleImageViewer: View {
    var image: UIImage
    var title: String
    @State private var zoom: CGFloat = 1
    @GestureState private var gestureScale: CGFloat = 1
    @MistApplePaletteValue private var palette
    private var effectiveZoom: CGFloat { max(1, min(4, zoom * gestureScale)) }
    var body: some View {
        VStack(spacing: 6) {
            GeometryReader { proxy in
                ScrollView([.horizontal, .vertical]) {
                    Image(uiImage: image)
                        .resizable().scaledToFit()
                        .frame(width: proxy.size.width * effectiveZoom, height: proxy.size.height * effectiveZoom)
                        .accessibilityLabel(Text(title))
                        .gesture(MagnifyGesture()
                            .updating($gestureScale) { value, state, _ in state = value.magnification }
                            .onEnded { value in zoom = max(1, min(4, zoom * value.magnification)) })
                }
                .background(palette.well)
            }
            .frame(minHeight: 220)
            HStack {
                MistAppleIconButton(title: "缩小", systemImage: "minus.magnifyingglass") { zoom = max(1, zoom - 0.5) }
                    .disabled(zoom <= 1)
                Spacer()
                Button("恢复实际大小") { zoom = 1 }
                    .buttonStyle(MistAppleButtonStyle(tone: .neutral))
                Spacer()
                MistAppleIconButton(title: "放大", systemImage: "plus.magnifyingglass") { zoom = min(4, zoom + 0.5) }
                    .disabled(zoom >= 4)
            }
        }
    }
}

struct MistAppleRangeSlider: View {
    var title: String
    var bounds: ClosedRange<Double>
    @Binding var lower: Double
    @Binding var upper: Double
    @MistApplePaletteValue private var palette
    private func normalize() {
        // Avoid an invalid or non-finite SwiftUI Slider interval.
        guard bounds.lowerBound.isFinite, bounds.upperBound.isFinite, bounds.lowerBound < bounds.upperBound else { return }
        if !lower.isFinite { lower = bounds.lowerBound }
        if !upper.isFinite { upper = bounds.upperBound }
        lower = min(bounds.upperBound, max(bounds.lowerBound, lower))
        upper = min(bounds.upperBound, max(lower, upper))
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.headline)
            if bounds.lowerBound.isFinite && bounds.upperBound.isFinite && bounds.lowerBound < bounds.upperBound {
                let safeLower = lower.isFinite ? min(bounds.upperBound, max(bounds.lowerBound, lower)) : bounds.lowerBound
                let safeUpper = upper.isFinite ? min(bounds.upperBound, max(safeLower, upper)) : bounds.upperBound
                let lowerBinding = Binding<Double>(get: { safeLower }, set: { lower = min(safeUpper, $0) })
                let upperBinding = Binding<Double>(get: { safeUpper }, set: { upper = max(safeLower, $0) })
                Text("最小值：\(safeLower, format: .number.precision(.fractionLength(1)))")
                Slider(value: lowerBinding, in: bounds).accessibilityLabel(Text(title + "最小值"))
                Text("最大值：\(safeUpper, format: .number.precision(.fractionLength(1)))")
                Slider(value: upperBinding, in: bounds).accessibilityLabel(Text(title + "最大值"))
            } else {
                Text("无可用范围").foregroundStyle(palette.muted)
            }
        }
        .onAppear(perform: normalize)
        .onChange(of: lower) { _, _ in normalize() }
        .onChange(of: upper) { _, _ in normalize() }
        .onChange(of: bounds) { _, _ in normalize() }
    }
}

struct MistAppleTag: View {
    var title: String
    var onRemove: (() -> Void)? = nil
    @MistApplePaletteValue private var palette
    var body: some View {
        HStack(spacing: 4) {
            Text(title).font(.subheadline).foregroundStyle(palette.link)
            if let onRemove {
                MistAppleIconButton(title: "移除标签：" + title, systemImage: "xmark", action: onRemove)
            }
        }.padding(.leading, 12).padding(.trailing, onRemove == nil ? 12 : 0)
            .frame(minHeight: 32)
            .background(palette.tint, in: Capsule())
    }
}

struct MistAppleExpandableText: View {
    var text: String
    var lines = 3
    @Binding var expanded: Bool
    @MistApplePaletteValue private var palette
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(text).font(.body).lineLimit(expanded ? nil : max(1, lines))
            Button(expanded ? "收起全文" : "展开全文") { expanded.toggle() }
                .foregroundStyle(palette.link)
                .frame(minHeight: MistAppleTokens.minTouch)
                .accessibilityValue(Text(expanded ? "已展开" : "已折叠"))
        }
    }
}

/// Decorative identifier, not a security boundary or copy protection.
struct MistAppleWatermark: ViewModifier {
    var text: String
    @MistApplePaletteValue private var palette
    func body(content: Content) -> some View {
        content.overlay {
            GeometryReader { proxy in
                let columns = max(1, min(8, Int(min(1200, proxy.size.width.isFinite ? max(0, proxy.size.width) : 0) / 150) + 1))
                let rows = max(1, min(12, Int(min(1200, proxy.size.height.isFinite ? max(0, proxy.size.height) : 0) / 100) + 1))
                ForEach(0..<(columns * rows), id: \.self) { index in
                    Text(text).font(.caption.weight(.medium)).foregroundStyle(palette.muted.opacity(0.20))
                        .rotationEffect(.degrees(-24))
                        .position(x: (CGFloat(index % columns) + 0.5) * proxy.size.width / CGFloat(columns),
                                  y: (CGFloat(index / columns) + 0.5) * proxy.size.height / CGFloat(rows))
                }
            }
            .allowsHitTesting(false).accessibilityHidden(true)
        }
    }
}
extension View {
    func mistAppleWatermark(_ text: String) -> some View {
        modifier(MistAppleWatermark(text: text))
    }
}
