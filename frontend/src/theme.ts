/**
 * Theme utilities - Score color calculation logic
 * Color values are defined as CSS variables in AssessmentResults.css
 */

const SCORE_COLORS = {
  excellent: '#27ae60', // >= 80%
  good: '#f39c12',      // 60-79%
  poor: '#e74c3c'       // < 60%
}

export const getScoreColor = (percentage: number): string => {
  if (percentage >= 80) return SCORE_COLORS.excellent
  if (percentage >= 60) return SCORE_COLORS.good
  return SCORE_COLORS.poor
}

