import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from 'vue'
import {
  Portal,
  cx,
  dataAttr,
  isBrowser,
  useControllableState,
  useDismiss,
  useFocusTrap,
  usePresence,
  useScrollLock,
} from '../core'
import s from './Image.module.scss'

export type ImageFit = 'fill' | 'contain' | 'cover' | 'none' | 'scale-down'
export type ImageLoadingState = 'idle' | 'loading' | 'loaded' | 'error'

/** SCSS Modules 配置为 camelCaseOnly：`fit-scale-down` → `fitScaleDown` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

const toSize = (value?: number | string): string | undefined =>
  typeof value === 'number' ? `${value}px` : value

/** 默认失败占位：内联的「破图」图标 */
function BrokenIcon() {
  return (
    <svg viewBox="0 0 48 48" width="1em" height="1em" fill="none" aria-hidden="true">
      <rect
        x="6"
        y="8"
        width="36"
        height="30"
        rx="3"
        stroke="currentColor"
        stroke-width="2"
      />
      <path d="M6 30l9-9 8 8 5-4 14 12" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
      <circle cx="31" cy="18" r="3" stroke="currentColor" stroke-width="2" />
      <path d="M10 42l28-36" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  )
}

/**
 * Image —— 图片。
 *
 * • `lazy` 用 IntersectionObserver，进入视口前不设置 src
 * • 预览层走 Portal + usePresence + useScrollLock + useFocusTrap，
 *   Esc / 点击空白区域关闭，支持缩放、旋转、多图左右切换
 * • 加载失败渲染 `fallback`（图片地址或插槽），未失败时用 `placeholder` 占位
 */
