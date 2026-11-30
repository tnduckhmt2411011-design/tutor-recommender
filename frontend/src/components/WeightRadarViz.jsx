import { motion } from 'motion/react'
import { CRITERIA_META, PRIORITY_WEIGHT_MAP } from '../data/tutorsCatalog'

const CX = 160
const CY = 114
const MAX_R = 66
const RINGS = [22, 44, 66]

function polarPoint(index, radius) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5
  return {
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
    angle,
  }
}

export default function WeightRadarViz({
  priorities = {},
  isOnlineMode = false,
  preferredDistrict = '',
  maxBudgetVnd = '',
  timeSlots = [],
  onSelectCriterion = null,
}) {
  const axes = CRITERIA_META.map((meta, idx) => {
    const isInactive =
      (meta.key === 'district' && (isOnlineMode || !String(preferredDistrict).trim())) ||
      (meta.key === 'fee' && !String(maxBudgetVnd).trim()) ||
      (meta.key === 'availability' && timeSlots.length === 0)

    const level = priorities?.[meta.key] || 'medium'
    const rawWeight = isInactive ? 0 : (PRIORITY_WEIGHT_MAP[level] ?? 2)
    const radius = isInactive ? 4 : rawWeight === 0 ? 7 : (rawWeight / 3) * MAX_R
    const pt = polarPoint(idx, radius)
    const outer = polarPoint(idx, MAX_R)

    const cosA = Math.cos(outer.angle)
    const sinA = Math.sin(outer.angle)
    const labelOffset = Math.abs(cosA) < 0.2 ? 15 : 13
    const lx = CX + (MAX_R + labelOffset) * cosA
    const ly = CY + (MAX_R + labelOffset) * sinA + (sinA > 0.4 ? 10 : sinA < -0.5 ? -3 : 4)
    const anchor = Math.abs(cosA) < 0.2 ? 'middle' : cosA > 0 ? 'start' : 'end'

    return {
      ...meta,
      idx,
      isInactive,
      rawWeight,
      pt,
      outer,
      lx,
      ly,
      anchor,
    }
  })

  const totalWeight = axes.reduce((sum, ax) => sum + ax.rawWeight, 0)
  const polygonPoints = axes.map((ax) => `${ax.pt.x.toFixed(1)},${ax.pt.y.toFixed(1)}`).join(' ')

  return (
    <div className="radar-obsidian-card" aria-label="Biểu đồ trực quan phân bổ trọng số 5 tiêu chí">
      <div className="radar-card-head">
        <div className="radar-title-block">
          <span className="radar-eyebrow">VÉC-TƠ TRỌNG SỐ TRỰC TIẾP</span>
          <span className="radar-subtitle">Co giãn theo từng nấc ưu tiên</span>
        </div>
        <span className={`radar-sum-badge ${totalWeight === 0 ? 'is-zero' : ''}`}>
          ∑wᵢ = {totalWeight}
        </span>
      </div>

      <div className="radar-svg-wrap">
        <svg
          className="radar-svg"
          viewBox="0 0 320 226"
          role="img"
          aria-label={`Biểu đồ radar trọng số 5 tiêu chí với tổng trọng số ${totalWeight}`}
        >
          <defs>
            <linearGradient id="radarPolyFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#82A8FF" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#E5B65C" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Concentric pentagon grid rings */}
          {RINGS.map((r, ringIdx) => {
            const pts = Array.from({ length: 5 }, (_, i) => {
              const p = polarPoint(i, r)
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
            }).join(' ')
            return (
              <polygon
                key={r}
                points={pts}
                className={`radar-ring ${ringIdx === RINGS.length - 1 ? 'is-outer' : ''}`}
              />
            )
          })}

          {/* 5 Radial Spokes */}
          {axes.map((ax) => (
            <line
              key={`spoke-${ax.key}`}
              x1={CX}
              y1={CY}
              x2={ax.outer.x.toFixed(1)}
              y2={ax.outer.y.toFixed(1)}
              className="radar-spoke"
            />
          ))}

          {/* Animated Weight Polygon */}
          <motion.polygon
            points={polygonPoints}
            animate={{ points: polygonPoints }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            fill="url(#radarPolyFill)"
            className="radar-value-poly"
          />

          {/* 5 Vertex Dots + Axis Labels */}
          {axes.map((ax) => (
            <g key={`vertex-${ax.key}`}>
              <motion.circle
                cx={ax.pt.x}
                cy={ax.pt.y}
                r={ax.isInactive ? 2.5 : ax.rawWeight === 3 ? 5 : 4}
                animate={{
                  cx: ax.pt.x,
                  cy: ax.pt.y,
                  r: ax.isInactive ? 2.5 : ax.rawWeight === 3 ? 5 : 4,
                }}
                transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                className={`radar-vertex ${
                  ax.isInactive
                    ? 'is-inactive'
                    : ax.rawWeight === 3
                      ? 'is-high'
                      : ax.rawWeight === 0
                        ? 'is-zero'
                        : 'is-active'
                }`}
              />
              <text
                x={ax.lx.toFixed(1)}
                y={ax.ly.toFixed(1)}
                textAnchor={ax.anchor}
                className={`radar-axis-label ${ax.isInactive ? 'is-inactive' : ax.rawWeight === 3 ? 'is-high' : ''}`}
              >
                {ax.shortLabel}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="radar-share-strip">
        {axes.map((ax) => {
          const share = totalWeight > 0 ? Math.round((ax.rawWeight / totalWeight) * 100) : 0
          return (
            <button
              key={ax.key}
              type="button"
              className={`radar-share-pill ${ax.isInactive ? 'is-inactive' : ''} ${ax.rawWeight === 3 ? 'is-high' : ''}`}
              onClick={() => onSelectCriterion && onSelectCriterion(ax.key)}
              title={`${ax.label}: w=${ax.rawWeight}${ax.isInactive ? ' (Không áp dụng)' : ` (${share}%)`}`}
            >
              <span className="radar-share-dot" style={{ backgroundColor: ax.color }} />
              <span className="radar-share-name">{ax.shortLabel}</span>
              <strong className="radar-share-pct">
                {ax.isInactive ? '—' : `${share}%`}
              </strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
