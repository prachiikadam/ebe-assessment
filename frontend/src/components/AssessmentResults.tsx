import { useEffect, useState, lazy, Suspense, useMemo, useCallback } from 'react'
import axios from 'axios'
import './AssessmentResults.css'
import { getScoreColor as getScoreColorFromTheme } from '../theme'
import {
  normalizeAssessmentResults,
  type AssessmentResultsData,
  type ElementScore,
  type QuestionAnswer
} from './assessmentResultsTransform'
import type { BarChartDataPoint } from './charts/BarChart.types'

// Lazy load chart components
const BarChart = lazy(() => import('./charts/BarChart'))

interface Props {
  instanceId: string
}

export default function AssessmentResults({ instanceId }: Props) {
  const [results, setResults] = useState<AssessmentResultsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Filter and sort states
  const [questionFilters, setQuestionFilters] = useState({
    type: 'all', // 'all' | 'reflection' | 'regular'
    answerStatus: 'all' // 'all' | 'answered' | 'unanswered'
  })

  const [questionSort, setQuestionSort] = useState<'default' | 'ascending' | 'descending'>('default')

  // Define all hooks at the top, before any return statements
  const getScoreColor = useCallback((percentage: number) => {
    return getScoreColorFromTheme(percentage)
  }, [])

  // Memoize element scores extraction
  const elementScores = useMemo(() => {
    if (!results) return []
    return Object.values(results.element_scores)
  }, [results])

  // Transform question scores for bar chart - memoized
  const barChartData = useMemo(() => {
    const allQuestions: BarChartDataPoint[] = []
    
    elementScores.forEach((elementScore) => {
      elementScore.question_answers.forEach((question) => {
        if (!question.is_reflection && question.is_answered && question.score_percentage !== null) {
          const percentage = question.score_percentage
          allQuestions.push({
            name: `Q${question.question_sequence}`,
            value: percentage,
            color: getScoreColor(percentage)
          })
        }
      })
    })
    
    return allQuestions.sort((a, b) => {
      const numA = parseInt(a.name.substring(1))
      const numB = parseInt(b.name.substring(1))
      return numA - numB
    })
  }, [elementScores, getScoreColor])

  // Memoize filter and sort logic
  const getFilteredQuestionsForElement = useCallback(
    (questions: QuestionAnswer[]): QuestionAnswer[] => {
      let filtered = questions.filter((question) => {
        // Type filter
        if (questionFilters.type === 'reflection' && !question.is_reflection) return false
        if (questionFilters.type === 'regular' && question.is_reflection) return false

        // Answer status filter
        if (questionFilters.answerStatus === 'answered' && !question.is_answered) return false
        if (questionFilters.answerStatus === 'unanswered' && question.is_answered) return false

        return true
      })

      // Apply sorting
      if (questionSort === 'ascending') {
        filtered.sort((a, b) => (a.score_percentage ?? 0) - (b.score_percentage ?? 0))
      } else if (questionSort === 'descending') {
        filtered.sort((a, b) => (b.score_percentage ?? 0) - (a.score_percentage ?? 0))
      }

      return filtered
    },
    [questionFilters, questionSort]
  )

  useEffect(() => {
    if (!instanceId) return

    const fetchResults = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL || 'http://localhost:8002'}/api/assessment/results/${instanceId}`
        )
        setResults(normalizeAssessmentResults(response.data))
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load assessment results')
      } finally {
        setLoading(false)
      }
    }

    fetchResults()
  }, [instanceId])

  if (loading) {
    return <div className="loading">Loading results...</div>
  }

  if (error) {
    return <div className="error">Error: {error}</div>
  }

  if (!results) {
    return <div className="empty">No results to display</div>
  }



  return (
    <div className="assessment-results">
      <div className="results-header">
        <h2>Assessment Results - Element {results.instance.element}</h2>
        <p className="instance-id">Instance: {results.instance.id}</p>
      </div>

      <div className="card derived-metrics-card">
        <h3>Derived Metrics</h3>
        <div className="derived-metrics-grid">
          <div className="metric-item">
            <span className="metric-label">Answer Rate</span>
            <span className="metric-value">{results.derived.answer_rate}%</span>
          </div>
          <div className="metric-item">
            <span className="metric-label">Unanswered</span>
            <span className="metric-value">{results.derived.unanswered_questions}</span>
          </div>
          <div className="metric-item">
            <span className="metric-label">Avg Answered Score</span>
            <span className="metric-value">{results.derived.average_answered_score}%</span>
          </div>
          <div className="metric-item">
            <span className="metric-label">Strongest Element</span>
            <span className="metric-value">{results.derived.strongest_element ?? 'N/A'}</span>
          </div>
        </div>
      </div>

      {/* Progress Card */}
      <div className="card progress-card">
        <h3>Progress</h3>
        <div className="progress-circle">
          <svg width="120" height="120" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="#e0e0e0"
              strokeWidth="12"
            />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="#3498db"
              strokeWidth="12"
              strokeDasharray={`${(results.completion_percentage / 100) * 339.292} 339.292`}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="progress-text">
            <span className="progress-percentage">{results.completion_percentage}%</span>
            <span className="progress-label">Complete</span>
          </div>
        </div>
        <div className="progress-details">
          <p>{results.answered_questions} of {results.total_questions} questions answered</p>
        </div>
      </div>

      {/* Score Card */}
      <div className="card score-card">
        <h3>Overall Score</h3>
        <div className="score-display">
          <div
            className="score-percentage"
            style={{ color: getScoreColor(results.scores.percentage) }}
          >
            {results.scores.percentage}%
          </div>
          <div className="score-details">
            <p>{results.scores.total_score} / {results.scores.max_score} points</p>
            <p className="score-note">Normalized from 1-5 scale</p>
          </div>
        </div>
      </div>

      {/* Element Scores */}
      {elementScores.length > 0 && (
        <div className="card element-scores-card">
          <h3>Scores by Element</h3>
          <div className="element-scores">
            {elementScores.map((elementScore: ElementScore) => (
              <div key={elementScore.element} className="element-score">
                <div className="element-header">
                  <span className="element-name">Element {elementScore.element}</span>
                  <span
                    className="element-percentage"
                    style={{ color: getScoreColor(elementScore.scores.percentage) }}
                  >
                    {elementScore.scores.percentage}%
                  </span>
                </div>
                <div className="element-progress-bar">
                  <div
                    className="element-progress-fill"
                    style={{
                      width: `${elementScore.completion_percentage}%`,
                      backgroundColor: getScoreColor(elementScore.scores.percentage)
                    }}
                  />
                </div>
                <div className="element-details">
                  <span>{elementScore.answered_questions} / {elementScore.total_questions} answered</span>
                  <span>{elementScore.scores.total_score} / {elementScore.scores.max_score} points</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Insights */}
      {results.insights.length > 0 && (
        <div className="card insights-card">
          <h3>Insights</h3>
          <div className="insights">
            {results.insights.map((insight, index) => (
              <div
                key={index}
                className={`insight ${insight.positive ? 'positive' : 'negative'}`}
              >
                <span className="insight-type">{insight.type}</span>
                <p className="insight-message">{insight.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Bar Chart - Question Scores Visualization */}
      {barChartData.length > 0 && (
        <div className="card chart-card">
          <h3>Score per Question</h3>
          <Suspense fallback={<div className="chart-loading">Loading chart</div>}>
            <BarChart
              data={barChartData}
              height={400}
              yAxisLabel="Score (%)"
            />
          </Suspense>
        </div>
      )}
      {/* Questions Breakdown */}
      {elementScores.map((elementScore) => {
        const filteredQuestions = getFilteredQuestionsForElement(elementScore.question_answers);
        return (
          elementScore.question_answers && elementScore.question_answers.length > 0 && (
            <div key={elementScore.element} className="card questions-breakdown-card">
              <div className="section-header-with-filters">
                <h3>Question-by-Question Breakdown - Element {elementScore.element}</h3>
                <div className="filter-controls">
                  <div className="filter-group">
                    <label>Type:</label>
                    <select value={questionFilters.type} onChange={(e) => setQuestionFilters({ ...questionFilters, type: e.target.value as 'all' | 'reflection' | 'regular' })}>
                      <option value="all">All</option>
                      <option value="reflection">Reflection</option>
                      <option value="regular">Regular</option>
                    </select>
                  </div>
                  <div className="filter-group">
                    <label>Status:</label>
                    <select value={questionFilters.answerStatus} onChange={(e) => setQuestionFilters({ ...questionFilters, answerStatus: e.target.value as 'all' | 'answered' | 'unanswered' })}>
                      <option value="all">All</option>
                      <option value="answered">Answered</option>
                      <option value="unanswered">Unanswered</option>
                    </select>
                  </div>
                  <div className="filter-group">
                    <label>Sort by Score:</label>
                    <select value={questionSort} onChange={(e) => setQuestionSort(e.target.value as 'default' | 'ascending' | 'descending')}>
                      <option value="default">Default</option>
                      <option value="ascending">Lowest First</option>
                      <option value="descending">Highest First</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="questions-list">
                {filteredQuestions.length > 0 ? (
                  filteredQuestions.map((question, index) => (
                    <div key={question.question_id} className={`question-item ${question.is_answered ? 'answered' : 'unanswered'}`}>
                      <div className="question-header">
                        <div className="question-number-title">
                          <span className="question-number">Q{index + 1}</span>
                          <h4 className="question-title">{question.question_title}</h4>
                        </div>
                        <div className="question-status">
                          {question.is_answered && question.answer_text ? (
                            <span 
                              className="answer-badge"
                              style={{ 
                                backgroundColor: getScoreColor(question.score_percentage ?? 0)
                              }}
                            >
                              {question.answer_text}
                            </span>
                          ) : (
                            <span className="answer-badge unanswered-badge">Not Answered</span>
                          )}
                        </div>
                      </div>

                      {question.question_suite && (
                        <p className="question-suite">Suite: {question.question_suite}</p>
                      )}

                      {question.is_reflection && (
                        <div className="reflection-indicator">
                          <span className="reflection-label">Reflection Question</span>
                          {question.reflection_prompt && (
                            <p className="reflection-prompt">{question.reflection_prompt}</p>
                          )}
                        </div>
                      )}

                      {question.is_answered ? (
                        <div className="answer-section">
                          {question.answer_text && (
                            <div className="answer-details">
                              <p><strong>Your Selection:</strong> {question.answer_text}</p>
                              {question.answer_explanation && (
                                <p className="answer-explanation"><strong>Explanation:</strong> {question.answer_explanation}</p>
                              )}
                            </div>
                          )}
                          {question.text_answer && (
                            <div className="text-answer">
                              <p><strong>Your Response:</strong></p>
                              <p className="text-answer-content">{question.text_answer}</p>
                            </div>
                          )}
                          {question.numeric_value !== null && (
                            <div className="numeric-answer">
                              <p><strong>Numeric Value:</strong> {question.numeric_value}</p>
                            </div>
                          )}
                          <div className="answer-score">
                            <p><strong>Score:</strong> {question.answer_value} / {question.max_score} points</p>
                          </div>
                        </div>
                      ) : (
                        <div className="unanswered-message">
                          <p>This question was not answered</p>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="no-results">No questions match the selected filters</p>
                )}
              </div>
            </div>
          )
        );
      })}
    </div>
  )
}
