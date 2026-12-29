import SwiftUI
import Foundation
import UIKit

// Demo fixture. Copy the two native source files and generated MistAppleTokens.swift to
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
                                MistAppleMobileFormsGallery()
                            } label: {
                                MistAppleRow(title: "高级输入", subtitle: "多选 · 级联 · 日期区间 · 验证码 · 评分", systemImage: "slider.vertical.3")
                            }
                            NavigationLink {
                                MistAppleMobileDisplayGallery()
                            } label: {
                                MistAppleRow(title: "展示与反馈", subtitle: "头像 · 网格 · 轮播 · 步骤 · Toast", systemImage: "square.stack")
                            }
                            NavigationLink {
                                MistAppleMobileIndexGallery()
                            } label: {
                                MistAppleRow(title: "按索引定位", subtitle: "索引跳转 · 可选联系人", systemImage: "list.bullet.rectangle")
                            }
                            NavigationLink {
                                MistAppleMobilePagingGallery()
                            } label: {
                                MistAppleRow(title: "列表与分页", subtitle: "下拉刷新 · 无限加载 · 侧滑动作", systemImage: "arrow.down.circle")
                            }
                            NavigationLink {
                                MistAppleMobileImageGallery()
                            } label: {
                                MistAppleRow(title: "图像操作", subtitle: "照片选择 · 预览 · 缩放", systemImage: "photo")
                            }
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

 // MARK: - Extended mobile gallery (all examples are local, synthetic state)

struct MistAppleMobileFormsGallery: View {
    @State private var selection: Set<String> = ["图片"]
    @State private var path: [String] = []
    @State private var from = Date()
    @State private var until = Date()
    @State private var singleDate = Date()
    @State private var priority = "普通"
    @State private var notes = ""
    @State private var pin = ""
    @State private var rating = 3
    @State private var count = 1
    @State private var level = 0.5
    @State private var lower = 20.0
    @State private var upper = 80.0
    @State private var checked = false
    @State private var attempted = false
    private let tree = [
        MistAppleCascadeOption(id: "zj", title: "浙江", children: [
            MistAppleCascadeOption(id: "hz", title: "杭州", children: [
                MistAppleCascadeOption(id: "xh", title: "西湖区"),
                MistAppleCascadeOption(id: "gh", title: "拱墅区")]),
            MistAppleCascadeOption(id: "nb", title: "宁波")]),
        MistAppleCascadeOption(id: "js", title: "江苏", children: [
            MistAppleCascadeOption(id: "nj", title: "南京"),
            MistAppleCascadeOption(id: "sz", title: "苏州")])
    ]
    @MistApplePaletteValue private var palette
    var body: some View {
        MistAppleSurface {
            ScrollView {
                VStack(spacing: 16) {
                    MistAppleCard("多选 / Selector / CheckList") {
                        MistAppleMultiSelector(title: "资源类型（最多两项）",
                                               options: ["图片", "视频", "文档", "音频"],
                                               selection: $selection, maximum: 2)
                    }
                    MistAppleCard("级联 / Cascader / TreeSelect") {
                        MistAppleCascadePicker(title: "地区", options: tree, path: $path)
                        Text(path.isEmpty ? "尚未选择" : path.joined(separator: " / "))
                            .font(.footnote).foregroundStyle(palette.muted)
                    }
                    MistAppleCard("Picker / Calendar / DatePicker") {
                        Picker("优先级", selection: $priority) {
                            ForEach(["普通", "重要", "紧急"], id: \.self) { Text($0).tag($0) }
                        }.pickerStyle(.wheel).frame(height: 132)
                        DatePicker("日历", selection: $singleDate, displayedComponents: .date)
                            .datePickerStyle(.graphical)
                        DatePicker("日期时间", selection: $singleDate)
                            .datePickerStyle(.compact).frame(minHeight: MistAppleTokens.minTouch)
                        Divider()
                        MistAppleDateRange(start: $from, end: $until)
                    }
                    MistAppleCard("Form / TextArea / PasscodeInput") {
                        MistAppleTextArea(title: "备注", text: $notes, limit: 80,
                                          error: attempted && notes.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? "请填写备注" : nil)
                        MistApplePasscode(title: "演示验证码（仅本机）", code: $pin, length: 6)
                        MistAppleToggle(title: "确认使用示例数据", isOn: $checked)
                        Button("检查表单") { attempted = true }
                            .buttonStyle(MistAppleButtonStyle())
                        if attempted {
                            let valid = !notes.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && pin.count == 6 && checked
                            MistAppleNotice(status: valid ? .success : .warning,
                                            title: valid ? "校验通过" : "请完成必要字段",
                                            message: valid ? "仅演示校验，不提交任何内容。" : "填写备注、六位数字并确认示例范围。")
                        }
                        Button("清空验证码及文本") { notes = ""; pin = ""; attempted = false; checked = false }
                            .buttonStyle(MistAppleButtonStyle(tone: .neutral))
                    }
                    MistAppleCard("Rating / Stepper / Slider") {
                        MistAppleRating(value: $rating)
                        Stepper("数量：\(count)", value: $count, in: 1...10)
                            .frame(minHeight: MistAppleTokens.minTouch)
                        Text("音量 \(Int(level * 100))%").font(.subheadline)
                        Slider(value: $level).accessibilityLabel("音量")
                        MistAppleRangeSlider(title: "分数范围", bounds: 0...100, lower: $lower, upper: $upper)
                    }
                }.padding(16)
            }
            .navigationTitle("高级输入")
            .navigationBarTitleDisplayMode(.inline)
            .scrollDismissesKeyboard(.interactively)
        }
    }
}

