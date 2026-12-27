import { defineComponent, ref } from 'vue'
import {
  Alert,
  AlertDialog,
  Button,
  Dialog,
  Drawer,
  Input,
  Popover,
  Result,
  Skeleton,
  Tooltip,
  message,
  notification,
  toast,
} from '@/ui'

import PageContainer from '@/components/PageContainer'
import DemoBlock from '@/components/DemoBlock'
import * as u from '@/styles/utility'
import s from './feedback.module.scss'

type MessageBoxMode = 'confirm' | 'alert' | 'prompt'

export default defineComponent({
  name: 'ComponentsFeedbackPage',
  setup() {
    const dialogVisible = ref(false)
    const drawerVisible = ref(false)
    const confirmOpen = ref(false)
    const boxMode = ref<MessageBoxMode | null>(null)
    const promptValue = ref('')
    const boxLoading = ref(false)

    function confirmDelete() {
      message.success('已确认删除')
    }

    function openBox(mode: MessageBoxMode) {
      promptValue.value = ''
      boxMode.value = mode
    }

    function cancelBox() {
      boxMode.value = null
      message.info('已取消')
    }

    function confirmBox() {
      if (boxMode.value === 'prompt') {
        message.success(`输入：${promptValue.value}`)
      } else {
        message.success('已确认')
      }
      boxMode.value = null
    }

    function showFullLoading() {
      const handle = toast.loading('加载中…')
      window.setTimeout(() => handle.close(), 1200)
    }

    function showBoxLoading() {
      boxLoading.value = true
      window.setTimeout(() => (boxLoading.value = false), 1200)
    }

    return () => (
      <PageContainer
        title="反馈组件"
        subtitle="提示、弹窗、抽屉、消息等反馈类组件。toast（sonner 风格）/ message / notification 都是命令式 API，在 TSX 里直接调用。"
      >
        {{
          default: () => (
            <div class={u.stackCol}>
              <DemoBlock
                title="Alert"
                desc="警告提示；tone 决定语义色，description 属性或默认插槽放详细说明。"
                block
              >
                <div class={s.alertStack}>
                  <Alert title="默认提示" tone="info" showIcon />
                  <Alert title="成功提示" tone="success" showIcon />
                  <Alert title="警告提示" tone="warning" showIcon />
                  <Alert title="错误提示" tone="error" showIcon />
                  <Alert
                    title="带描述的提示"
                    tone="info"
                    description="description 属性适合纯文本说明。"
                    showIcon
                  />
                  <Alert tone="success" showIcon>
                    {{
                      title: () => <span class={u.fontMedium}>title 具名插槽</span>,
                      default: () => (
                        <div class={u.textSm}>默认插槽作为描述内容，可放任意节点。</div>
                      ),
                    }}
                  </Alert>
                  <Alert title="可关闭" tone="info" closable showIcon />
                </div>
              </DemoBlock>

              <DemoBlock
                title="Toast · Sonner 风格"
                desc="右下角堆叠：连续点几条叠在一起，鼠标移入展开、移出收起；向右侧拖动卡片可直接划掉。悬停期间自动关闭计时暂停。"
                block
              >
                <div class={`${u.flex} ${u.flexWrap} ${u.itemsCenter} ${u.gap3}`}>
                  <Button onClick={() => toast('Event has been created')}>默认</Button>
                  <Button
                    tone="success"
                    onClick={() => toast.success('已保存更改', { description: '所有修改已同步到云端' })}
                  >
                    success + 描述
                  </Button>
                  <Button
                    tone="warning"
                    onClick={() =>
                      toast.warning('存储空间即将用尽', { description: '剩余空间不足 10%' })
                    }
                  >
                    warning
                  </Button>
                  <Button
                    tone="danger"
                    onClick={() =>
                      toast.error('部署失败', {
                        description: '构建阶段退出码 1，请检查日志。',
                        action: { label: '查看日志', onClick: () => message.info('打开日志面板') },
                      })
                    }
                  >
                    error + action
                  </Button>
                  <Button
                    onClick={() =>
                      toast.promise(
                        new Promise((resolve) => window.setTimeout(resolve, 1500)),
                        { loading: '正在提交…', success: '提交成功', error: '提交失败' },
                      )
                    }
                  >
                    promise
                  </Button>
                  <Button onClick={() => toast.destroy()}>清空全部</Button>
                </div>
              </DemoBlock>

              <DemoBlock
                title="Message · 命令式"
                desc="从 @/ui 直接调用，不需要挂载组件；返回的 handle 可手动 close。"
              >
                <Button onClick={() => message.open('这是一条普通消息')}>基础用法</Button>
                <Button tone="success" onClick={() => message.success('操作成功')}>
                  success
                </Button>
                <Button tone="warning" onClick={() => message.warning('请检查输入')}>
                  warning
                </Button>
                <Button tone="danger" onClick={() => message.error('请求失败')}>
                  error
                </Button>
                <Button
                  onClick={() =>
                    message.open('带配置的消息：3 秒关闭、可关闭', {
                      duration: 3000,
                      closable: true,
                    })
                  }
                >
                  带配置
                </Button>
              </DemoBlock>

              <DemoBlock
                title="MessageBox · Dialog 组合"
                desc="自建 UI 用 Dialog / AlertDialog 的声明式组合替代命令式 MessageBox：确定走按钮回调，取消回写开关。"
              >
                <Button onClick={() => openBox('confirm')}>confirm</Button>
                <Button onClick={() => openBox('alert')}>alert</Button>
                <Button onClick={() => openBox('prompt')}>prompt</Button>
                <AlertDialog.Root
                  open={boxMode.value !== null}
                  onOpenChange={(open: boolean) => {
                    if (!open) boxMode.value = null
                  }}
                >
                  <AlertDialog.Portal>
                    <AlertDialog.Backdrop />
                    <AlertDialog.Popup class={s.boxPopup}>
                      <AlertDialog.Title>提示</AlertDialog.Title>
                      <AlertDialog.Description>
                        {boxMode.value === 'prompt'
                          ? '请输入变更原因。'
                          : boxMode.value === 'alert'
                            ? '只有确定按钮的告知型弹窗。'
                            : '确定要执行这个操作吗？'}
                      </AlertDialog.Description>
                      {boxMode.value === 'prompt' ? (
                        <Input
                          modelValue={promptValue.value}
                          {...{ placeholder: '原因' }}
                          onUpdate:modelValue={(value: string) => (promptValue.value = value)}
                        />
                      ) : null}
                      <div class={s.dialogFooter}>
                        {boxMode.value === 'alert' ? null : (
                          <Button variant="outline" onClick={cancelBox}>
                            取消
                          </Button>
                        )}
                        <Button variant="solid" tone="primary" onClick={confirmBox}>
                          确定
                        </Button>
                      </div>
                    </AlertDialog.Popup>
                  </AlertDialog.Portal>
                </AlertDialog.Root>
              </DemoBlock>

              <DemoBlock
                title="Notification · 命令式"
                desc="右上角通知卡片，适合系统级提醒；比 Message 支持更多内容结构。"
              >
                <Button
                  onClick={() =>
                    notification.open({ title: '通知标题', description: '这是一条基础通知' })
                  }
                >
                  基础用法
                </Button>
                <Button
                  tone="success"
                  onClick={() =>
                    notification.success('保存成功', '数据已同步到服务器', { duration: 3000 })
                  }
                >
                  success
                </Button>
                <Button
                  tone="warning"
                  onClick={() =>
                    notification.warning('磁盘告警', '剩余空间不足 10%', {
                      position: 'bottom-right',
                    })
                  }
                >
                  指定位置
                </Button>
              </DemoBlock>

              <DemoBlock
                title="Loading · 加载态"
                desc="命令式加载用 toast.loading；局部加载用 Skeleton 切换，不需要注册任何指令。"
                block
              >
                <div class={`${u.flex} ${u.flexWrap} ${u.itemsCenter} ${u.gap3}`}>
                  <Button variant="solid" tone="primary" onClick={showFullLoading}>
                    全屏 Loading
                  </Button>
                  <Button onClick={showBoxLoading}>局部 Loading</Button>
                </div>
                <div class={s.loadingBoxStyle}>
                  {boxLoading.value ? (
                    <div class={s.loadingSkeleton}>
                      <Skeleton rows={2} animated />
                    </div>
                  ) : (
                    '局部加载：Skeleton 占位'
                  )}
                </div>
                <p class={s.noteText}>
                  命令式 loading 由
                  <code class={s.noteCode}>toast.loading()</code>
                  提供，返回的 handle 调用
                  <code class={s.noteCode}>close()</code>
                  即可关闭；局部加载直接用 Skeleton 控制显隐。
                </p>
              </DemoBlock>

              <DemoBlock
                title="Dialog"
                desc="对话框；open 控制显隐，Popup 内的 Title / Description / 按钮自行组合。"
              >
                <Button variant="solid" tone="primary" onClick={() => (dialogVisible.value = true)}>
                  打开对话框
                </Button>
                <Dialog.Root
                  open={dialogVisible.value}
                  onOpenChange={(open: boolean) => (dialogVisible.value = open)}
                >
                  <Dialog.Portal>
                    <Dialog.Backdrop />
                    <Dialog.Popup class={s.dialogPopup}>
                      <Dialog.Title>对话框标题</Dialog.Title>
                      <Dialog.Description class={s.textSmSecondary}>
                        正文走 Description。open 控制显隐，关闭时通过 onOpenChange 回写。
                      </Dialog.Description>
                      <div class={s.dialogFooter}>
                        <Button variant="outline" onClick={() => (dialogVisible.value = false)}>
                          取消
                        </Button>
                        <Button
                          variant="solid"
                          tone="primary"
                          onClick={() => (dialogVisible.value = false)}
                        >
                          确定
                        </Button>
                      </div>
                    </Dialog.Popup>
                  </Dialog.Portal>
                </Dialog.Root>
              </DemoBlock>

              <DemoBlock title="Drawer" desc="抽屉；side 控制方向，size 控制尺寸。">
                <Button variant="solid" tone="primary" onClick={() => (drawerVisible.value = true)}>
                  打开抽屉
                </Button>
                <Drawer.Root
                  open={drawerVisible.value}
                  onOpenChange={(open: boolean) => (drawerVisible.value = open)}
                  side="right"
                  size="320px"
                >
                  <Drawer.Portal>
                    <Drawer.Backdrop />
                    <Drawer.Popup>
                      <Drawer.Title>抽屉标题</Drawer.Title>
                      <Drawer.Description class={s.textSmSecondary}>
                        抽屉内容。side 可选 top / right / bottom / left。
                      </Drawer.Description>
                      <div class={s.dialogFooter}>
                        <Button variant="outline" onClick={() => (drawerVisible.value = false)}>
                          关闭
                        </Button>
                        <Button
                          variant="solid"
                          tone="primary"
                          onClick={() => (drawerVisible.value = false)}
                        >
                          保存
                        </Button>
                      </div>
                    </Drawer.Popup>
                  </Drawer.Portal>
                </Drawer.Root>
              </DemoBlock>

              <DemoBlock
                title="Popconfirm · AlertDialog 组合"
                desc="气泡确认框用 AlertDialog 实现：按钮打开，确认 / 取消走 onOpenChange 与按钮回调。"
              >
                <Button
                  variant="outline"
                  tone="danger"
                  onClick={() => (confirmOpen.value = true)}
                >
                  删除
                </Button>
                <AlertDialog.Root
                  open={confirmOpen.value}
                  onOpenChange={(open: boolean) => (confirmOpen.value = open)}
                >
                  <AlertDialog.Portal>
                    <AlertDialog.Backdrop />
                    <AlertDialog.Popup class={s.boxPopup}>
                      <AlertDialog.Title>确定要删除这条记录吗？</AlertDialog.Title>
                      <AlertDialog.Description>删除后不可恢复。</AlertDialog.Description>
                      <div class={s.dialogFooter}>
                        <Button variant="outline" onClick={() => (confirmOpen.value = false)}>
                          取消
                        </Button>
                        <Button
                          variant="solid"
                          tone="danger"
                          onClick={() => {
                            confirmOpen.value = false
                            confirmDelete()
                          }}
                        >
                          删除
                        </Button>
                      </div>
                    </AlertDialog.Popup>
                  </AlertDialog.Portal>
                </AlertDialog.Root>
              </DemoBlock>

              <DemoBlock
                title="Popover"
                desc="信息浮层；点击触发用 Popover，悬停触发用 Tooltip，结构都是 Root / Trigger / Positioner / Popup。"
              >
                <Popover.Root side="top">
                  <Popover.Trigger as={Button}>点击弹出</Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Positioner>
                      <Popover.Popup class={s.popoverPopup}>
                        <div class={s.popoverText}>
                          浮层内容可以放<b>富文本</b>或任意组件。
                        </div>
                      </Popover.Popup>
                    </Popover.Positioner>
                  </Popover.Portal>
                </Popover.Root>
                <Tooltip.Root side="bottom">
                  <Tooltip.Trigger as={Button}>悬停弹出</Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Positioner>
                      <Tooltip.Popup class={s.popoverPopup}>
                        <div class={s.popoverTitle}>带标题</div>
                        <div class={s.popoverText}>悬停展示带结构的浮层内容。</div>
                      </Tooltip.Popup>
                    </Tooltip.Positioner>
                  </Tooltip.Portal>
                </Tooltip.Root>
              </DemoBlock>

              <DemoBlock
                title="Tooltip"
                desc="文字提示；content 直接放节点，需要结构时在 Popup 内自行排版。"
              >
                <Tooltip.Root side="top">
                  <Tooltip.Trigger as={Button}>悬停查看</Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Positioner>
                      <Tooltip.Popup class={s.tooltipPopup}>这是一段提示</Tooltip.Popup>
                    </Tooltip.Positioner>
                  </Tooltip.Portal>
                </Tooltip.Root>
                <Tooltip.Root side="bottom">
                  <Tooltip.Trigger as={Button}>自定义内容</Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Positioner>
                      <Tooltip.Popup class={s.tooltipPopup}>
                        <span>
                          插槽内容支持<strong>富文本</strong>
                        </span>
                      </Tooltip.Popup>
                    </Tooltip.Positioner>
                  </Tooltip.Portal>
                </Tooltip.Root>
              </DemoBlock>

              <DemoBlock
                title="Result"
                desc="结果页；status 可选 success / warning / info / error，extra 插槽放操作区。"
                block
              >
                <div class={s.resultRow}>
                  <Result status="success" title="操作成功" subTitle="数据已提交">
                    {{
                      extra: () => (
                        <Button variant="solid" tone="primary">
                          返回列表
                        </Button>
                      ),
                    }}
                  </Result>
                  <Result status="warning" title="有风险操作" subTitle="请确认后再继续">
                    {{
                      extra: () => <Button>查看详情</Button>,
                    }}
                  </Result>
                  <Result status="error" title="提交失败" subTitle="网络异常，请稍后重试">
                    {{
                      extra: () => (
                        <Button variant="solid" tone="primary">
                          重新提交
                        </Button>
                      ),
                    }}
                  </Result>
                </div>
              </DemoBlock>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
