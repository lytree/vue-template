/**
 * 转译层统一出口
 *
 * 约定：
 *  • 无 part 的组件 → 具名导出（Button / Tag / Table ...）
 *  • 需要 part 组合的弹层类 → 导出命名空间对象（Dialog.Root / Menu.Root ...）
 *  • 类型单独标注 type，避免与组件同名时被误当运行时值 import
 */

export * from './core'

/* ---------------- 基础 ---------------- */
export { Button, ButtonGroup } from './components/Button'
export { Input } from './components/Input'
export { Textarea } from './components/Textarea'
export { Space } from './components/Space'

/* ---------------- 排版与展示 ---------------- */
export { Text, Title, Paragraph } from './components/Text'
export { Tag, CheckableTag } from './components/Tag'
export { Badge } from './components/Badge'
export { Avatar, AvatarGroup } from './components/Avatar'
export { Card } from './components/Card'
export { Alert } from './components/Alert'
export { Separator, Divider } from './components/Separator'
export { Empty } from './components/Empty'
export { Skeleton, SkeletonItem } from './components/Skeleton'
export { Statistic, Countdown } from './components/Statistic'
export { Descriptions } from './components/Descriptions'
export { Timeline } from './components/Timeline'
export { Result } from './components/Result'
export { List } from './components/List'
export { Image } from './components/Image'
export { Carousel } from './components/Carousel'
export { Progress } from './components/Progress'
export { Meter } from './components/Meter'

/* ---------------- 表单 ---------------- */
export { Field, FormItem } from './components/Field'
export { Fieldset } from './components/Fieldset'
export { Form, useFormValidation } from './components/Form'
export { Checkbox } from './components/Checkbox'
export { CheckboxGroup, CheckboxButton } from './components/CheckboxGroup'
export { RadioGroup, Radio, RadioButton } from './components/RadioGroup'
export { Switch } from './components/Switch'
export { Slider } from './components/Slider'
export { NumberField } from './components/NumberField'
export { OTPField } from './components/OTPField'
export { Rate } from './components/Rate'
export { Segmented } from './components/Segmented'
export { Toggle } from './components/Toggle'
export { ToggleGroup, ToggleGroupItem } from './components/ToggleGroup'
export { Toolbar, ToolbarButton, ToolbarSeparator, ToolbarGroup } from './components/Toolbar'
export { Autocomplete } from './components/Autocomplete'
export type { AutocompleteOption, AutocompletePopupSlot } from './components/Autocomplete'
export { Combobox } from './components/Combobox'
export type { ComboboxValue, ComboboxOption, ComboboxPopupSlot } from './components/Combobox'

/* ---------------- 导航 ---------------- */
export { Tabs } from './components/Tabs'
export { Accordion, Collapse, CollapseTransition } from './components/Accordion'
export { Collapsible } from './components/Collapsible'
export { Breadcrumb } from './components/Breadcrumb'
export { Steps } from './components/Steps'
export { Pagination } from './components/Pagination'

/* ---------------- 弹层 ---------------- */
export { Dialog, AlertDialog, useDialogContext } from './components/Dialog'
export { Drawer } from './components/Drawer'
export { Popover } from './components/Popover'
export { Tooltip } from './components/Tooltip'
export { Menu, Dropdown, ContextMenu } from './components/Menu'
export type { DropdownItem } from './components/Menu'
export { Menubar } from './components/Menubar'
export { Select } from './components/Select'
export { NavigationMenu } from './components/NavigationMenu'
export { PreviewCard } from './components/PreviewCard'
export { ToastProvider, toast, message, notification } from './components/Toast'

/* ---------------- 数据 ---------------- */
export { Table } from './components/Table'
export { Tree } from './components/Tree'
export { Transfer } from './components/Transfer'
export { ScrollArea } from './components/ScrollArea'

/* ---------------- 类型 ---------------- */
export type { TableColumn, TablePager } from './components/Table'
export type { ToastOptions, ToastType, ToastPosition } from './components/Toast'
export type { SegmentedOption } from './components/Segmented'
export type { TransferItem } from './components/Transfer'
export type { TreeNodeData, TreeKey } from './components/Tree'
export type { StepItem } from './components/Steps'
export type { DescriptionItem } from './components/Descriptions'
export type { TimelineItem } from './components/Timeline'
