import { useId } from 'react'

const badgeUrl = new URL('../../assets/astral-ranger.png', import.meta.url).href

export default function UnitBadge({ unit }: { unit: string }) {
  const clip = useId()
  if (unit !== '星辰游侠') return null

  // 按原图坐标裁掉外部白底，保留字样和星芒内部的白色高光。
  return (
    <svg className="unit-badge" role="img" aria-label={`${unit}队徽`} viewBox="99 84 795 843">
      <defs>
        <clipPath id={clip}>
          <path d="M693 87 H864 V152.5 H891 V244.5 H864 V256 H890 V348 H864 V391
            L887 375 Q889 375 887 378 L864 398 V922 L779 815 L693 922 V737
            Q673 738 626 768 Q622 770 625 766 C662 732 688 702 661 675
            C614 641 515 679 378 777 Q375 778 377 775
            C493 673 567 582 541 521 Q524 484 445 538 Q442 539 444 536
            C500 484 509 476 456 403 H612 L623 395 Q628 394 625 398 L620 403
            H656 V386 H443 L413 348 H220 L257 312 L183 255 H340 L332 245
            H140 L176 209 L103 152 H260 L231 115 H693 Z" />
        </clipPath>
      </defs>
      <image href={badgeUrl} width="963" height="1018" clipPath={`url(#${clip})`} />
    </svg>
  )
}