struct MistAppleMobileDisplayGallery: View {
    @State private var expanded = true
    @State private var count = 2
    @State private var page = 0
    @State private var currentStep = 1
    @State private var notice = true
    @State private var toast: MistAppleToastMessage? = nil
    @State private var skeleton = true
    @State private var showPopover = false
    @State private var showTag = true
    @State private var fullText = false
    private let steps = [
        MistAppleStep(id: "draft", title: "草稿", detail: "已完成资料录入"),
        MistAppleStep(id: "review", title: "复核", detail: "人工确认"),
        MistAppleStep(id: "done", title: "完成", detail: "归档")
    ]
    private let pageTitles = ["题库资料", "学习记录", "偏好设置"]
    private let symbols = ["book.closed", "clock.arrow.circlepath", "gearshape"]
    @MistApplePaletteValue private var palette
    var body: some View {
        MistAppleSurface {
            ScrollView {
                VStack(spacing: 16) {
                    MistAppleCard("Avatar / Badge / Grid") {
                        ViewThatFits {
                            HStack {
                                MistAppleAvatar(name: "示例用户")
                                MistAppleAvatar(name: "管理员", systemImage: "person.crop.circle.badge.checkmark")
                                MistAppleCountBadge(count: count)
                            }
                            VStack(alignment: .leading) {
                                MistAppleAvatar(name: "示例用户")
                                MistAppleCountBadge(count: count)
                            }
                        }
                        HStack {
                            Button("增加") { count = min(110, count + 1) }.buttonStyle(MistAppleButtonStyle())
                            Button("清零") { count = 0 }.buttonStyle(MistAppleButtonStyle(tone: .neutral))
                        }
                        MistAppleGrid {
                            ForEach(Array(pageTitles.enumerated()), id: \.offset) { index, label in
                                Button {
                                    toast = MistAppleToastMessage(title: "选择了 " + label, status: .info)
                                } label: {
                                    VStack(spacing: 6) {
                                        Image(systemName: symbols[index]).font(.title2)
                                        Text(label).font(.subheadline)
                                    }
                                    .frame(maxWidth: .infinity, minHeight: 68)
                                }
                                .buttonStyle(MistAppleButtonStyle(tone: .neutral))
                            }
                        }
                    }
                    MistAppleCard("Tag / Ellipsis / WaterMark") {
                        if showTag {
                            MistAppleTag(title: "示例标签", onRemove: { showTag = false })
                        } else {
                            Button("恢复标签") { showTag = true }.buttonStyle(MistAppleButtonStyle(tone: .neutral))
                        }
                        MistAppleExpandableText(text: "这里展示可展开的中文说明内容。文本通过系统行高适应动态字号与窄屏；用户可以通过按钮展开长内容，不需要点击不可访问的小图标。使用水印仅作为来源标识，不改变内容权限，也不阻止复制或截图。", lines: 2, expanded: $fullText)
                            .padding(8)
                            .mistAppleWatermark("Demo")
                    }
                    MistAppleCard("Collapse / Popover") {
                        MistAppleDisclosure(title: "显示详细信息", expanded: $expanded) {
                            Text("系统 DisclosureGroup 会保留展开/收起的无障碍状态。")
                        }
                        Button("打开说明浮层") { showPopover = true }
                            .buttonStyle(MistAppleButtonStyle(tone: .neutral))
                            .popover(isPresented: $showPopover) {
                                MistAppleSurface {
                                    VStack(spacing: 14) {
                                        Text("原生 Popover").font(.headline)
                                        Text("窄屏上由系统自适应呈现。").font(.subheadline)
                                        Button("关闭") { showPopover = false }.buttonStyle(MistAppleButtonStyle())
                                    }.padding(20)
                                }
                            }
                    }
                    MistAppleCard("Swiper / PageIndicator") {
                        MistApplePager(count: pageTitles.count, page: $page) { index in
                            VStack(spacing: 12) {
                                Image(systemName: symbols[index]).font(.largeTitle).foregroundStyle(palette.primary)
                                Text(pageTitles[index]).font(.title3.weight(.medium))
                            }
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .background(palette.well, in: RoundedRectangle(cornerRadius: 12))
                        }
                    }
                    MistAppleCard("Steps / ProgressCircle") {
                        MistAppleSteps(steps: steps, current: currentStep)
                        MistAppleProgressRing(title: "处理进度", value: Double(currentStep), total: Double(steps.count))
                        HStack {
                            Button("上一步") { currentStep = max(0, currentStep - 1) }.buttonStyle(MistAppleButtonStyle(tone: .neutral))
                                .disabled(currentStep == 0)
                            Button("下一步") { currentStep = min(steps.count, currentStep + 1) }.buttonStyle(MistAppleButtonStyle())
                                .disabled(currentStep == steps.count)
                        }
                    }
                    MistAppleCard("NoticeBar / Skeleton / Toast") {
                        if notice {
                            MistAppleNoticeBar(title: "这里是可关闭的本地通知。", onClose: { notice = false })
                        } else {
                            Button("恢复通知") { notice = true }.buttonStyle(MistAppleButtonStyle(tone: .neutral))
                        }
                        MistAppleToggle(title: "显示骨架状态", isOn: $skeleton)
                        if skeleton { MistAppleSkeleton(rows: 4) }
                        else { MistAppleRow(title: "内容已加载", subtitle: "没有动画闪烁", systemImage: "checkmark") }
                        Button("显示 Toast") {
                            toast = MistAppleToastMessage(title: "本地操作成功", status: .success)
                        }.buttonStyle(MistAppleButtonStyle())
                    }
                }.padding(16)
            }.navigationTitle("展示与反馈")
                .navigationBarTitleDisplayMode(.inline)
                .mistAppleToast($toast)
        }
        .onDisappear { toast = nil }
    }
}

