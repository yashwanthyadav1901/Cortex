export type Pillar =
  | "system_design"
  | "ai"
  | "dsa"
  | "ai_agents"
  | "langgraph"
  | "crewai"
  | "ai_backend";
export type TopicStatus = "not_started" | "in_progress" | "done";
export type Difficulty = "easy" | "medium" | "hard";
export type ProjectStatus = "suggested" | "in_progress" | "done";
export type ProblemStatus = "todo" | "attempted" | "solved";
export type ActivityType = "topic_study" | "project_work" | "dsa_solved";

export interface Topic {
  id: string;
  pillar: Pillar;
  name: string;
  status: TopicStatus;
  difficulty: Difficulty;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  topic_id: string | null;
  title: string;
  description: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface DsaProblem {
  id: string;
  title: string;
  topic_tag: string;
  difficulty: Difficulty;
  status: ProblemStatus;
  url: string | null;
  date_solved: string | null;
  created_at: string;
}

export interface TopicProgress {
  status: TopicStatus;
  notes: string | null;
}

export interface Streak {
  current_streak: number;
  last_activity_date: string | null;
  active_today: boolean;
}

export type TodoPriority = "low" | "medium" | "high";
export type TodoStatus = "pending" | "done";

export interface Todo {
  id: string;
  title: string;
  description: string | null;
  status: TodoStatus;
  priority: TodoPriority;
  due_date: string | null;
  category: string | null;
  goal_id: string | null; // 12WY: optional link to a goal
  focus_date: string | null; // 12WY: the day this is a top priority / MIT
  position: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TodoLogsSummary {
  total_completed: number;
  avg_completion_hours: number;
  on_time_count: number;
  overdue_count: number;
  no_deadline_count: number;
  this_week: number;
  this_month: number;
}

export interface TodoLogs {
  todos: Todo[];
  summary: TodoLogsSummary;
}

export interface Microlearning {
  id: string;
  title: string;
  body: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface UserResource {
  id: string;
  topic_slug: string;
  title: string;
  url: string;
  note: string | null;
  created_at: string;
}

export interface HeatmapDay {
  date: string;
  count: number;
}

export interface ActivityEntry {
  id: string;
  activity_date: string;
  activity_type: ActivityType;
  topic_id: string | null;
  dsa_problem_id: string | null;
  created_at: string;
}

export interface WeeklySummary {
  total_activities: number;
  days_active: number;
  activities_by_type: Record<string, number>;
}

export interface WeekComparison {
  total: number;
  days_active: number;
}

export interface AnalyticsSummary {
  daily_counts: HeatmapDay[];
  by_type: Record<string, number>;
  by_pillar: Record<string, number>;
  this_week: WeekComparison;
  last_week: WeekComparison;
  totals: {
    activities: number;
    topics_done: number;
    topics_in_progress: number;
    dsa_solved: number;
    projects_done: number;
  };
}

export interface Bookmark {
  id: string;
  slug: string;
  type: "topic" | "project";
  created_at: string;
}


export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  topic_slug: string;
  questions: QuizQuestion[];
  score: number | null;
  total: number;
  completed_at: string | null;
  created_at: string;
}

export interface Recommendation {
  slug: string;
  title: string;
  pillar: string;
  reason: string;
}

export interface ChallengeDay {
  id: string;
  challenge_date: string;
  day_number: number;
  wake_up_early: boolean;
  workout: boolean;
  learning: boolean;
  deep_work: boolean;
  reading: boolean;
  water: boolean;
  meditation: boolean;
  all_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChallengeGridDay {
  date: string;
  complete: boolean;
  day_number: number;
}

export interface ChallengeStatus {
  day_number: number;
  total_completed: number;
  today_complete: boolean;
  current_streak: number;
  best_streak: number;
  elapsed_days: number;
  start_date: string;
  days: ChallengeGridDay[];
}

// ---- 12 Week Year ----

export type CycleStatus = "active" | "completed" | "abandoned";
export type GoalStatus = "on_track" | "at_risk" | "done" | "missed";
export type LeadActionKind = "freeform" | "topic" | "project";

export interface Cycle {
  id: string;
  identity_statement: string | null;
  vision: string | null;
  start_date: string; // YYYY-MM-DD
  end_date: string; // computed: start + 84d
  status: CycleStatus;
  review_reflection: string | null;
  overall_lessons: string | null;
  became_identity: boolean;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  cycle_id: string;
  title: string;
  why_it_matters: string | null;
  success_looks_like: string | null;
  deadline: string | null; // YYYY-MM-DD
  status: GoalStatus;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface LeadAction {
  id: string;
  week_id: string;
  goal_id: string | null;
  kind: LeadActionKind;
  title: string;
  done: boolean; // manual flag (freeform only)
  target_slug: string | null; // roadmap topic slug OR content project slug
  target_title: string | null; // resolved project title (match key)
  position: number;
  created_at: string;
  updated_at: string;
  is_done: boolean; // derived: freeform→done, topic/project→live progress
}

export interface Week {
  id: string;
  cycle_id: string;
  week_number: number; // 1..12
  objectives: string | null;
  what_worked: string | null;
  to_improve: string | null;
  biggest_lesson: string | null;
  created_at: string;
  updated_at: string;
  lead_actions: LeadAction[];
  completed: number; // derived
  planned: number; // derived
  score: number | null; // derived 0..1, null when planned=0
  on_track: boolean; // derived score >= 0.85
}

export interface DailyEntry {
  id: string;
  cycle_id: string;
  entry_date: string; // YYYY-MM-DD
  why_today_matters: string | null;
  win_if: string | null;
  obstacles_expected: string | null;
  wins: string | null;
  what_slowed_me: string | null;
  improve_tomorrow: string | null;
  created_at: string;
  updated_at: string;
  mit_total: number; // derived
  mit_completed: number; // derived
  mit_done: boolean; // derived
}

export interface CurrentCycle {
  cycle: Cycle | null;
  current_week: Week | null;
  current_week_number: number | null;
  days_elapsed: number | null;
  goals: Goal[];
  today: DailyEntry | null;
}


// ---- Gym ----

export type RoutineStatus = "active" | "archived";
/** `null` = the day exists but isn't classified yet (e.g. protein was ticked
 *  before you'd decided whether you were training). */
export type GymDayStatus = "trained" | "rest" | "skipped";

export interface CustomExercise {
  id: string;
  slug: string;
  name: string;
  muscle_group: string | null;
  equipment: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoutineExercise {
  id: string;
  routine_day_id: string;
  exercise_slug: string;
  exercise_name: string;
  target_sets: number;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_weight_kg: number | null;
  rest_seconds: number | null;
  notes: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface RoutineDay {
  id: string;
  routine_id: string;
  name: string;
  notes: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  exercises: RoutineExercise[];
}

export interface Routine {
  id: string;
  name: string;
  notes: string | null;
  status: RoutineStatus;
  created_at: string;
  updated_at: string;
  days: RoutineDay[];
}

export interface SessionSet {
  id: string;
  session_exercise_id: string;
  set_number: number;
  target_reps: number | null;
  reps: number | null;
  weight_kg: number | null;
  rpe: number | null;
  done: boolean;
  is_warmup: boolean;
  created_at: string;
  updated_at: string;
  volume_kg: number; // derived: 0 unless done and not a warmup
  e1rm: number | null; // derived: Epley, null unless actually performed
}

export interface SessionExercise {
  id: string;
  session_id: string;
  exercise_slug: string;
  exercise_name: string;
  target_sets: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
  notes: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  sets: SessionSet[];
  // Last time this exercise was trained. Only populated on single-session
  // reads (the logging screen) — history listings leave these null.
  last_weight_kg: number | null;
  last_reps: number | null;
  working_sets: number; // derived, warmups excluded
  completed_sets: number; // derived, warmups excluded
  volume_kg: number; // derived
  best_e1rm: number | null; // derived
}

export interface WorkoutSession {
  id: string;
  workout_day_id: string;
  routine_day_id: string | null; // null for a freestyle session
  title: string;
  started_at: string;
  finished_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  exercises: SessionExercise[];
  in_progress: boolean; // derived
  duration_minutes: number | null; // derived, null while in progress
  volume_kg: number; // derived
  working_sets: number; // derived
  completed_sets: number; // derived
}

export interface WorkoutDay {
  id: string;
  log_date: string; // YYYY-MM-DD
  status: GymDayStatus | null;
  skip_reason: string | null;
  protein_hit: boolean;
  bodyweight_kg: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  sessions: WorkoutSession[];
  volume_kg: number; // derived
}

export interface GymToday {
  log_date: string;
  day: WorkoutDay | null;
  active_session: WorkoutSession | null;
  routine: Routine | null; // the active program, if one exists
  suggested_day: RoutineDay | null; // next in the rotation
}

// ---- Feature flags ----

export interface FeatureFlags {
  twelve_week: boolean;
  seventy_five_hard: boolean;
  gym: boolean;
}
