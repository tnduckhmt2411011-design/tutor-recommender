import { useId } from 'react'
import { motion } from 'motion/react'
import { formatScoreVi } from '../data/tutorsCatalog'
import { RollingNumber } from '../motion/primitives'

export default function MatchGaugeRing({ score = 0, isRankOne = false }) {
  const gradId = useId().replace(/:/g, '')
  const numericScore = Math.max(0, Math.min(1, Number(score) || 0))
  const size = isRankOne ? 104 : 82
  const strokeWidth = isRankOne ? 7 : 5.5
  const center = size / 2
  const radius = center - strokeWidth
  const circumference = 2 * Math.PI * radius
  const targetOffset = circumference * (1 - numericScore)

  return (
    <div className={`match-gauge ${isRankOne ? 'match-gauge-hero' : ''}`}>
      <div className="match-gauge-dial" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="match-gauge-svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`gauge-grad-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isRankOne ? '#82A8FF' : 'var(--primary)'} />
              <stop offset="100%" stopColor={isRankOne ? '#E5B65C' : 'var(--accent)'} />
            </linearGradient>
          </defs>

          <circle
            cx={center}
            cy={center}
            r={radius}
            strokeWidth={strokeWidth}
            fill="none"
            className="match-gauge-track"
          />

          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            strokeWidth={strokeWidth}
            fill="none"
            stroke={`url(#gauge-grad-${gradId})`}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ type: 'spring', stiffness: 140, damping: 22, mass: 0.9 }}
            transform={`rotate(-90 ${center} ${center})`}
          />
        </svg>

        <div className="match-gauge-center">
          <strong className="total-score-value">
            <RollingNumber
              value={numericScore}
              initialValue={0}
              format={(v) => formatScoreVi(v, 3)}
            />
          </strong>
          <span className="total-score-percent">
            <RollingNumber
              value={numericScore * 100}
              initialValue={0}
              format={(v) => `${v.toFixed(1).replace('.', ',')}%`}
            />
          </span>
        </div>
      </div>

      <span className="total-score-label">Điểm tổng hợp S(g)</span>
    </div>
  )
}