export const Image = defineComponent({
  name: 'UIImage',
  inheritAttrs: false,
  props: {
    src: { type: String, default: undefined },
    alt: { type: String, default: '' },
    fit: { type: String as PropType<ImageFit>, default: 'fill' },
    width: { type: [String, Number] as PropType<number | string>, default: undefined },
    height: { type: [String, Number] as PropType<number | string>, default: undefined },
    /** 点击打开大图预览 */
    preview: { type: Boolean, default: false },
    /** 预览时的图片地址（默认用 src） */
    previewSrc: { type: String, default: undefined },
    /** 多图预览列表，支持左右切换 */
    previewSrcList: { type: Array as PropType<string[]>, default: undefined },
    /** 受控的预览开关（不传则内部维护） */
    previewOpen: { type: Boolean, default: undefined },
    defaultPreviewOpen: { type: Boolean, default: false },
    onPreviewOpenChange: {
      type: Function as PropType<(open: boolean) => void>,
      default: undefined,
    },
    /** 加载失败时的占位图地址 */
    fallback: { type: String, default: undefined },
    /** 加载中的占位图地址 */
    placeholder: { type: String, default: undefined },
    lazy: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const rootRef = ref<HTMLElement | null>(null)
    const dialogRef = ref<HTMLElement | null>(null)
    const closeBtnRef = ref<HTMLElement | null>(null)

    const loadState = ref<ImageLoadingState>(props.src ? 'loading' : 'idle')
    const shouldLoad = ref(!props.lazy)

    const previewIndex = ref(0)
    const scale = ref(1)
    const rotate = ref(0)

    const images = computed(() => {
      if (props.previewSrcList?.length) return props.previewSrcList
      const single = props.previewSrc ?? props.src
      return single ? [single] : []
    })

    const startIndex = computed(() => {
      const target = props.previewSrc ?? props.src
      const index = target ? images.value.indexOf(target) : -1
      return index >= 0 ? index : 0
    })

    const currentImage = computed(() => images.value[previewIndex.value] ?? '')

    const [open, setOpen] = useControllableState<boolean>({
      prop: () => props.previewOpen,
      defaultProp: props.defaultPreviewOpen,
    })

    const { mounted, status: presenceStatus } = usePresence(open, dialogRef)

    useScrollLock(open)
    useFocusTrap({ open, container: dialogRef, initialFocus: closeBtnRef })
    // 预览层铺满全屏，外部点击由「空白区域」自己判断，这里只处理 Esc
    useDismiss({
      open,
      floating: dialogRef,
      outsidePress: false,
      onDismiss: () => closePreview(),
    })

    function openPreview(): void {
      if (!props.preview || images.value.length === 0) return
      previewIndex.value = startIndex.value
      scale.value = 1
      rotate.value = 0
      setOpen(true)
      props.onPreviewOpenChange?.(true)
    }

    function closePreview(): void {
      if (!open.value) return
      setOpen(false)
      props.onPreviewOpenChange?.(false)
    }

    function step(delta: number): void {
      const total = images.value.length
      if (total <= 1) return
      previewIndex.value = (previewIndex.value + delta + total) % total
      scale.value = 1
      rotate.value = 0
    }

    function zoom(delta: number): void {
      const next = Math.min(4, Math.max(0.5, scale.value + delta))
      scale.value = Math.round(next * 100) / 100
    }

    function rotateBy(degrees: number): void {
      rotate.value = (rotate.value + degrees + 360) % 360
    }

    // ---------------- 懒加载 ----------------
    let observer: IntersectionObserver | null = null

    function disconnectObserver(): void {
      observer?.disconnect()
      observer = null
    }

    onMounted(() => {
      if (!props.lazy || !isBrowser) {
        shouldLoad.value = true
        return
      }
      if (typeof IntersectionObserver === 'undefined') {
        shouldLoad.value = true
        return
      }
      const el = rootRef.value
      if (!el) {
        shouldLoad.value = true
        return
      }
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            shouldLoad.value = true
            disconnectObserver()
          }
        },
        { rootMargin: '200px' },
      )
      observer.observe(el)
    })

    onBeforeUnmount(disconnectObserver)

    watch(
      () => props.lazy,
      (lazy) => {
        if (!lazy) {
          shouldLoad.value = true
          disconnectObserver()
        }
      },
    )

    watch(
      () => props.src,
      () => {
        loadState.value = props.src ? 'loading' : 'idle'
      },
    )

    return () => {
      const hasSrc = Boolean(props.src)
      const showFallback = !hasSrc || loadState.value === 'error'
      const showPlaceholder = !showFallback && loadState.value !== 'loaded'
      const previewable = props.preview && images.value.length > 0

      const userClick = attrs.onClick as ((event: MouseEvent) => void) | undefined

      return (
        <>
          <div
            {...attrs}
            ref={rootRef}
            class={cx(
              s.root,
              previewable && s.previewable,
              attrs.class as string,
            )}
            style={[
              { width: toSize(props.width), height: toSize(props.height) },
              attrs.style as any,
            ]}
            data-status={loadState.value}
            data-fit={props.fit}
            onClick={(event: MouseEvent) => {
              userClick?.(event)
              if (!previewable) return
              openPreview()
            }}
          >
            {showPlaceholder ? (
              <div class={s.placeholder} aria-hidden="true">
                {props.placeholder ? (
                  <img class={s.placeholderImg} src={props.placeholder} alt="" />
                ) : null}
              </div>
            ) : null}

            {hasSrc && shouldLoad.value ? (
              <img
                class={cx(
                  s.img,
                  s[`fit${camel(props.fit)}`],
                  loadState.value !== 'loaded' && s.imgLoading,
                )}
                src={props.src}
                alt={props.alt}
                draggable={false}
                onLoad={() => {
                  loadState.value = 'loaded'
                }}
                onError={() => {
                  loadState.value = 'error'
                }}
              />
            ) : null}

            {showFallback ? (
              <div class={s.fallback}>
                {slots.fallback ? (
                  slots.fallback()
                ) : props.fallback ? (
                  <img class={s.fallbackImg} src={props.fallback} alt={props.alt} />
                ) : (
                  <BrokenIcon />
                )}
              </div>
            ) : null}
          </div>

          {mounted.value ? (
            <Portal>
              <div
                class={s.mask}
                data-starting-style={dataAttr(presenceStatus.value === 'starting')}
                data-ending-style={dataAttr(presenceStatus.value === 'ending')}
                onClick={(event: MouseEvent) => {
                  if (event.target === event.currentTarget) closePreview()
                }}
              >
                <div
                  ref={(el: unknown) => {
                    dialogRef.value = el as HTMLElement | null
                  }}
                  class={s.dialog}
                  role="dialog"
                  aria-modal="true"
                  aria-label="图片预览"
                  tabindex={-1}
                  data-starting-style={dataAttr(presenceStatus.value === 'starting')}
                  data-ending-style={dataAttr(presenceStatus.value === 'ending')}
                  onKeydown={(event: KeyboardEvent) => {
                    if (event.key === 'ArrowLeft') {
                      event.preventDefault()
                      step(-1)
                    } else if (event.key === 'ArrowRight') {
                      event.preventDefault()
                      step(1)
                    } else if (event.key === '+' || event.key === '=') {
                      event.preventDefault()
                      zoom(0.5)
                    } else if (event.key === '-') {
                      event.preventDefault()
                      zoom(-0.5)
                    }
                  }}
                >
                  <div
                    class={s.viewport}
                    onClick={(event: MouseEvent) => {
                      if (event.target === event.currentTarget) closePreview()
                    }}
                  >
                    {currentImage.value ? (
                      <img
                        class={s.previewImg}
                        src={currentImage.value}
                        alt={props.alt}
                        draggable={false}
                        style={{
                          transform: `scale(${scale.value}) rotate(${rotate.value}deg)`,
                        }}
                      />
                    ) : null}
                  </div>

                  {images.value.length > 1 ? (
                    <>
                      <button
                        type="button"
                        class={cx(s.nav, s.navPrev)}
                        aria-label="上一张"
                        onClick={() => step(-1)}
                      >
                        <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                          <path
                            d="M10 3L5 8l5 5"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        class={cx(s.nav, s.navNext)}
                        aria-label="下一张"
                        onClick={() => step(1)}
                      >
                        <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                          <path
                            d="M6 3l5 5-5 5"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </button>
                    </>
                  ) : null}

                  <div class={s.toolbar}>
                    <span class={s.counter}>
                      {previewIndex.value + 1} / {images.value.length}
                    </span>

                    <button
                      type="button"
                      class={s.toolBtn}
                      aria-label="缩小"
                      onClick={() => zoom(-0.5)}
                    >
                      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                        <path
                          d="M3.5 8h9"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                        />
                      </svg>
                    </button>

                    <button
                      type="button"
                      class={s.toolBtn}
                      aria-label="放大"
                      onClick={() => zoom(0.5)}
                    >
                      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                        <path
                          d="M8 3.5v9M3.5 8h9"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                        />
                      </svg>
                    </button>

                    <button
                      type="button"
                      class={s.toolBtn}
                      aria-label="向左旋转"
                      onClick={() => rotateBy(-90)}
                    >
                      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                        <path
                          d="M4 8a4 4 0 104-4"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                        />
                        <path
                          d="M8 1.6L5.8 3.8 8 6"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    </button>

                    <button
                      type="button"
                      class={s.toolBtn}
                      aria-label="向右旋转"
                      onClick={() => rotateBy(90)}
                    >
                      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                        <path
                          d="M12 8a4 4 0 11-4-4"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                        />
                        <path
                          d="M8 1.6L10.2 3.8 8 6"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    </button>

                    <button
                      type="button"
                      class={s.toolBtn}
                      aria-label="关闭预览"
                      ref={(el: unknown) => {
                        closeBtnRef.value = el as HTMLElement | null
                      }}
                      onClick={closePreview}
                    >
                      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                        <path
                          d="M4 4l8 8M12 4l-8 8"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </Portal>
          ) : null}
        </>
      )
    }
  },
})
