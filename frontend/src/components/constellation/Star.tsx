import type { CSSProperties, MouseEvent } from 'react'
import { href, Link } from 'react-router'
import type { StarNode } from '../../utils/constellation'
import { textWidth, type LabelPlacement } from '../../utils/labelPlacement'
import type { PostLabel } from './labels'
import { diamond, labelAboveY, POST_CORE, sparkle, STAR, starSize } from './geometry'

// 별자리 지도의 별 하나와 가리킬 때 뜨는 큰 제목 (ConstellationMap에서 분리)

export function StarShape({ depth, px }: { depth: number; px: number }) {
  if (depth <= 1) return <path d={sparkle(STAR[1].core * px)} />
  if (depth === 2) {
    return (
      <>
        <circle r={STAR[2].core * px} />
        <circle r={STAR[2].core * 2.1 * px} fill="none" stroke="currentColor" strokeWidth={1.3 * px} />
      </>
    )
  }
  return <path d={diamond(STAR[3].core * px)} />
}

type StarProps = {
  node: StarNode
  px: number
  // null: 아무것도 가리키지 않음, true/false: 강조 여부
  lit: boolean | null
  // 확대한 묶음 밖의 별
  faint: boolean
  hideLabel: boolean
  // 주제 이름을 별 아래 대신 위에 (아래 자리가 다른 이름과 겹칠 때)
  labelAbove?: boolean
  // 글 별 제목 표시 (가장 깊은 단계까지 확대했을 때)
  showLabel: boolean
  onActivate: () => void
  onLeave: () => void
  // 글 제목과 놓일 자리 (겹침을 피해 고른 위치, 화면 px. 긴 제목은 …로 줄임)
  labelPlacement?: PostLabel
  onZoom: (event: MouseEvent, node: StarNode) => void
  // 마우스를 올린 글 별 (커지고, 자기 작은 제목은 숨김: 떠오른 큰 제목과 겹치지 않도록)
  isTarget?: boolean
  // Card·머리글 주제 메뉴로 갈 때 모여들 별까지의 거리 (지도 단위)
  gather?: { x: number; y: number }
  onOpenPost: (event: MouseEvent, node: StarNode) => void
}

export function Star({
  node,
  px,
  lit,
  faint,
  hideLabel,
  labelAbove,
  showLabel,
  labelPlacement,
  onActivate,
  onLeave,
  onZoom,
  isTarget,
  onOpenPost,
  gather,
}: StarProps) {
  const className = `star star-${node.kind}${lit === false ? ' is-dim' : ''}${lit ? ' is-lit' : ''}${
    faint ? ' is-faint' : ''
  }${hideLabel ? ' is-label-hidden' : ''}${isTarget ? ' is-target' : ''}`
  const style = {
    '--reveal': node.reveal,
    '--twinkle': (node.postId ?? 0) % 7,
    ...(gather && { '--gx': `${gather.x}px`, '--gy': `${gather.y}px` }),
  } as CSSProperties
  const transform = `translate(${node.x} ${node.y})`

  if (node.kind === 'post') {
    return (
      <g
        className={className}
        style={style}
        transform={transform}
        onPointerEnter={onActivate}
        onPointerLeave={onLeave}
        onClick={(event) => onOpenPost(event, node)}
        aria-hidden="true"
      >
        {/* 작은 별도 누르기 쉽도록 보이지 않는 넓은 영역 */}
        <circle r={12 * px} className="star-hit" />
        <circle r={POST_CORE * px} className="star-core" />
        {/* 제목: 이웃 제목·별과 겹치지 않는 자리 (utils/labelPlacement.ts) */}
        {showLabel && (
          <text
            className="star-label star-post-label"
            x={(labelPlacement?.dx ?? 10) * px}
            y={(labelPlacement?.dy ?? 4.5) * px}
            textAnchor={labelPlacement?.anchor ?? 'start'}
            fontSize={13 * px}
            strokeWidth={4 * px}
          >
            {labelPlacement?.text ?? node.label}
          </text>
        )}
      </g>
    )
  }

  const size = starSize(node.depth)
  // SVG 안의 Link는 SVG <a>로 렌더링됨. 위치 이동은 바깥 <g>가 담당
  // 일반 클릭·Enter는 지도 안 확대, Ctrl/Cmd 클릭은 주제 목록 화면을 새 탭으로
  return (
    <g transform={transform}>
      <Link
        to={href('/categories/:slug', { slug: node.slug ?? '' })}
        className={className}
        style={style}
        onClick={(event) => onZoom(event, node)}
        onPointerEnter={onActivate}
        onPointerLeave={onLeave}
        onFocus={onActivate}
        onBlur={onLeave}
      >
        <circle r={size.hit * px} className="star-hit" />
        <g className="star-core">
          <StarShape depth={node.depth} px={px} />
        </g>
        <text
          className="star-label"
          y={(labelAbove ? labelAboveY(node.depth) : size.labelY) * px}
          textAnchor="middle"
          fontSize={size.label * px}
          strokeWidth={4 * px}
        >
          {node.label}
        </text>
      </Link>
    </g>
  )
}

type HoverTitleProps = {
  node: StarNode
  // 큰 제목 위 작은 글자: 글은 주제 이름, 주제는 상위 주제 이름(큰 주제는 없음)
  group?: string
  x: number
  y: number
  stageWidth: number
  placement?: LabelPlacement
}

// 큰 제목이 놓일 쪽: right(별 오른쪽), left(별 왼쪽), above(별 위), below(별 아래)
export function HoverTitle({ node, group, x, y, stageWidth, placement }: HoverTitleProps) {
  const side = placement
    ? placement.anchor === 'end'
      ? 'left'
      : placement.anchor === 'middle'
        ? placement.dy < 0
          ? 'above'
          : 'below'
        : 'right'
    : // 오른쪽에 큰 제목(20px, 굵기 900)이 실제로 안 들어갈 때만 왼쪽
      x + 14 + textWidth(node.label, 20, 900) > stageWidth
      ? 'left'
      : 'right'

  return (
    <div
      className={`hover-title is-${side}${node.kind === 'post' ? '' : ' is-topic'}`}
      style={{ left: x, top: y }}
      aria-hidden="true"
    >
      {group && <span className="hover-title-group">{group}</span>}
      <span className="hover-title-text">{node.label}</span>
    </div>
  )
}
