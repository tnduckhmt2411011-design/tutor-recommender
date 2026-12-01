import { useState } from 'react'
import { motion } from 'motion/react'
import StackedBarScore from './StackedBarScore'
import TutorAvatar from './TutorAvatar'
import SubjectIcon from './SubjectIcon'
import CriteriaIcon from './CriteriaIcon'
import MatchGaugeRing from './MatchGaugeRing'
import { SpotlightTiltCard } from '../motion/primitives'
import { MOTION_SPRINGS } from '../motion/springs'
import {
  formatCurrencyVnd,
  formatTeachingMode,
  getTutorProfile,
} from '../data/tutorsCatalog'

function TutorCard({ item, priorities }) {
  const [activeCriterion, setActiveCriterion] = useState(null)
  const profile = getTutorProfile(item.tutor_id)

  const subjectsText =
    profile?.subjects?.length > 0
      ? profile.subjects.join(', ')
      : 'Theo hồ sơ đăng ký'

  const primarySubject = profile?.subjects?.[0] || 'Toán'

  const districtsText =
    profile?.districts?.length > 0
      ? profile.districts.join(', ')
      : 'Trực tuyến (không giới hạn khu vực)'

  const feeText = profile
    ? formatCurrencyVnd(profile.hourly_fee_vnd)
    : 'Theo thỏa thuận'

  const experienceText =
    profile?.years_experience !== undefined &&
    profile?.years_experience !== null
      ? `${profile.years_experience} năm kinh nghiệm`
      : 'Chưa cập nhật'

  const hasRating =
    profile?.avg_rating !== null && profile?.avg_rating !== undefined

  const ratingText = hasRating
    ? `${Number(profile.avg_rating).toFixed(1).replace('.', ',')} / 5,0`
    : 'Chưa có đánh giá (điểm trung tính 0,50)'

  const teachingModeText = profile
    ? formatTeachingMode(profile.teaching_mode)
    : 'Chưa cập nhật'

  const availabilityList = profile?.availability || []
  const isRealData = profile?.data_source === 'public_collected'
  const isRankOne = item.rank === 1

  const CardShell = isRankOne ? SpotlightTiltCard : motion.article
  const cardMotionProps = isRankOne
    ? {
        as: 'article',
        spotlightColor: 'rgba(229, 182, 92, 0.16)',
        secondaryColor: 'rgba(130, 168, 255, 0.14)',
        maxTilt: 2.8,
      }
    : {
        whileHover: { y: -2 },
        transition: MOTION_SPRINGS.snappy,
      }

  return (
    <CardShell
      className={`tutor-card ${isRankOne ? 'rank-1-hero' : ''}`}
      aria-label={`Hạng ${item.rank} - ${item.tutor_id}`}
      {...cardMotionProps}
    >
      <div className="tutor-card-header">
        <div className="tutor-rank-group">
          <div className="tutor-avatar-anchor">
            <TutorAvatar tutorId={item.tutor_id} fullName={item.full_name} size={56} />
            <div className={`rank-mark rank-mark-overlay rank-${item.rank <= 3 ? item.rank : 'other'}`}>
              <span className="rank-num">#{item.rank}</span>
            </div>
          </div>

          <div className="tutor-identity">
            <div className="tutor-title-line">
              <h3 className="tutor-name">
                {item.full_name || `Gia sư ${item.tutor_id}`}
              </h3>
              <code className="tutor-id-code">{item.tutor_id}</code>
              {isRankOne && (
                <motion.span
                  layoutId="rank-one-crown"
                  className="hero-best-badge"
                  transition={MOTION_SPRINGS.snappy}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  Khuyến nghị tốt nhất
                </motion.span>
              )}
              {profile && (() => {
                const badgeText = isRealData ? 'Thực tế (ước tính *)' : 'Dữ liệu đối chứng'
                const badgeTitle = isRealData
                  ? 'Hồ sơ thu thập công khai; học phí và lịch rảnh ước tính, đánh giá trung tính 0,5 (Bảng A.1)'
                  : 'Hồ sơ giả lập dùng cho đối chứng (Bảng A.1)'
                return (
                  <span
                    className={`source-tag ${isRealData ? 'source-real' : 'source-sim'}`}
                    tabIndex={0}
                    title={badgeTitle}
                    aria-label={`${badgeText} — ${badgeTitle}`}
                  >
                    {badgeText}
                  </span>
                )
              })()}
            </div>
            <p className="tutor-meta-line">
              <span className="meta-item subject-meta-item">
                <SubjectIcon subject={primarySubject} size={14} className="meta-subject-icon" />
                <span className="meta-key">Môn dạy:</span> {subjectsText}
              </span>
              <span className="meta-sep">·</span>
              <span className="meta-item">
                <span className="meta-key">Hình thức:</span> {teachingModeText}
              </span>
            </p>
          </div>
        </div>

        <div className="tutor-total-score-box">
          <MatchGaugeRing score={item.total_score} isRankOne={isRankOne} />
        </div>
      </div>

      <div className="tutor-attributes-grid">
        <motion.div
          className={`attr-item ${activeCriterion === 'fee' ? 'attr-highlighted' : ''}`}
          animate={{ y: activeCriterion === 'fee' ? -1.5 : 0 }}
          transition={MOTION_SPRINGS.snappy}
          onMouseEnter={() => setActiveCriterion('fee')}
          onMouseLeave={() => setActiveCriterion(null)}
        >
          <span className="attr-label">
            <CriteriaIcon criterion="fee" size={13} className="attr-icon" />
            Học phí
          </span>
          <strong className="attr-value">{feeText}</strong>
        </motion.div>
        <motion.div
          className={`attr-item ${activeCriterion === 'experience' ? 'attr-highlighted' : ''}`}
          animate={{ y: activeCriterion === 'experience' ? -1.5 : 0 }}
          transition={MOTION_SPRINGS.snappy}
          onMouseEnter={() => setActiveCriterion('experience')}
          onMouseLeave={() => setActiveCriterion(null)}
        >
          <span className="attr-label">
            <CriteriaIcon criterion="experience" size={13} className="attr-icon" />
            Kinh nghiệm
          </span>
          <strong className="attr-value">{experienceText}</strong>
        </motion.div>
        <motion.div
          className={`attr-item ${activeCriterion === 'rating' ? 'attr-highlighted' : ''}`}
          animate={{ y: activeCriterion === 'rating' ? -1.5 : 0 }}
          transition={MOTION_SPRINGS.snappy}
          onMouseEnter={() => setActiveCriterion('rating')}
          onMouseLeave={() => setActiveCriterion(null)}
        >
          <span className="attr-label">
            <CriteriaIcon criterion="rating" size={13} className="attr-icon" />
            Đánh giá
          </span>
          <strong className="attr-value attr-rating">
            {hasRating && (
              <span className="rating-star-icon" aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </span>
            )}
            {ratingText}
          </strong>
        </motion.div>
        <motion.div
          className={`attr-item ${activeCriterion === 'district' ? 'attr-highlighted' : ''}`}
          animate={{ y: activeCriterion === 'district' ? -1.5 : 0 }}
          transition={MOTION_SPRINGS.snappy}
          onMouseEnter={() => setActiveCriterion('district')}
          onMouseLeave={() => setActiveCriterion(null)}
        >
          <span className="attr-label">
            <CriteriaIcon criterion="district" size={13} className="attr-icon" />
            Khu vực dạy
          </span>
          <strong className="attr-value">{districtsText}</strong>
        </motion.div>
      </div>

      {availabilityList.length > 0 && (
        <div
          className={`tutor-availability-row ${activeCriterion === 'availability' ? 'row-highlighted' : ''}`}
          onMouseEnter={() => setActiveCriterion('availability')}
          onMouseLeave={() => setActiveCriterion(null)}
        >
          <span className="attr-label">
            <CriteriaIcon criterion="availability" size={13} className="attr-icon" />
            Lịch rảnh:
          </span>
          <div className="slot-badge-list">
            {availabilityList.map((slot) => (
              <span key={slot} className="slot-mini-badge">
                {slot}
              </span>
            ))}
          </div>
        </div>
      )}

      <StackedBarScore
        criteriaScores={item.criteria_scores}
        contributions={item.contributions}
        totalScore={item.total_score}
        priorities={priorities}
        activeCriterion={activeCriterion}
        onCriterionHover={setActiveCriterion}
      />

      <div className="tutor-explanation-box">
        <p className="explanation-reason">
          <strong className="reason-label">Lý do gợi ý:</strong> {item.reason}
        </p>

        {Array.isArray(item.notes) && item.notes.length > 0 && (
          <div className="explanation-notes">
            <span className="notes-label">Ghi chú:</span>
            {item.notes.map((note) => (
              <span key={note} className="note-pill">
                {note}
              </span>
            ))}
          </div>
        )}
      </div>
    </CardShell>
  )
}

export default TutorCard
