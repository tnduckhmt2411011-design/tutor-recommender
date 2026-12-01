import { useState } from 'react'
import { motion } from 'motion/react'
import { CRITERIA_META, PRIORITY_WEIGHT_MAP } from '../data/tutorsCatalog'
import { RollingNumber, SpotlightTiltCard } from '../motion/primitives'
import { MOTION_SPRINGS } from '../motion/springs'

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
  const [hoveredKey, setHoveredKey] = useState(null)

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
    <SpotlightTiltCard
      className="radar-obsidian-card"
      maxTilt={3.0}
      aria-label="Biểu đồ trực quan phân bổ trọng số 5 tiêu chí"
    >
      <div className="radar-card-head">
        <div className="radar-title-block">
          <span className="radar-eyebrow">VÉC-TƠ TRỌNG SỐ TRỰC TIẾP</span>
          <span className="radar-subtitle">Co giãn theo từng nấc ưu tiên</span>
        </div>
        <span className={`radar-sum-badge ${totalWeight === 0 ? 'is-zero' : ''}`}>
          ∑wᵢ = <RollingNumber value={totalWeight} format={(v) => String(Math.round(v))} />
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
              className={`radar-spoke ${hoveredKey === ax.key ? 'is-focused' : ''}`}
            />
          ))}

          {/* Animated Weight Polygon */}
          <motion.polygon
            points={polygonPoints}
            animate={{ points: polygonPoints }}
            transition={MOTION_SPRINGS.liquid}
            fill="url(#radarPolyFill)"
            className="radar-value-poly"
          />

          {/* 5 Vertex Dots + Axis Labels */}
          {axes.map((ax) => {
            const isFocused = hoveredKey === ax.key
            const baseR = ax.isInactive ? 2.5 : ax.rawWeight === 3 ? 5 : 4
            const targetR = isFocused ? baseR + 1.5 : baseR
            return (
              <g key={`vertex-${ax.key}`}>
                {!ax.isInactive && ax.rawWeight === 3 && (
                  <motion.circle
                    className="radar-vertex-pulse"
                    cx={ax.pt.x}
                    cy={ax.pt.y}
                    initial={{ r: 5, opacity: 0.7 }}
                    animate={{
                      cx: ax.pt.x,
                      cy: ax.pt.y,
                      r: [5, 11.5],
                      opacity: [0.65, 0],
                    }}
                    transition={{
                      r: { repeat: Infinity, duration: 2.2, ease: 'easeOut' },
                      opacity: { repeat: Infinity, duration: 2.2, ease: 'easeOut' },
                      cx: MOTION_SPRINGS.liquid,
                      cy: MOTION_SPRINGS.liquid,
                    }}
                  />
                )}
                <motion.circle
                  cx={ax.pt.x}
                  cy={ax.pt.y}
                  r={baseR}
                  animate={{
                    cx: ax.pt.x,
                    cy: ax.pt.y,
                    r: targetR,
                  }}
                  transition={MOTION_SPRINGS.liquid}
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
                  className={`radar-axis-label ${ax.isInactive ? 'is-inactive' : ax.rawWeight === 3 ? 'is-high' : ''} ${isFocused ? 'is-focused' : ''}`}
                >
                  {ax.shortLabel}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="radar-share-strip">
        {axes.map((ax) => {
          const share = totalWeight > 0 ? Math.round((ax.rawWeight / totalWeight) * 100) : 0
          return (
            <motion.button
              key={ax.key}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              className={`radar-share-pill ${ax.isInactive ? 'is-inactive' : ''} ${ax.rawWeight === 3 ? 'is-high' : ''}`}
              onClick={() => onSelectCriterion && onSelectCriterion(ax.key)}
              onMouseEnter={() => setHoveredKey(ax.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onFocus={() => setHoveredKey(ax.key)}
              onBlur={() => setHoveredKey(null)}
              title={`${ax.label}: w=${ax.rawWeight}${ax.isInactive ? ' (Không áp dụng)' : ` (${share}%)`}`}
            >
              <span className="radar-share-dot" style={{ backgroundColor: ax.color }} />
              <span className="radar-share-name">{ax.shortLabel}</span>
              <strong className="radar-share-pct">
                {ax.isInactive ? '—' : <RollingNumber value={share} format={(v) => `${Math.round(v)}%`} />}
              </strong>
            </motion.button>
          )
        })}
      </div>
    </SpotlightTiltCard>
  )
}
