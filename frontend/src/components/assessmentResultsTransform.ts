export interface QuestionAnswer {
  question_id: string
  question_title: string
  question_suite: string | null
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
  score_percentage: number | null
}

export interface ElementScore {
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

export interface AssessmentResultsData {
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
  derived: {
    unanswered_questions: number
    answer_rate: number
    average_answered_score: number
    strongest_element: string | null
    weakest_element: string | null
  }
}

const asRecord = (value: unknown): Record<string, unknown> => {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

const asNumber = (value: unknown, fallback = 0): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const asString = (value: unknown, fallback = ''): string => {
  return typeof value === 'string' ? value : fallback
}

const asNullableString = (value: unknown): string | null => {
  return typeof value === 'string' ? value : null
}

const asBoolean = (value: unknown, fallback = false): boolean => {
  return typeof value === 'boolean' ? value : fallback
}

const round2 = (value: number): number => Math.round(value * 100) / 100

const normalizeQuestion = (rawQuestion: unknown): QuestionAnswer => {
  const question = asRecord(rawQuestion)

  const answerValue = question.answer_value === null || question.answer_value === undefined
    ? null
    : asNumber(question.answer_value)

  const maxScore = Math.max(0, asNumber(question.max_score))
  const denominator = maxScore - 1
  const scorePercentage =
    answerValue !== null && denominator > 0
      ? round2(((answerValue - 1) / denominator) * 100)
      : null

  return {
    question_id: asString(question.question_id, crypto.randomUUID()),
    question_title: asString(question.question_title, 'Untitled question'),
    question_suite: asNullableString(question.question_suite),
    question_sequence: asNumber(question.question_sequence),
    is_reflection: asBoolean(question.is_reflection),
    reflection_prompt: asNullableString(question.reflection_prompt),
    element: asString(question.element, 'Unknown'),
    max_score: maxScore,
    is_answered: asBoolean(question.is_answered),
    answer_id: asNullableString(question.answer_id),
    answer_value: answerValue,
    answer_text: asNullableString(question.answer_text),
    answer_option_id: asNullableString(question.answer_option_id),
    text_answer: asNullableString(question.text_answer),
    numeric_value:
      question.numeric_value === null || question.numeric_value === undefined
        ? null
        : asNumber(question.numeric_value),
    answer_explanation: asNullableString(question.answer_explanation),
    option_number:
      question.option_number === null || question.option_number === undefined
        ? null
        : asNumber(question.option_number),
    score_percentage: scorePercentage
  }
}

const normalizeElementScores = (rawElementScores: unknown): Record<string, ElementScore> => {
  const elementScoresRecord = asRecord(rawElementScores)

  return Object.entries(elementScoresRecord).reduce<Record<string, ElementScore>>((accumulator, [key, value]) => {
    const rawElement = asRecord(value)
    const rawQuestions = Array.isArray(rawElement.question_answers) ? rawElement.question_answers : []
    const questionAnswers = rawQuestions.map(normalizeQuestion)

    const totalQuestions = Math.max(0, asNumber(rawElement.total_questions, questionAnswers.length))
    const answeredQuestions = Math.max(
      0,
      asNumber(rawElement.answered_questions, questionAnswers.filter((question) => question.is_answered).length)
    )

    const completionPercentage = totalQuestions > 0
      ? round2((answeredQuestions / totalQuestions) * 100)
      : 0

    const rawScores = asRecord(rawElement.scores)

    accumulator[key] = {
      element: asString(rawElement.element, key),
      total_questions: totalQuestions,
      answered_questions: answeredQuestions,
      completion_percentage: completionPercentage,
      scores: {
        total_score: Math.max(0, asNumber(rawScores.total_score)),
        max_score: Math.max(0, asNumber(rawScores.max_score)),
        percentage: Math.max(0, Math.min(100, asNumber(rawScores.percentage)))
      },
      question_answers: questionAnswers.sort((a, b) => a.question_sequence - b.question_sequence)
    }

    return accumulator
  }, {})
}

const getDerivedMetrics = (elementScores: Record<string, ElementScore>) => {
  const elements = Object.values(elementScores)
  const totalQuestions = elements.reduce((sum, element) => sum + element.total_questions, 0)
  const answeredQuestions = elements.reduce((sum, element) => sum + element.answered_questions, 0)
  const unansweredQuestions = Math.max(0, totalQuestions - answeredQuestions)
  const answerRate = totalQuestions > 0 ? round2((answeredQuestions / totalQuestions) * 100) : 0

  const answeredQuestionPercentages = elements
    .flatMap((element) => element.question_answers)
    .map((question) => question.score_percentage)
    .filter((value): value is number => value !== null)

  const averageAnsweredScore = answeredQuestionPercentages.length > 0
    ? round2(
      answeredQuestionPercentages.reduce((sum, value) => sum + value, 0) / answeredQuestionPercentages.length
    )
    : 0

  const rankedElements = [...elements].sort((a, b) => b.scores.percentage - a.scores.percentage)

  return {
    unanswered_questions: unansweredQuestions,
    answer_rate: answerRate,
    average_answered_score: averageAnsweredScore,
    strongest_element: rankedElements[0]?.element ?? null,
    weakest_element: rankedElements[rankedElements.length - 1]?.element ?? null
  }
}

export const normalizeAssessmentResults = (rawPayload: unknown): AssessmentResultsData => {
  const payload = asRecord(rawPayload)
  const instance = asRecord(payload.instance)

  const elementScores = normalizeElementScores(payload.element_scores)
  const elementScoreValues = Object.values(elementScores)

  const fallbackTotalQuestions = elementScoreValues.reduce((sum, element) => sum + element.total_questions, 0)
  const fallbackAnsweredQuestions = elementScoreValues.reduce((sum, element) => sum + element.answered_questions, 0)

  const totalQuestions = Math.max(0, asNumber(payload.total_questions, fallbackTotalQuestions))
  const answeredQuestions = Math.max(0, asNumber(payload.answered_questions, fallbackAnsweredQuestions))

  const rawScores = asRecord(payload.scores)
  const rawInsights = Array.isArray(payload.insights) ? payload.insights : []

  const completionPercentage = totalQuestions > 0
    ? round2((answeredQuestions / totalQuestions) * 100)
    : 0

  const derived = getDerivedMetrics(elementScores)

  return {
    instance: {
      id: asString(instance.id, 'Unknown'),
      completed: asBoolean(instance.completed),
      completed_at: asNullableString(instance.completed_at),
      element: asString(instance.element, 'Unknown')
    },
    total_questions: totalQuestions,
    answered_questions: answeredQuestions,
    completion_percentage: completionPercentage,
    scores: {
      total_score: Math.max(0, asNumber(rawScores.total_score)),
      max_score: Math.max(0, asNumber(rawScores.max_score)),
      percentage: Math.max(0, Math.min(100, asNumber(rawScores.percentage)))
    },
    element_scores: elementScores,
    insights: rawInsights.map((item) => {
      const insight = asRecord(item)
      return {
        type: asString(insight.type, 'info'),
        message: asString(insight.message, ''),
        positive: asBoolean(insight.positive)
      }
    }).filter((insight) => insight.message.length > 0),
    derived
  }
}