struct MistAppleMobileIndexGallery: View {
    @State private var chosen = "尚未选择"
    @MistApplePaletteValue private var palette
    private let sections = [
        MistAppleIndexSection(id: "a", title: "A", items: ["安宁", "安然", "阿林"]),
        MistAppleIndexSection(id: "b", title: "B", items: ["白云", "柏松", "北辰"]),
        MistAppleIndexSection(id: "c", title: "C", items: ["陈墨", "程新", "常青"]),
        MistAppleIndexSection(id: "d", title: "D", items: ["丁然", "董宁", "段云"]),
        MistAppleIndexSection(id: "l", title: "L", items: ["林晚", "陆遥", "李木"]),
        MistAppleIndexSection(id: "z", title: "Z", items: ["周予安", "赵新", "郑川"])
    ]
    var body: some View {
        MistAppleSurface {
            VStack(spacing: 10) {
                Text("IndexBar · 当前选择：\(chosen)").font(.headline).frame(maxWidth: .infinity, alignment: .leading)
                MistAppleIndexedList(sections: sections, onSelect: { chosen = $0 })
            }.padding(16).navigationTitle("按索引定位")
                .navigationBarTitleDisplayMode(.inline)
        }
    }
}

private struct MistAppleDemoPageRow: Identifiable { var id: Int; var pinned = false }
struct MistAppleMobilePagingGallery: View {
    @State private var rows = (1...12).map { MistAppleDemoPageRow(id: $0) }
    @State private var cursor = 13
    @State private var error: String? = nil
    @State private var failNext = false
    @State private var pending: Int? = nil
    @State private var confirm = false
    @State private var deleted: MistAppleDemoPageRow? = nil
    @MistApplePaletteValue private var palette
    @MainActor private func refresh() async {
        try? await Task.sleep(for: .milliseconds(400))
        guard !Task.isCancelled else { return }
        rows = (1...12).map { MistAppleDemoPageRow(id: $0) }
        cursor = 13; error = nil; failNext = false; deleted = nil
    }
    @MainActor private func loadMore() async {
        guard cursor <= 36 else { return }
        try? await Task.sleep(for: .milliseconds(400))
        guard !Task.isCancelled else { return }
        if failNext {
            failNext = false
            error = "模拟加载失败，重试不会丢失已加载记录。"
            return
        }
        error = nil
        let end = min(36, cursor + 11)
        rows.append(contentsOf: (cursor...end).map { MistAppleDemoPageRow(id: $0) })
        cursor = end + 1
    }
    var body: some View {
        MistAppleSurface {
            VStack(alignment: .leading, spacing: 0) {
                VStack(alignment: .leading, spacing: 4) {
                    MistAppleToggle(title: "下一批次模拟失败", isOn: $failNext)
                    Text("下拉刷新、滚至底部自动分页。左滑操作，右滑置顶（只变更当前示例）。")
                        .font(.footnote).foregroundStyle(palette.muted)
                    if let deleted {
                        Button("撤销删除记录 \(deleted.id)") {
                            rows.append(deleted); rows.sort { $0.id < $1.id }; self.deleted = nil
                        }.buttonStyle(MistAppleButtonStyle(tone: .neutral))
                    }
                }.padding(.horizontal, 16)
                MistApplePagingList(items: rows, hasMore: cursor <= 36, error: error,
                                    onRefresh: refresh, onLoadMore: loadMore) { item in
                    MistAppleRow(title: "示例记录 \(item.id)",
                                 subtitle: item.pinned ? "已置顶标记" : "可侧滑操作",
                                 systemImage: item.pinned ? "pin.fill" : "doc")
                    .swipeActions(edge: .leading, allowsFullSwipe: false) {
                        Button(item.pinned ? "取消标记" : "置顶标记") {
                            if let index = rows.firstIndex(where: { $0.id == item.id }) { rows[index].pinned.toggle() }
                        }.tint(palette.primary)
                    }
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button("删除", role: .destructive) { pending = item.id; confirm = true }
                    }
                    .accessibilityAction(named: Text(item.pinned ? "取消标记" : "置顶标记")) {
                        if let index = rows.firstIndex(where: { $0.id == item.id }) { rows[index].pinned.toggle() }
                    }
                    .accessibilityAction(named: Text("删除")) { pending = item.id; confirm = true }
                }
            }.navigationTitle("列表与分页")
                .navigationBarTitleDisplayMode(.inline)
                .confirmationDialog("移除这条示例记录？", isPresented: $confirm, titleVisibility: .visible) {
                    Button("移除", role: .destructive) {
                        if let id = pending, let index = rows.firstIndex(where: { $0.id == id }) { deleted = rows.remove(at: index) }
                        pending = nil
                    }
                    Button("取消", role: .cancel) { pending = nil }
                }
        }
    }
}

