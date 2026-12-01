import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, MotionConfig, LayoutGroup } from 'motion/react'
import ResultPage from './pages/ResultPage'
import SearchPage from './pages/SearchPage'
import { ScrollProgressHairline } from './motion/primitives'
import { MOTION_SPRINGS } from './motion/springs'
import {
  DEFAULT_PRIORITIES,
  buildRecommendationPayload,
  fetchRecommendations,
} from './services/api'
import './App.css'
import './motion/motion.css'

function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('tutor_theme_v2') || 'light'
    } catch {
      return 'light'
    }
  })

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme)
      localStorage.setItem('tutor_theme_v2', theme)
      const metaTheme = document.querySelector('meta[name="theme-color"]')
      if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'dark' ? '#0B0F1A' : '#F0EEE9')
      }
    } catch {
      // fallback
    }
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const [searchForm, setSearchForm] = useState({
    subject: 'Toán',
    learningMode: 'in_person',
    preferredDistrict: 'Bình Thạnh',
    maxBudgetVnd: '200000',
    timeSlots: [],
    priorities: { ...DEFAULT_PRIORITIES },
    topK: 3,
    scenarioMeta: null,
  })

  const [activeTab, setActiveTab] = useState('search')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [activeTab])
  const [recommendationResult, setRecommendationResult] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [latencyMs, setLatencyMs] = useState(null)
  const [rankDeltas, setRankDeltas] = useState({})

  const requestSeqRef = useRef(0)

  const executeRecommendationRequest = async (
    nextFormState,
    options = { switchToResult: true, trackDeltaFrom: null }
  ) => {
    const seq = ++requestSeqRef.current
    const payload = buildRecommendationPayload(nextFormState)

    setIsLoading(true)
    setApiError('')

    if (options.switchToResult) {
      setRecommendationResult(null)
      setActiveTab('result')
    }

    const startTime = performance.now()
    try {
      const fetchPromise = fetchRecommendations(payload)
      const minDelayPromise = options.switchToResult
        ? new Promise((r) => setTimeout(r, 650))
        : Promise.resolve()
      const [responseData] = await Promise.all([fetchPromise, minDelayPromise])

      if (seq !== requestSeqRef.current) {
        return
      }
      const elapsed = performance.now() - startTime
      setLatencyMs(elapsed)

      if (
        options.trackDeltaFrom &&
        Array.isArray(options.trackDeltaFrom.results) &&
        Array.isArray(responseData.results)
      ) {
        const prevRankMap = Object.fromEntries(
          options.trackDeltaFrom.results.map((r) => [r.tutor_id, r.rank])
        )
        const nextDeltas = {}
        for (const item of responseData.results) {
          if (prevRankMap[item.tutor_id] !== undefined) {
            nextDeltas[item.tutor_id] = prevRankMap[item.tutor_id] - item.rank
          }
        }
        setRankDeltas(nextDeltas)
      } else {
        setRankDeltas({})
      }

      setRecommendationResult(responseData)
    } catch (error) {
      if (seq !== requestSeqRef.current) {
        return
      }
      setApiError(
        error instanceof Error
          ? error.message
          : 'Đã xảy ra lỗi khi gửi yêu cầu tới máy chủ gợi ý gia sư.'
      )
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false)
      }
    }
  }

  const handleSubmitSearch = (formState) => {
    executeRecommendationRequest(formState, {
      switchToResult: true,
      trackDeltaFrom: null,
    })
  }

  const handleApplyScenario = (scenario) => {
    const nextForm = {
      subject: scenario.request.subject,
      learningMode: scenario.request.learning_mode,
      preferredDistrict: scenario.request.preferred_district || '',
      maxBudgetVnd:
        scenario.request.max_budget_vnd !== undefined &&
        scenario.request.max_budget_vnd !== null &&
        scenario.request.max_budget_vnd !== ''
          ? String(scenario.request.max_budget_vnd)
          : '',
      timeSlots: Array.isArray(scenario.request.time_slots)
        ? [...scenario.request.time_slots]
        : [],
      priorities: {
        ...DEFAULT_PRIORITIES,
        ...(scenario.request.priorities || {}),
      },
      topK: 3,
      scenarioMeta: scenario,
    }
    setSearchForm(nextForm)
    executeRecommendationRequest(nextForm, {
      switchToResult: true,
      trackDeltaFrom: null,
    })
  }

  const handleUpdatePrioritiesLive = (nextPriorities) => {
    const nextForm = {
      ...searchForm,
      priorities: nextPriorities,
    }
    setSearchForm(nextForm)
    executeRecommendationRequest(nextForm, {
      switchToResult: false,
      trackDeltaFrom: recommendationResult,
    })
  }

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="app-shell">
          <header className="app-topbar">
            <div className="topbar-inner">
              <div className="app-brand">
                <span className="brand-mark">
                  <img
                    src="/logo-tutormatch.webp"
                    alt="TutorMatch"
                    className="brand-logo-img"
                    width="40"
                    height="40"
                  />
                </span>
                <div className="brand-copy">
                  <span className="brand-name">
                    Tutor<em>Match</em>
                  </span>
                  <span className="brand-sub">KHUYẾN NGHỊ ĐA TIÊU CHÍ</span>
                </div>
              </div>

              <nav className="workflow-nav" aria-label="Điều hướng các bước khuyến nghị">
                <div className="workflow-tabs-group">
                  <button
                    type="button"
                    className={`workflow-tab ${activeTab === 'search' ? 'active' : ''}`}
                    onClick={() => setActiveTab('search')}
                  >
                    {activeTab === 'search' && (
                      <motion.span
                        layoutId="topbar-active-tab"
                        className="workflow-tab-pill"
                        transition={MOTION_SPRINGS.snappy}
                        aria-hidden="true"
                      />
                    )}
                    <span className="step-num">1</span>
                    <span className="tab-title">Nhu cầu &amp; Ưu tiên</span>
                    <span className="tab-ref-tag">CN01</span>
                  </button>

                  <button
                    type="button"
                    className={`workflow-tab ${activeTab === 'result' ? 'active' : ''}`}
                    disabled={!recommendationResult}
                    onClick={() => setActiveTab('result')}
                  >
                    {activeTab === 'result' && (
                      <motion.span
                        layoutId="topbar-active-tab"
                        className="workflow-tab-pill"
                        transition={MOTION_SPRINGS.snappy}
                        aria-hidden="true"
                      />
                    )}
                    <span className="step-num">2</span>
                    <span className="tab-title">Kết quả Top-{searchForm.topK} &amp; Tinh chỉnh</span>
                    <span className="tab-ref-tag">CN02 · CN03</span>
                  </button>
                </div>
              </nav>

              <button
                type="button"
                className="theme-toggle-btn"
                onClick={toggleTheme}
                title={`Chuyển sang chế độ ${theme === 'dark' ? 'sáng' : 'tối'}`}
                aria-label={`Chế độ giao diện: ${theme === 'dark' ? 'Tối' : 'Sáng'}. Nhấn để chuyển sang chế độ ${theme === 'dark' ? 'Sáng' : 'Tối'}.`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    className="theme-toggle-icon"
                    aria-hidden="true"
                    initial={{ rotate: -65, scale: 0.7, opacity: 0 }}
                    animate={{ rotate: 0, scale: 1, opacity: 1 }}
                    exit={{ rotate: 65, scale: 0.7, opacity: 0 }}
                    transition={MOTION_SPRINGS.snappy}
                  >
                    {theme === 'dark' ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2" />
                        <path d="M12 20v2" />
                        <path d="m4.93 4.93 1.41 1.41" />
                        <path d="m17.66 17.66 1.41 1.41" />
                        <path d="M2 12h2" />
                        <path d="M20 12h2" />
                        <path d="m6.34 17.66-1.41 1.41" />
                        <path d="m19.07 4.93-1.41 1.41" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                      </svg>
                    )}
                  </motion.span>
                </AnimatePresence>
                <span>{theme === 'dark' ? 'Sáng' : 'Tối'}</span>
              </button>
            </div>
            <ScrollProgressHairline />
          </header>

          <main className="app-container">
            <AnimatePresence mode="wait">
              {activeTab === 'search' ? (
                <motion.div
                  key="search-step"
                  initial={{ opacity: 0, x: -22 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -22 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  <SearchPage
                    searchForm={searchForm}
                    onChangeSearchForm={setSearchForm}
                    onSubmitSearch={handleSubmitSearch}
                    onApplyScenario={handleApplyScenario}
                    isLoading={isLoading}
                    apiError={apiError}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="result-step"
                  initial={{ opacity: 0, x: 22 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 22 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ResultPage
                    recommendationResult={recommendationResult}
                    searchContext={searchForm}
                    onBackToSearch={() => setActiveTab('search')}
                    onUpdatePriorities={handleUpdatePrioritiesLive}
                    isUpdatingPriorities={isLoading && !!recommendationResult}
                    isCalculating={isLoading && !recommendationResult}
                    latencyMs={latencyMs}
                    apiError={apiError}
                    rankDeltas={rankDeltas}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </LayoutGroup>
    </MotionConfig>
  )
}

export default App
