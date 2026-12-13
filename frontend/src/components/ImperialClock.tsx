import { useEffect, useState } from 'react'

// ══════════════════════════════════════════════════════════
// 王庭历（Imperial Calendar）时钟
//   历法：1 年 = 7 月 × 60 天 = 420 天；日内 24/60/60，与现实同速。
//   锚点：王庭历 18035 年 1 月 1 日 00:00:00 ⇔ 2026-10-04 00:00:00（现实当地）
//   换算：日期按真实「整天数」推进，时间部分直接取现实本地钟，故 1 王庭秒 = 1 现实秒。
// ══════════════════════════════════════════════════════════

/** 锚点对应的现实日期（JS 月份 0-11，9 即十月） */
const EPOCH_REAL = { y: 2026, m: 9, d: 4 }
const EPOCH_IMPERIAL_YEAR = 18035
const DAYS_PER_MONTH = 60
const MONTHS_PER_YEAR = 7
const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR
const MS_PER_DAY = 86_400_000

interface ImperialDate {
  year: number
  month: number
  day: number
}

/** 由现实时刻换算王庭历日期 */
function toImperialDate(now: Date): ImperialDate {
  // 用 UTC 毫秒求「整天数」差，规避夏令时造成的非整数天
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const epoch = Date.UTC(EPOCH_REAL.y, EPOCH_REAL.m, EPOCH_REAL.d)
  const days = Math.round((today - epoch) / MS_PER_DAY)

  const yearOffset = Math.floor(days / DAYS_PER_YEAR)
  // 锚点之前的日期（负数）也要落到正确的月/日
  const rem = ((days % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR
  return {
    year: EPOCH_IMPERIAL_YEAR + yearOffset,
    month: Math.floor(rem / DAYS_PER_MONTH) + 1,
    day: (rem % DAYS_PER_MONTH) + 1,
  }
}

const pad = (n: number, len = 2) => String(n).padStart(len, '0')

export default function ImperialClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timer: number
    function tick() {
      const date = new Date()
      setNow(date)
      timer = window.setTimeout(tick, 1000 - date.getMilliseconds())
    }
    tick()
    return () => window.clearTimeout(timer)
  }, [])

  const { year, month, day } = toImperialDate(now)
  const hm = pad(now.getHours()) + ':' + pad(now.getMinutes())
  const seconds = pad(now.getSeconds())

  return (
    <div className="imperial-clock" data-imp-clock>
      <span className="imperial-date">
        <small>王庭历</small>
        {pad(year, 5)}<span>·</span>{pad(month)}<span>·</span>{pad(day)}
      </span>
      <time dateTime={hm + ':' + seconds}>{hm}<small>:{seconds}</small></time>
    </div>
  )
}