struct MistAppleMobileImageGallery: View {
    @State private var selected: UIImage? = nil
    @State private var viewer = false
    var body: some View {
        MistAppleSurface {
            ScrollView {
                VStack(spacing: 16) {
                    MistAppleCard("Image / ImageUploader") {
                        MistApplePhotoInput(image: $selected)
                    }
                    MistAppleCard("ImageViewer") {
                        Button("打开示例 / 已选图像") { viewer = true }.buttonStyle(MistAppleButtonStyle())
                        Text("系统图片预览支持双指缩放、拖动和可访问放大/缩小按钮。")
                            .font(.subheadline)
                    }
                }.padding(16)
            }
            .navigationTitle("图像操作")
            .navigationBarTitleDisplayMode(.inline)
            .sheet(isPresented: $viewer) {
                NavigationStack {
                    MistAppleSurface {
                        if let image = selected ?? UIImage(systemName: "photo.on.rectangle.angled") {
                            MistAppleImageViewer(image: image, title: selected == nil ? "示例图像" : "选中的图像").padding(16)
                        } else {
                            MistAppleStatePanel(state: .empty)
                        }
                    }
                    .navigationTitle("图像查看")
                    .toolbar { ToolbarItem(placement: .cancellationAction) { Button("关闭") { viewer = false } } }
                }
            }
        }
    }
}
