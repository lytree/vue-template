import SwiftUI
import Foundation

// Demo fixture. Copy the two source files and generated MistAppleTokens.swift to
// an iOS 17+ app target; this gallery can be mounted as a normal SwiftUI View.
struct MistAppleGallery: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.mistApplePaletteOverride) private var hostPalette
    @State private var appearance: Appearance = .system
    @State private var paletteMode: PaletteMode = .apple

    private enum PaletteMode: String, CaseIterable, Identifiable {
        case apple = "Apple HIG", mist = "MIST 淡紫"
        var id: String { rawValue }
    }

    private var palette: MistApplePalette {
        if let hostPalette { return hostPalette }
        let dark = (appearance.scheme ?? colorScheme) == .dark
        switch paletteMode {
        case .apple: return dark ? MistAppleTokens.dark : MistAppleTokens.light
        case .mist: return dark ? MistAppleTokens.mistDark : MistAppleTokens.mistLight
        }
    }
    private enum Appearance: String, CaseIterable, Identifiable {
        case system = "跟随系统", light = "浅色", dark = "深色"
        var id: String { rawValue }
        var scheme: ColorScheme? {
            switch self {
            case .system: return nil
            case .light: return .light
            case .dark: return .dark
            }
        }
    }

    var body: some View {
        TabView {
            NavigationStack {
                MistAppleSurface {
                    List {
                        Section("组件") {
                            NavigationLink {
                                MistAppleInputGallery()
                            } label: {
                                MistAppleRow(title: "表单与选择", subtitle: "按钮 · 输入 · 搜索 · 分段 · 选择 · 开关",
                                             systemImage: "slider.horizontal.3")
                            }
                            NavigationLink {
                                MistAppleFeedbackGallery()
                            } label: {
                                MistAppleRow(title: "反馈与任务", subtitle: "状态 · 通知 · 进度 · 动效",
                                             systemImage: "checkmark.circle")
                            }
                            NavigationLink {
                                MistApplePresentationGallery()
                            } label: {
                                MistAppleRow(title: "导航与弹层", subtitle: "菜单 · Sheet · 提示 · 确认操作",
                                             systemImage: "rectangle.on.rectangle")
                            }
                        }
                        .listRowBackground(palette.card)
                        Section("主题预览") {
                            Picker("语义色板", selection: $paletteMode) {
                                ForEach(PaletteMode.allCases) { Text($0.rawValue).tag($0) }
                            }
                            .frame(minHeight: MistAppleTokens.minTouch)
                            .disabled(hostPalette != nil)
                            Picker("显示模式", selection: $appearance) {
                                ForEach(Appearance.allCases) { Text($0.rawValue).tag($0) }
                            }
                            .frame(minHeight: MistAppleTokens.minTouch)
                        }
                        .listRowBackground(palette.card)
                        Section {
                            Text("原生 iOS 17+ 控件，遵循系统 Dynamic Type、VoiceOver、减少动效与安全区域。")
                                .font(.footnote)
                                .foregroundStyle(palette.muted)
                        }
                        .listRowBackground(palette.card)
                    }
                    .listStyle(.insetGrouped)
                    .scrollContentBackground(.hidden)
                    .navigationTitle("原生组件")
                }
            }
            .tabItem { Label("组件", systemImage: "square.grid.2x2") }

            NavigationStack {
                MistAppleFeedbackGallery()
            }
            .tabItem { Label("状态", systemImage: "chart.bar.xaxis") }

            NavigationStack {
                MistApplePresentationGallery()
            }
            .tabItem { Label("交互", systemImage: "hand.tap") }
        }
        .tint(palette.primary)
        .environment(\.mistApplePaletteOverride, palette)
        .preferredColorScheme(appearance.scheme)
    }
}

struct MistAppleInputGallery: View {
    @MistApplePaletteValue private var palette
    @State private var name = ""
    @State private var password = ""
    @State private var query = ""
    @State private var selection = "所有"
    @State private var active = true
    @State private var selected = "图片"
    @State private var count = 3
    @State private var scale = 0.5
    @State private var customColor = Color.blue
    @State private var date = Date()
    @State private var attempted = false
    @State private var saved = false
    private let files = ["图片", "视频", "文档"]

    private var filtered: [String] {
        files.filter { query.isEmpty || $0.localizedCaseInsensitiveContains(query) }
    }

