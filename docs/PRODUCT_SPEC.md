# SkillForge — Product Specification

## Product
SkillForge is a project-based learning platform where learners follow structured paths, complete practical challenges and track demonstrated progress.

## Initial focus
Launch with one carefully curated learning path (for example, web development fundamentals) before adding many subjects. Content quality and working assessments matter more than course count.

## MVP journey
Register → choose a learning path → open a lesson → complete a practical challenge → submit an answer/project → receive rubric-based feedback → track progress.

## MVP modules
1. Learner authentication and profile
2. Learning paths, modules and lessons
3. Lesson content with code examples
4. Practical challenges and test cases
5. Submission and attempt history
6. Rubric-based feedback and hints
7. Progress tracking and completion badges
8. Admin content authoring and publishing

## Core data model
User, Profile, LearningPath, Module, Lesson, Challenge, TestCase, Submission, Attempt, Progress, Badge.

## Assessment safety
Never execute arbitrary learner code directly on the application server. MVP assessments should use deterministic, constrained checks or a separately isolated execution service with strict CPU, memory, time and network limits. Do not expose hidden test cases or secrets to the client.

## Suggested stack
Next.js, TypeScript, PostgreSQL/Supabase, Markdown/MDX content, isolated assessment adapter, Vitest and Playwright.

## Non-goals for MVP
No open public course marketplace, live video classroom or unisolated code execution.

## Acceptance criteria
- Learners can resume progress.
- Challenge results are reproducible.
- Admins can draft, review and publish lessons.
- Learner submissions are isolated by ownership.
- Assessment execution has a documented threat model.
