import { defineComponent, ref } from 'vue'
import { Button } from '@mist/ui'
import '../shared.css'

export const stories = [
  [
    '山野',
    '山色从早晨开始',
    '天刚亮，松针上的水珠还没有落下。顺着石阶往上走，先看到的是一层淡紫的雾。再往前，山谷里的小路才渐渐清晰。',
  ],
  [
    '城市',
    '老街上的独立书店',
    '沿着梧桐树走到街尾，推开那扇绿门。书架靠窗的一侧专门留给了城市地图，翻开旧版，还能看见消失的河道。',
  ],
  [
    '旅行',
    '在海岸等一次日落',
    '下午四点离开码头。沿着海湾散步，不用赶到最远的灯塔，退潮后的沙滩已经映满了晚霞。',
  ],
  [
    '山野',
    '风经过山脊',
    '停下脚步的时候，远处的树冠正依次摆动。风越过山谷，我们才听到身后的草叶沙沙作响。',
  ],
  ['城市', '清晨六点的市场', '摊主正在摆放第一篮水果。隔壁早餐铺的蒸气冒了出来，等车的人排了一小队。'],
  [
    '旅行',
    '慢车与沿途的站台',
    '列车在一个小站停了十分钟。窗外只有葡萄架和木椅，一个人牵着狗从站台走过。',
  ],
]
export const Reading = defineComponent({
  props: { index: { type: Number, default: 0 } },
  setup(props) {
    const saved = ref(false)
    return () => {
      const [topic, title, text] = stories[props.index]
      return (
        <article class="mt-story">
          <div class="mt-kicker">漫游 / {topic}</div>
          <h1>{title}</h1>
          <div class="mt-art" />
          <p>林夏 · 随笔</p>
          <p>{text}</p>
          <Button onClick={() => (saved.value = !saved.value)}>
            {saved.value ? '已收藏 · 取消' : '收藏本文'}
          </Button>
        </article>
      )
    }
  },
})
export const Browse = defineComponent({
  props: { search: Boolean },
  setup(props) {
    const query = ref(''),
      category = ref('全部'),
      chosen = ref(-1)
    return () => {
      const results = stories
        .map(([tag, title], i) => ({ tag, title, i }))
        .filter((x) =>
          props.search
            ? (x.tag + x.title).includes(query.value.trim())
            : category.value === '全部' || x.tag === category.value,
        )
      return chosen.value >= 0 ? (
        <div class="mt-story">
          <Button onClick={() => (chosen.value = -1)}>返回结果</Button>
          <Reading key={chosen.value} index={chosen.value} />
        </div>
      ) : (
        <section class="mt-story">
          {props.search ? (
            <label>
              搜索标题或主题
              <input
                type="search"
                placeholder="试试「山野」"
                value={query.value}
                onInput={(e) => (query.value = (e.target as HTMLInputElement).value)}
              />
            </label>
          ) : (
            <div class="mt-row">
              {['全部', '城市', '山野', '旅行'].map((tag) => (
                <Button
                  variant={category.value === tag ? 'solid' : 'outline'}
                  tone="primary"
                  onClick={() => (category.value = tag)}
                >
                  {tag}
                </Button>
              ))}
            </div>
          )}
          <p aria-live="polite">
            {results.length ? '共 ' + results.length + ' 篇' : '没有匹配的文章，请更换关键词。'}
          </p>
          {results.map((x) => (
            <button class="mt-item" onClick={() => (chosen.value = x.i)}>
              <small class="mt-kicker">{x.tag}</small>
              {x.title}
            </button>
          ))}
        </section>
      )
    }
  },
})
