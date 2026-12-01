import { motion, AnimatePresence, LayoutGroup } from 'motion/react'
import TutorCard from '../components/TutorCard'
import SkeletonLoader from '../components/SkeletonLoader'
import CriteriaIcon from '../components/CriteriaIcon'
import { MOTION_SPRINGS } from '../motion/springs'
import {
  CRITERIA_LIST,
  DEFAULT_PRIORITIES,
  PRIORITY_OPTIONS,
} from '../services/api'
import {
  formatCurrencyVnd,
  formatTeachingMode,
  getTutorProfile,
} from '../data/tutorsCatalog'

const cardItemVariants = {
  hidden: { opacity: 0, y: 28, scale: 0.98 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 220,
      damping: 24,
      delay: i * 0.1,
    },
  }),
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.16 },
  },
}

function ResultPage({
  recommendationResult,
  searchContext,
  onBackToSearch,
  onUpdatePriorities,
  isUpdatingPriorities = false,
  isCalculating = false,
  latencyMs = null,
  apiError = '',
  rankDeltas = {},
}) {
  if (!recommendationResult && !isCalculating) {
    return null
  }

  const {
    status = isCalculating ? 'loading' : 'success',
    message = '',
    total_candidates: totalCandidates = 0,
    qualified_candidates: qualifiedCandidates = 0,
    results = [],
    insufficient_data_candidates: insufficientDataCandidates = [],
  } = recommendationResult || {}

  const priorities = searchContext?.priorities || DEFAULT_PRIORITIES
  const subject = searchContext?.subject || 'Chưa chọn'
  const learningMode = searchContext?.learningMode || 'in_person'
  const preferredDistrict = searchContext?.preferredDistrict || ''
  const maxBudgetVnd = searchContext?.maxBudgetVnd ?? ''
  const timeSlots = searchContext?.timeSlots || []
  const topK = searchContext?.topK || 3
  const scenarioMeta = searchContext?.scenarioMeta || null

  const isOnlineMode = learningMode === 'online'

  const totalActiveWeight = CRITERIA_LIST.reduce((sum, crit) => {
    const isInactive =
      (crit.key === 'district' &&
        (isOnlineMode || !String(preferredDistrict).trim())) ||
      (crit.key === 'fee' && !String(maxBudgetVnd).trim()) ||
      (crit.key === 'availability' && timeSlots.length === 0)
    if (isInactive) return sum
    const level = priorities[crit.key] || 'medium'
    const w = PRIORITY_OPTIONS.find((opt) => opt.value === level)?.weight ?? 2
    return sum + w
  }, 0)

  const handleCriterionPriorityClick = (criterionKey, nextLevel) => {
    if (!onUpdatePriorities) return
    const nextPriorities = {
      ...priorities,
      [criterionKey]: nextLevel,
    }
    onUpdatePriorities(nextPriorities)
  }

  const handleQuickPreset = (presetPriorities) => {
    if (!onUpdatePriorities) return
    onUpdatePriorities(presetPriorities)
  }

  const hasRail = status === 'success' || status === 'zero_weight'

  return (
    <section className="result-page" aria-live="polite">
      <header className="page-header result-page-header">
        <div className="result-heading-block">
          <div className="result-eyebrow">
            <span className="ref-tag">CN02 · CN03</span>
            {scenarioMeta && (
              <span className="result-scenario-note">
                Kịch bản <strong>{scenarioMeta.id}</strong>{' '}
                {status === 'zero_weight' ? (
                  <span className="kpi-zero-note">(Tùy chỉnh: ∑w=0)</span>
                ) : (
                  <span>· Kỳ vọng: {scenarioMeta.expected_raw}</span>
                )}
              </span>
            )}
          </div>
          <h1>
            Kết quả Gợi ý <em>Gia sư Phù hợp</em>
          </h1>
          <p className="subtitle">
            Xếp hạng theo tổng điểm có trọng số <var>S(g)</var> giảm dần (phá hòa theo mã hồ sơ <var>tutor_id</var>). Điều chỉnh trọng số ở bảng bên trái để cập nhật thứ hạng tức thì.
          </p>
        </div>

        <div className="header-actions">
          {latencyMs !== null && (
            <span
              className={`latency-indicator ${latencyMs < 1500 ? 'latency-good' : 'latency-warn'}`}
              title="Thời gian phản hồi toàn trình API"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>{latencyMs.toFixed(1).replace('.', ',')} ms</span>
            </span>
          )}

          {onBackToSearch && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onBackToSearch}
            >
              ← Điều chỉnh điều kiện tìm kiếm <span className="ref-tag">CN01</span>
            </button>
          )}
        </div>
      </header>

      {/* KPI Strip */}
      <div className="workbench-kpi-strip">
        <div className="kpi-chips">
          <span className="kpi-chip">
            <span className="kpi-chip-label">Môn:</span> <strong>{subject}</strong>
          </span>
          <span className="kpi-chip">
            <span className="kpi-chip-label">Hình thức:</span>{' '}
            <strong>{formatTeachingMode(learningMode)}</strong>
          </span>
          {learningMode !== 'online' && preferredDistrict && (
            <span className="kpi-chip">
              <span className="kpi-chip-label">Khu vực:</span>{' '}
              <strong>{preferredDistrict}</strong>
            </span>
          )}
          {maxBudgetVnd && (
            <span className="kpi-chip">
              <span className="kpi-chip-label">Ngân sách:</span>{' '}
              <strong>{Number(maxBudgetVnd).toLocaleString('vi-VN')} VNĐ/giờ</strong>
            </span>
          )}
          <span className="kpi-chip">
            <span className="kpi-chip-label">Lịch:</span>{' '}
            <strong>
              {timeSlots.length > 0 ? `${timeSlots.length} buổi` : 'Không giới hạn'}
            </strong>
          </span>
        </div>

        <div className="kpi-funnel" role="status" aria-atomic="true">
          <span className="funnel-step">Kho: <strong>{totalCandidates}</strong> hồ sơ</span>
          <span className="funnel-arrow" aria-hidden="true">→</span>
          <span className="funnel-step">Hợp lệ: <strong>{qualifiedCandidates}</strong> ứng viên</span>
          <span className="funnel-arrow" aria-hidden="true">→</span>
          <span className="funnel-step funnel-highlight">Top-{topK}: <strong>{results.length}</strong> gợi ý</span>
        </div>
      </div>

      {apiError && (
        <div className="alert alert-error" role="alert">
          <strong>Lỗi khi gửi yêu cầu tới máy chủ:</strong> {apiError}
        </div>
      )}

      {/* 2-Column Result Workbench */}
      <div className={`results-workbench ${hasRail ? '' : 'results-workbench-single'}`}>
        {/* CN03 Rail Bên Trái */}
        {hasRail && (
          <aside className="cn03-rail" aria-label="Bảng điều chỉnh mức ưu tiên trực tiếp CN03">
            <div className="rail-header">
              <div className="rail-header-row">
                <h3>
                  Điều chỉnh mức ưu tiên <span className="ref-tag">CN03</span>
                </h3>
                {isUpdatingPriorities && (
                  <span className="cn03-updating-pill" role="status" aria-atomic="true">
                    <span className="spinner-icon-sm" aria-hidden="true" />
                    Đang tính lại...
                  </span>
                )}
              </div>
              <p className="rail-hint">
                Thay đổi mức ưu tiên cho bất kỳ tiêu chí nào để gọi lại API và cập nhật thứ hạng tức thì.
              </p>
            </div>

            {totalActiveWeight === 0 && (
              <div className="zero-weight-warning" role="alert">
                <span className="warning-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                  </svg>
                </span>
                <div>
                  <strong>Tổng trọng số ∑w_i = 0</strong>
                  <p>Không thể xếp hạng khi ∑w_i = 0; giữ nguyên các ứng viên đạt lọc bắt buộc để chọn lại mức ưu tiên.</p>
                </div>
              </div>
            )}

            {/* Nạp nhanh trọng số */}
            <div className="rail-presets-box">
              <span className="presets-label">Nạp nhanh trọng số</span>
              <div className="presets-buttons">
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  className="preset-btn"
                  onClick={() =>
                    handleQuickPreset({
                      fee: 'medium',
                      district: 'medium',
                      experience: 'medium',
                      rating: 'medium',
                      availability: 'medium',
                    })
                  }
                >
                  Mặc định (w=2)
                </motion.button>
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  className="preset-btn"
                  onClick={() =>
                    handleQuickPreset({
                      fee: 'high',
                      district: 'low',
                      experience: 'none',
                      rating: 'none',
                      availability: 'low',
                    })
                  }
                >
                  Ưu tiên Học phí
                </motion.button>
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  className="preset-btn"
                  onClick={() =>
                    handleQuickPreset({
                      fee: 'none',
                      district: 'none',
                      experience: 'high',
                      rating: 'high',
                      availability: 'none',
                    })
                  }
                >
                  Ưu tiên KN &amp; Đánh giá
                </motion.button>
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  className="preset-btn preset-danger"
                  onClick={() =>
                    handleQuickPreset({
                      fee: 'none',
                      district: 'none',
                      experience: 'none',
                      rating: 'none',
                      availability: 'none',
                    })
                  }
                >
                  Thử ∑w_i = 0
                </motion.button>
              </div>
            </div>

            {/* Danh sách 5 tiêu chí CN03 */}
            <div className="cn03-criteria-list">
              {CRITERIA_LIST.map((criterion) => {
                const isInactive =
                  (criterion.key === 'district' &&
                    (isOnlineMode || !String(preferredDistrict).trim())) ||
                  (criterion.key === 'fee' && !String(maxBudgetVnd).trim()) ||
                  (criterion.key === 'availability' && timeSlots.length === 0)

                const currentLevel = priorities[criterion.key] || 'medium'

                return (
                  <div
                    key={criterion.key}
                    className={`cn03-criterion-item ${isInactive ? 'is-inactive' : ''}`}
                  >
                    <div className="item-title-row">
                      <div className="criterion-name-with-icon">
                        <CriteriaIcon criterion={criterion.key} size={14} className="rail-criteria-icon" />
                        <strong className="item-name">{criterion.label}</strong>
                      </div>
                      {isInactive && (
                        <span className="item-inactive-tag">
                          Không áp dụng
                        </span>
                      )}
                    </div>

                    <div
                      className="cn03-btn-segmented"
                      role="group"
                      aria-label={`Mức ưu tiên ${criterion.label}`}
                    >
                      {PRIORITY_OPTIONS.map((opt) => {
                        const isActive = currentLevel === opt.value
                        return (
                          <motion.button
                            whileTap={!(isInactive || isUpdatingPriorities) ? { scale: 0.95 } : undefined}
                            key={opt.value}
                            type="button"
                            disabled={isInactive || isUpdatingPriorities}
                            title={`${opt.label} (w=${opt.weight})`}
                            className={`cn03-step-btn ${isActive ? 'active' : ''}`}
                            onClick={() =>
                              handleCriterionPriorityClick(
                                criterion.key,
                                opt.value
                              )
                            }
                          >
                            {isActive && (
                              <motion.div
                                layoutId={`cn03-pill-${criterion.key}`}
                                className="active-pill-background"
                                transition={MOTION_SPRINGS.snappy}
                              />
                            )}
                            <span className="step-label">{opt.shortLabel || opt.label}</span>
                            <span className="step-w">w={opt.weight}</span>
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </aside>
        )}

        <div className="results-main">
          <AnimatePresence mode="wait">
            {isCalculating ? (
              <motion.div
                key="skeleton-calculating-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.16 } }}
                className="tutor-cards-list"
                role="status"
                aria-live="polite"
              >
                <div className="loading-badge loading-badge-spaced">
                  <span className="spinner-icon" aria-hidden="true" />
                  <span>Đang chuẩn hóa 5 tiêu chí &amp; tính toán Top-{topK} tối ưu...</span>
                </div>
                <SkeletonLoader count={Math.min(Math.max(1, Number(topK) || 3), 5)} />
              </motion.div>
            ) : status === 'success' && results.length > 0 ? (
              <LayoutGroup id="tutor-ranking">
                <motion.div
                  key="tutor-results-list"
                  className="tutor-cards-list"
                  initial="hidden"
                  animate="visible"
                >
                  <AnimatePresence mode="popLayout">
                    {results.map((item, idx) => {
                      const delta = rankDeltas[item.tutor_id]
                      return (
                        <motion.div
                          layout="position"
                          key={item.tutor_id}
                          className="tutor-card-container"
                          custom={idx}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          variants={cardItemVariants}
                          transition={{ layout: MOTION_SPRINGS.liquid }}
                        >
                          {delta !== undefined && delta !== 0 && (
                            <motion.div
                              layout="position"
                              initial={{ opacity: 0, y: delta > 0 ? 12 : -12, scale: 0.94 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.94 }}
                              transition={MOTION_SPRINGS.snappy}
                              className={`rank-delta-indicator ${delta > 0 ? 'delta-up' : 'delta-down'}`}
                            >
                              {delta > 0
                                ? `↑ Tăng ${delta} bậc sau khi điều chỉnh mức ưu tiên (CN03)`
                                : `↓ Giảm ${Math.abs(delta)} bậc sau khi điều chỉnh mức ưu tiên (CN03)`}
                            </motion.div>
                          )}
                          <TutorCard item={item} priorities={priorities} />
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </motion.div>
              </LayoutGroup>
            ) : null}
          </AnimatePresence>

          {!isCalculating && status === 'zero_weight' && (
            <motion.div
              className="friendly-state-card state-zero-weight"
              role="region"
              aria-label="Tổng trọng số bằng 0"
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={MOTION_SPRINGS.editorial}
            >
              <div className="state-icon state-icon-warning" aria-hidden="true">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <h3>Không thể xếp hạng do tổng trọng số bằng 0</h3>
              <p className="state-message">
                Tất cả tiêu chí đang ở mức &ldquo;Bỏ qua&rdquo; (w = 0). Vui lòng chọn mức ưu tiên cho ít nhất một tiêu chí ở bảng điều khiển bên trái để thuật toán tiến hành tính điểm và xếp hạng Top-{topK}.
              </p>
              <button
                type="button"
                className="btn-primary state-action-btn"
                onClick={() =>
                  handleQuickPreset({
                    fee: 'medium',
                    district: 'medium',
                    experience: 'medium',
                    rating: 'medium',
                    availability: 'medium',
                  })
                }
              >
                Khôi phục trọng số mặc định (w = 2)
              </button>
            </motion.div>
          )}

          {!isCalculating && status === 'no_match' && (
            <motion.div
              className="friendly-state-card state-no-match"
              role="region"
              aria-label="Không tìm thấy gia sư phù hợp"
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={MOTION_SPRINGS.editorial}
            >
              <div className="state-icon" aria-hidden="true">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
              </div>
              <h3>Không tìm thấy gia sư thỏa mãn điều kiện</h3>
              <p className="state-message">
                {message ||
                  'Không có gia sư nào trong cơ sở dữ liệu đáp ứng đồng thời các điều kiện lọc bắt buộc hoặc ngưỡng dữ liệu tối thiểu.'}
              </p>

              {insufficientDataCandidates.length > 0 && (
                <div className="candidate-fallback-box">
                  <h4>
                    Ứng viên qua lọc bắt buộc nhưng chưa đủ ngưỡng dữ liệu tối thiểu ({insufficientDataCandidates.length}):
                  </h4>
                  <div className="fallback-candidate-grid">
                    {insufficientDataCandidates.map((id) => {
                      const prof = getTutorProfile(id)
                      return (
                        <div key={id} className="fallback-candidate-item">
                          <code>{id}</code>
                          {prof && (
                            <span className="fallback-meta">
                              {prof.subjects.join(', ')} · {formatCurrencyVnd(prof.hourly_fee_vnd)}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {onBackToSearch && (
                <button
                  type="button"
                  className="btn-secondary state-action-btn"
                  onClick={onBackToSearch}
                >
                  Thay đổi điều kiện tìm kiếm
                </button>
              )}
            </motion.div>
          )}

          {!isCalculating && status === 'error' && (
            <motion.div
              className="friendly-state-card state-error"
              role="alert"
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={MOTION_SPRINGS.editorial}
            >
              <h3>Đã xảy ra lỗi khi gợi ý</h3>
              <p className="state-message">{message || 'Vui lòng kiểm tra lại thông số đầu vào và thử lại.'}</p>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

export default ResultPage