    var body: some View {
        MistAppleSurface {
            ScrollView {
                VStack(spacing: 16) {
                    MistAppleCard("按钮") {
                        Button("保存配置") {
                            attempted = true
                            saved = !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                        }
                        .buttonStyle(MistAppleButtonStyle())
                        Button("次要操作") {
                            attempted = false
                            saved = false
                        }
                        .buttonStyle(MistAppleButtonStyle(tone: .neutral))
                        Button("不可用操作") {}
                            .buttonStyle(MistAppleButtonStyle())
                            .disabled(true)
                        Button("清空表单", role: .destructive) {
                            name = ""
                            password = ""
                            attempted = false
                            saved = false
                        }
                        .buttonStyle(MistAppleButtonStyle(tone: .danger))
                    }
                    MistAppleCard("输入和搜索", subtitle: "地址和名称等文案可由接入应用本地化。") {
                        MistAppleInput(title: "名称", placeholder: "输入名称", text: $name,
                                       error: attempted && name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                                           ? "名称不能为空" : nil)
                        MistAppleInput(title: "访问密码（示例）", placeholder: "仅保存在当前视图",
                                       text: $password, secure: true)
                        MistAppleSearchField(query: $query, prompt: "搜索文件类型")
                        if filtered.isEmpty {
                            MistAppleStatePanel(state: .empty, actionTitle: "清除搜索") { query = "" }
                        } else {
                            ForEach(filtered, id: \.self) { item in
                                MistAppleSelectionRow(title: item, selected: selected == item) { selected = item }
                            }
                        }
                        if saved {
                            MistAppleNotice(status: .success, title: "保存成功", message: "仅更新当前示例状态，未连接服务。")
                        }
                    }
                    MistAppleCard("分段和开关") {
                        MistAppleSegmented(title: "资源筛选", options: ["所有", "收藏", "最近"],
                                           selection: $selection)
                        Text("当前：\(selection)").font(.subheadline).foregroundStyle(palette.muted)
                        MistAppleToggle(title: "显示隐藏项目", isOn: $active)
                        Stepper("并发任务：\(count)", value: $count, in: 1...10)
                            .frame(minHeight: MistAppleTokens.minTouch)
                        VStack(alignment: .leading, spacing: 6) {
                            Text("显示密度：\(Int(scale * 100))%").font(.subheadline)
                            Slider(value: $scale)
                                .accessibilityLabel("显示密度")
                        }
                        ColorPicker("强调色候选", selection: $customColor, supportsOpacity: false)
                            .frame(minHeight: MistAppleTokens.minTouch)
                        RoundedRectangle(cornerRadius: 10)
                            .fill(customColor)
                            .frame(height: 36)
                            .accessibilityLabel("当前选色预览")
                        Text("候选色仅显示色块。应用到语义色板前须重新生成并验证文本、背景和焦点对比。")
                            .font(.footnote)
                            .foregroundStyle(palette.muted)
                        DatePicker("日期", selection: $date, displayedComponents: .date)
                            .datePickerStyle(.compact)
                            .frame(minHeight: MistAppleTokens.minTouch)
                    }
                }
                .padding(16)
            }
            .navigationTitle("表单与选择")
            .navigationBarTitleDisplayMode(.inline)
            .scrollDismissesKeyboard(.interactively)
        }
    }
}

struct MistAppleFeedbackGallery: View {
    @MistApplePaletteValue private var palette
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var state: MistAppleContentState = .empty
    @State private var progress = 0.35
    @State private var page = 0
    @State private var forward = true
    @State private var retryTask: Task<Void, Never>?

    private func retry() {
        retryTask?.cancel()
        state = .loading
        retryTask = Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(650))
            guard !Task.isCancelled else { return }
            state = .ready
        }
    }

    private func changePage(_ delta: Int) {
        forward = delta > 0
        withAnimation(reduceMotion ? nil : .easeOut(duration: MistAppleTokens.motionContent)) {
            page = (page + delta + 3) % 3
        }
    }

    var body: some View {
        MistAppleSurface {
            ScrollView {
                VStack(spacing: 16) {
                    MistAppleCard("内容状态") {
                        Picker("模拟状态", selection: $state) {
                            ForEach(MistAppleContentState.allCases) { Text($0.rawValue).tag($0) }
                        }
                        .pickerStyle(.menu)
                        .frame(minHeight: MistAppleTokens.minTouch)
                        .onChange(of: state) { _, newValue in
                            if newValue != .loading { retryTask?.cancel() }
                        }
                        MistAppleStatePanel(
                            state: state,
                            actionTitle: state == .error || state == .offline ? "重试" : nil,
                            action: retry
                        )
                    }
                    MistAppleCard("语义反馈") {
                        MistAppleNotice(status: .success, title: "同步完成", message: "示例数据已更新。")
                        MistAppleNotice(status: .warning, title: "检查连接", message: "仍可以编辑本地内容。")
                        MistAppleNotice(status: .error, title: "发生错误", message: "确认信息后重试。")
                        MistAppleNotice(status: .info, title: "操作提示", message: "此页面仅模拟界面反馈。")
                        MistAppleBadge(status: .success, title: "正常")
                        MistAppleBadge(status: .warning, title: "待处理")
                        MistAppleBadge(status: .error, title: "异常")
                    }
                    MistAppleCard("进度与动效", subtitle: "只转换内容，不移动导航栏。系统减少动效时即时切换。") {
                        MistAppleProgress(title: "导出进度", value: progress)
                        HStack {
                            Button("推进") { progress = min(1, progress + 0.15) }
                                .buttonStyle(MistAppleButtonStyle())
                            Button("重置") { progress = 0 }
                                .buttonStyle(MistAppleButtonStyle(tone: .neutral))
                        }
                        Divider()
                        ZStack {
                            Text("内容 \(page + 1) / 3")
                                .font(.title3.weight(.medium))
                                .id(page)
                                .transition(reduceMotion ? .identity : .asymmetric(
                                    insertion: .move(edge: forward ? .trailing : .leading).combined(with: .opacity),
                                    removal: .opacity))
                        }
                        .frame(maxWidth: .infinity, minHeight: 64)
                        .clipped()
                        HStack {
                            MistAppleIconButton(title: "上一项", systemImage: "chevron.left") { changePage(-1) }
                            Spacer()
                            MistAppleIconButton(title: "下一项", systemImage: "chevron.right") { changePage(1) }
                        }
                    }
                }
                .padding(16)
            }
            .navigationTitle("反馈与任务")
            .navigationBarTitleDisplayMode(.inline)
            .onDisappear { retryTask?.cancel() }
        }
    }
}

