# Assessment Results Solution

**Project:** Employee Behavioural Effectiveness Assessment  
**Date:** 4 March 2026  
**Developer:** Prachi Kadam

---

## 1. Design Decisions

### Architecture Approach
- **Component Structure:**
    - Data transformation logic extracted into assessmentResultsTransform.ts
     - Centralized CSS custom properties (variables) in :root
    - Single source of truth for design tokens
    - Lazy-loaded chart component for performance optimization
    - Seperated types / interfaces into a dedicated file for maintainability
    - Clear separation of concerns between data fetching, transformation, and presentation layers
- **State Management:**
  - local state management with React hooks (useState, useEffect) for simplicity and direct control
  - No external state management as no prop drilling or global state is needed for this component

- **Data Flow:**
  - Unidirectional data flow from API to rendering:
  - API (Axios) → Normalization Layer → Memoized Computations → Component State → Rendering

### Code Organization
- **File Structure:**
  - components/
    - AssessmentResults.tsx (main component)
    - charts/
      - BarChart.tsx (bar chart component)
      - BarChart.css (styles for charts)
      - BarChart.types.ts (TypeScript types for charts)
    - assessmentResultsTransform.ts (data transformation logic)



---

## 2. Visualizations Chosen and Why

### Bar Chart
- **Why Bar Chart:**
  - Since the focus is question-level breakdown and performance comparison, a bar chart provides the clearest and most precise way to compare individual question scores.
  - Radar would be better for element-level aggregation
  - Gauge is more suitable for high-level KPI status rather than detailed analysis
  - On bar chart X-axis → Questions (Q1, Q2, Q3…)
    Y-axis → Score (or %)
    - It allows for easy comparison across questions and between the employee and benchmark scores, making it ideal for our detailed analysis needs.

## 3. Libraries and Tools Used

### UI Libraries
- **Recharts:**
  - I chose Recharts because it integrates naturally with React’s declarative model, is quick to implement under time constraints, and provides all the necessary features for our visualization needs without unnecessary complexity.
  - It offers built-in components for bar charts, tooltips, legends, and responsive containers, which are essential for our dashboard.
  - Given our requirements:
  - For this dashboard we only need, Recharts does all of    that cleanly.
    Bar chart
    Tooltip
    Legend
    Responsive container
  -  we don’t need:
    Advanced animations
    Custom SVG manipulation
    Extreme data volume performance
  - Provides sufficient customization without the complexity of D3 or the configuration overhead of Chart.js, making it ideal for a structured dashboard task like this.


### AI Tools
- **GitHub Copilot:**
  - Used to accelerate component scaffolding, especially for repetitive UI patterns like question cards, filter logic, and chart setup.
  - It helped speed up boilerplate code writing, allowing me to focus more on the design and logic rather than syntax.
  - I made sure to review and modify all AI-generated code to ensure it met our specific requirements and coding standards.
- **ChatGPT:**
    -Assisted in comparing charting libraries (Recharts vs Chart.js vs D3)
    - validating architectural decisions to ensure maintainable and scalable design.
---

## 4. UX Enhancements Implemented

### Responsive Design
- **Mobile-First Approach:**
  - Implemented three breakpoints for optimal viewing across devices:
    - **≤480px (Extra Small):** Single-column layout for all grids, minimal padding, optimized font sizes
    - **≤768px (Tablet):** 2-column metrics grid, vertically stacked filters, adjusted spacing
    - **≥1200px (Large):** 4-column metrics grid, expanded spacing for comfortable reading
  
  - **Touch-Friendly Interactions:**
    - Minimum touch targets of **44px height** on mobile (iOS/Android guidelines)
    - Font size set to **16px minimum** to prevent unwanted iOS auto-zoom
    - `-webkit-overflow-scrolling: touch` for smooth, native-like scrolling on iOS devices
    - Horizontally scrollable bar chart on mobile with touch gestures
  
  - **Layout Adaptations:**
    - Flexible elements that reflow naturally (element headers, question cards)
    - Reduced margins and padding on smaller screens to maximize content space
    - Filter controls stack vertically on mobile, horizontal on desktop

### Interactive Features
- **Filtering:**
  - **Type Filter:** Switch between All Questions, Reflection Questions only, or Regular Questions only
  - **Answer Status Filter:** View All, Answered only, or Unanswered only questions
  - Filters work in combination (e.g., show only unanswered reflection questions)
  - Applied per-element section to maintain context
  - Clear visual feedback with styled dropdowns
  
- **Sorting:**
  - **Score Sorting:** Default (by question sequence), Ascending (lowest to highest score), Descending (highest to lowest score)
  - Helps identify weakest/strongest areas quickly
  - Maintains filter selections when sorting changes
  - Sorting only applies to answered questions with scores

### Performance Optimizations
- **React Optimizations:**
  - **`useMemo` hooks:** Memoize expensive computations like `elementScores` extraction and `barChartData` transformation to prevent unnecessary recalculations
  - **`useCallback` hooks:** Memoize `getScoreColor` and `getFilteredQuestionsForElement` functions to maintain referential equality across renders
  - Benefits: Reduced re-renders, faster filter/sort operations, smoother user experience
  
- **Lazy Loading:**
  - BarChart component lazy-loaded with React's `lazy()` and `Suspense`
  - Only loads charting library (Recharts) when user scrolls to chart section
  
- **Loading States:**
  - **Global loading:** "Loading results..." displayed during initial API fetch
  - **Error state:** Clear error messages with specific failure reasons (e.g., "Failed to load assessment results")
  - **Empty state:** "No results to display" when API returns no data
  - **Chart loading:** Separate fallback for lazy-loaded chart component
  - Prevents layout shift and provides immediate feedback

- **Animations:**
  - Bar chart animates on initial render with **800ms duration** for smooth, professional feel
  - Prevents jarring appearance of data

  
- **Custom Tooltips:**
  - Interactive tooltips on bar chart hover
  - Display question number and exact percentage score
  
- **Hover States:**
  - CSS transitions on interactive elements for subtle feedback
  - Question cards highlight on hover for clarity
  - Filter dropdowns show focus states



---

## 5. Challenges and Solutions
### Challenge 1 : Separation of concerns        
- **Problem:**
  - The main component was becoming too large and handling multiple responsibilities (data fetching, transformation, and presentation), which made it difficult to maintain and understand.
- **Solution:**
    - I extracted the data transformation logic into a separate file (assessmentResultsTransform.ts). This allowed me to keep the main component focused on rendering and user interactions, while the transformation logic is isolated and easier to test and maintain.
### Challenge 2: Choosing the Right Visualization
- **Problem:**
  - Choosing the Right Visualization
  
- **Solution:**
  - Each chart serves a different purpose.
  - Understand the data and user needs to select the most effective visualization for each aspect of the assessment results.

### Challenge 3: Handling Nested API Response
- **Problem:**
  - The API response is nested (element_scores → question_answers) and not directly UI-friendly.
  
- **Solution:**
  - Transform the nested API response into a flat structure suitable for the UI.



---

## 6. Testing Approach
- Currently I have tested code manually by running the application and verifying the functionality of filters, sorting, and visualizations across different screen sizes.

### Future Testing Improvements
- Testing library: Jest with React Testing Library for unit and integration tests

---


