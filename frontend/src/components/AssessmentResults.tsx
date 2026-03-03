import { useEffect, useState, lazy, Suspense } from 'react'
import axios from 'axios'
import './AssessmentResults.css'

// Lazy load chart components
const BarChart = lazy(() => import('./charts/BarChart'))

import type { BarChartDataPoint } from './charts/BarChart'

interface QuestionAnswer {
  question_id: string
  question_title: string
  question_suite: string
  question_sequence: number
  is_reflection: boolean
  reflection_prompt: string | null
  element: string
  max_score: number
  is_answered: boolean
  answer_id: string | null
  answer_value: number | null
  answer_text: string | null
  answer_option_id: string | null
  text_answer: string | null
  numeric_value: number | null
  answer_explanation: string | null
  option_number: number | null
}

interface ElementScore {
  element: string
  total_questions: number
  answered_questions: number
  completion_percentage: number
  scores: {
    total_score: number
    max_score: number
    percentage: number
  }
  question_answers: QuestionAnswer[]
}

interface AssessmentResults {
  instance: {
    id: string
    completed: boolean
    completed_at: string | null
    element: string
  }
  total_questions: number
  answered_questions: number
  completion_percentage: number
  scores: {
    total_score: number
    max_score: number
    percentage: number
  }
  element_scores: Record<string, ElementScore>
  insights: Array<{
    type: string
    message: string
    positive: boolean
  }>
}

interface Props {
  instanceId: string
}

export default function AssessmentResults({ instanceId }: Props) {
  const [results, setResults] = useState<AssessmentResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!instanceId) return

    const fetchResults = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL || 'http://localhost:8002'}/api/assessment/results/${instanceId}`
        )
        setResults(response.data)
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

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return '#27ae60'
    if (percentage >= 60) return '#f39c12'
    return '#e74c3c'
  }

  // Transform question scores for bar chart
  const getBarChartData = (): BarChartDataPoint[] => {
    const allQuestions: BarChartDataPoint[] = []
    
    Object.values(results.element_scores).forEach((elementScore) => {
      elementScore.question_answers.forEach((question) => {
        if (!question.is_reflection && question.is_answered && question.answer_value !== null) {
          const percentage = Math.round(((question.answer_value - 1) / (question.max_score - 1)) * 100) || 0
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
  }

  return (
    <div className="assessment-results">
      <div className="results-header">
        <h2>Assessment Results - Element {results.instance.element}</h2>
        <p className="instance-id">Instance: {results.instance.id}</p>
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

      {/* Bar Chart - Question Scores Visualization */}
      {getBarChartData().length > 0 && (
        <div className="card chart-card">
          <h3>Score per Question</h3>
          <Suspense fallback={<div className="chart-loading">Loading chart</div>}>
            <BarChart
              data={getBarChartData()}
              height={400}
              yAxisLabel="Score (%)"
            />
          </Suspense>
        </div>
      )}

      {/* Element Scores */}
      {Object.keys(results.element_scores).length > 0 && (
        <div className="card element-scores-card">
          <h3>Scores by Element</h3>
          <div className="element-scores">
            {Object.values(results.element_scores).map((elementScore: any) => (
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

      {/* Questions Breakdown */}
      {Object.values(results.element_scores).map((elementScore) => (
        elementScore.question_answers && elementScore.question_answers.length > 0 && (
          <div key={elementScore.element} className="card questions-breakdown-card">
            <h3>Question-by-Question Breakdown - Element {elementScore.element}</h3>
            <div className="questions-list">
              {elementScore.question_answers.map((question, index) => (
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
                            backgroundColor: getScoreColor((((question.answer_value! - 1) / (question.max_score - 1)) || 0) * 100)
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
              ))}
            </div>
          </div>
        )
      ))}
    </div>
  )
}