struct MistApplePresentationGallery: View {
    @MistApplePaletteValue private var palette
    @State private var showSheet = false
    @State private var showAlert = false
    @State private var showConfirmation = false
    @State private var items = ["最近记录 A", "最近记录 B"]
    @State private var menuSelection = "列表"

    var body: some View {
        MistAppleSurface {
            List {
                Section("菜单与弹层") {
                    Menu {
                        Button("列表", systemImage: "list.bullet") { menuSelection = "列表" }
                        Button("网格", systemImage: "square.grid.2x2") { menuSelection = "网格" }
                    } label: {
                        MistAppleRow(title: "展示方式", subtitle: menuSelection, systemImage: "square.grid.2x2")
                    }
                    Button { showSheet = true } label: {
                        MistAppleRow(title: "详情面板", subtitle: "系统 Sheet 支持适应高度",
                                     systemImage: "rectangle.portrait.bottomhalf.inset.filled")
                    }
                    Button { showAlert = true } label: {
                        MistAppleRow(title: "提示弹窗", subtitle: "原生 Alert",
                                     systemImage: "info.circle")
                    }
                }
                .listRowBackground(palette.card)
                Section("可撤销记录") {
                    ForEach(items, id: \.self) { item in
                        MistAppleRow(title: item, systemImage: "doc.text")
                    }
                    Button("清空示例记录", role: .destructive) { showConfirmation = true }
                        .frame(minHeight: MistAppleTokens.minTouch)
                        .disabled(items.isEmpty)
                    if items.isEmpty {
                        Button("恢复示例记录") { items = ["最近记录 A", "最近记录 B"] }
                            .frame(minHeight: MistAppleTokens.minTouch)
                    }
                }
                .listRowBackground(palette.card)
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .navigationTitle("导航与弹层")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    MistAppleIconButton(title: "更多信息", systemImage: "ellipsis.circle") { showAlert = true }
                }
            }
            .sheet(isPresented: $showSheet) {
                NavigationStack {
                    MistAppleSurface {
                        ScrollView {
                            MistAppleCard("当前选择") {
                                MistAppleRow(title: "展示方式", subtitle: menuSelection)
                                MistAppleRow(title: "记录数", subtitle: String(items.count))
                                Button("完成") { showSheet = false }
                                    .buttonStyle(MistAppleButtonStyle())
                            }
                            .padding(16)
                        }
                        .navigationTitle("详情")
                        .navigationBarTitleDisplayMode(.inline)
                        .toolbar {
                            ToolbarItem(placement: .cancellationAction) {
                                Button("关闭") { showSheet = false }
                            }
                        }
                    }
                }
                .presentationDetents([.medium, .large])
                .presentationDragIndicator(.visible)
            }
            .alert("操作提示", isPresented: $showAlert) {
                Button("好", role: .cancel) {}
            } message: {
                Text("此操作只打开原生示例弹窗。")
            }
            .confirmationDialog("确认清空示例记录？", isPresented: $showConfirmation,
                                titleVisibility: .visible) {
                Button("清空", role: .destructive) { items.removeAll() }
                Button("取消", role: .cancel) {}
            } message: {
                Text("不影响任何实际业务数据；可以通过恢复示例记录重置。")
            }
        }
    }
}
