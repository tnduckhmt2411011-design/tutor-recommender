import { useEffect, useRef } from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { MOTION_SPRINGS } from './springs'

export function SpotlightTiltCard({
  as = 'div',
  className = '',
  spotlightColor = 'rgba(130, 168, 255, 0.16)',
  secondaryColor = 'rgba(229, 182, 92, 0.10)',
  maxTilt = 3.0,
  children,
  ...rest
}) {
  const prefersReduced = useReducedMotion()
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const px = useMotionValue(160)
  const py = useMotionValue(110)
  const glowOpacity = useMotionValue(0)

  const rawRotateX = useTransform(my, [0, 1], [maxTilt, -maxTilt])
  const rawRotateY = useTransform(mx, [0, 1], [-maxTilt, maxTilt])

  const rotateX = useSpring(rawRotateX, MOTION_SPRINGS.gentle)
  const rotateY = useSpring(rawRotateY, MOTION_SPRINGS.gentle)
  const sx = useSpring(px, { stiffness: 320, damping: 32, mass: 0.5 })
  const sy = useSpring(py, { stiffness: 320, damping: 32, mass: 0.5 })
  const sGlow = useSpring(glowOpacity, { stiffness: 260, damping: 30 })

  const spotlightBg = useMotionTemplate`radial-gradient(360px circle at ${sx}px ${sy}px, ${spotlightColor}, ${secondaryColor} 45%, transparent 72%)`

  const handlePointerMove = (e) => {
    if (prefersReduced || e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const xPos = e.clientX - rect.left
    const yPos = e.clientY - rect.top
    mx.set(Math.max(0, Math.min(1, xPos / rect.width)))
    my.set(Math.max(0, Math.min(1, yPos / rect.height)))
    px.set(xPos)
    py.set(yPos)
    glowOpacity.set(1)
  }

  const handlePointerLeave = () => {
    mx.set(0.5)
    my.set(0.5)
    glowOpacity.set(0)
  }

  const MotionTag = as === 'article' ? motion.article : motion.div

  return (
    <MotionTag
      className={`spotlight-tilt-card ${className}`}
      style={prefersReduced ? undefined : { transformPerspective: 1100, rotateX, rotateY }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...rest}
    >
      <motion.div
        className="spotlight-glow-layer"
        aria-hidden="true"
        style={{ background: spotlightBg, opacity: prefersReduced ? 0 : sGlow }}
      />
      {children}
    </MotionTag>
  )
}

export function RollingNumber({
  value = 0,
  format,
  initialValue = null,
  className = '',
  springConfig = {
    stiffness: 170,
    damping: 24,
    mass: 0.85,
    restDelta: 0.0001,
    restSpeed: 0.0001,
  },
}) {
  const prefersReduced = useReducedMotion()
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0
  const startVal =
    initialValue !== null && Number.isFinite(Number(initialValue))
      ? Number(initialValue)
      : numericTarget

  const spanRef = useRef(null)
  const mv = useMotionValue(prefersReduced ? numericTarget : startVal)
  const springVal = useSpring(mv, springConfig)

  const formatNum = (n) => {
    const clean = Math.abs(n) < 0.00005 ? 0 : n
    return format ? format(clean) : String(Math.round(clean))
  }

  useMotionValueEvent(springVal, 'change', (latest) => {
    const el = spanRef.current
    if (!el) return
    const val =
      prefersReduced || Math.abs(latest - numericTarget) < 0.0003
        ? numericTarget
        : latest
    el.textContent = formatNum(val)
  })

  useEffect(() => {
    if (prefersReduced) {
      mv.jump(numericTarget)
      if (spanRef.current) {
        spanRef.current.textContent = formatNum(numericTarget)
      }
      return undefined
    }

    mv.set(numericTarget)
    const unsubscribe = springVal.on('animationComplete', () => {
      if (spanRef.current) {
        spanRef.current.textContent = formatNum(numericTarget)
      }
    })
    return unsubscribe
  })

  const initialDisplay = formatNum(prefersReduced ? numericTarget : startVal)

  return (
    <span ref={spanRef} className={`rolling-num ${className}`}>
      {initialDisplay}
    </span>
  )
}

export function MagneticButton({
  className = '',
  disabled = false,
  strength = 4,
  children,
  ...rest
}) {
  const prefersReduced = useReducedMotion()
  const tx = useMotionValue(0)
  const ty = useMotionValue(0)
  const x = useSpring(tx, { stiffness: 360, damping: 24, mass: 0.45 })
  const y = useSpring(ty, { stiffness: 360, damping: 24, mass: 0.45 })

  const handlePointerMove = (e) => {
    if (prefersReduced || disabled || e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    tx.set(Math.max(-1, Math.min(1, dx)) * strength)
    ty.set(Math.max(-1, Math.min(1, dy)) * strength)
  }

  const handlePointerLeave = () => {
    tx.set(0)
    ty.set(0)
  }

  return (
    <motion.button
      className={`magnetic-cta-btn ${className}`}
      style={prefersReduced || disabled ? undefined : { x, y }}
      whileTap={!disabled ? { scale: 0.97 } : undefined}
      disabled={disabled}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...rest}
    >
      <span className="cta-shimmer-layer" aria-hidden="true" />
      {children}
    </motion.button>
  )
}

export function ScrollProgressHairline() {
  const prefersReduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  })

  if (prefersReduced) return null

  return (
    <motion.div
      className="scroll-progress-hairline"
      aria-hidden="true"
      style={{ scaleX }}
    />
  )
}
