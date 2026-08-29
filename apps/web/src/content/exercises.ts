/**
 * Curated exercise catalog.
 *
 * Slugs are stable IDs — logged sets store the slug, so renaming one orphans
 * every set of that exercise and breaks its progression chart. Edit `name`,
 * `group` and `equipment` freely; never edit a `slug` you've already lifted.
 *
 * This list lives in content (not the DB) for the same reason the roadmaps do:
 * it's curated, versioned with the code, and the API only ever stores the slug
 * plus a resolved name. Anything missing here you add yourself at
 * /gym — those land in the `custom_exercises` table and merge into the picker.
 */

export type MuscleGroup =
  | "chest"
  | "back"
  | "shoulders"
  | "legs"
  | "arms"
  | "core"
  | "full_body";

export type Equipment =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "cable"
  | "bodyweight"
  | "kettlebell";

export interface Exercise {
  slug: string;
  name: string;
  group: MuscleGroup;
  equipment: Equipment;
  /** Marks the heavy compounds worth charting progression on. */
  compound?: boolean;
}

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  legs: "Legs",
  arms: "Arms",
  core: "Core",
  full_body: "Full body",
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbell",
  machine: "Machine",
  cable: "Cable",
  bodyweight: "Bodyweight",
  kettlebell: "Kettlebell",
};

export const EXERCISES: Exercise[] = [
  // ---- Chest ----
  { slug: "bench-press", name: "Bench Press", group: "chest", equipment: "barbell", compound: true },
  { slug: "incline-bench-press", name: "Incline Bench Press", group: "chest", equipment: "barbell", compound: true },
  { slug: "decline-bench-press", name: "Decline Bench Press", group: "chest", equipment: "barbell" },
  { slug: "db-bench-press", name: "Dumbbell Bench Press", group: "chest", equipment: "dumbbell", compound: true },
  { slug: "incline-db-press", name: "Incline Dumbbell Press", group: "chest", equipment: "dumbbell", compound: true },
  { slug: "db-fly", name: "Dumbbell Fly", group: "chest", equipment: "dumbbell" },
  { slug: "cable-fly", name: "Cable Fly", group: "chest", equipment: "cable" },
  { slug: "pec-deck", name: "Pec Deck", group: "chest", equipment: "machine" },
  { slug: "chest-press-machine", name: "Chest Press Machine", group: "chest", equipment: "machine" },
  { slug: "push-up", name: "Push-Up", group: "chest", equipment: "bodyweight" },
  { slug: "dip", name: "Dip", group: "chest", equipment: "bodyweight", compound: true },

  // ---- Back ----
  { slug: "deadlift", name: "Deadlift", group: "back", equipment: "barbell", compound: true },
  { slug: "romanian-deadlift", name: "Romanian Deadlift", group: "back", equipment: "barbell", compound: true },
  { slug: "barbell-row", name: "Barbell Row", group: "back", equipment: "barbell", compound: true },
  { slug: "pendlay-row", name: "Pendlay Row", group: "back", equipment: "barbell" },
  { slug: "t-bar-row", name: "T-Bar Row", group: "back", equipment: "barbell" },
  { slug: "db-row", name: "Dumbbell Row", group: "back", equipment: "dumbbell", compound: true },
  { slug: "pull-up", name: "Pull-Up", group: "back", equipment: "bodyweight", compound: true },
  { slug: "chin-up", name: "Chin-Up", group: "back", equipment: "bodyweight", compound: true },
  { slug: "lat-pulldown", name: "Lat Pulldown", group: "back", equipment: "cable", compound: true },
  { slug: "seated-cable-row", name: "Seated Cable Row", group: "back", equipment: "cable", compound: true },
  { slug: "straight-arm-pulldown", name: "Straight-Arm Pulldown", group: "back", equipment: "cable" },
  { slug: "face-pull", name: "Face Pull", group: "back", equipment: "cable" },
  { slug: "shrug", name: "Shrug", group: "back", equipment: "barbell" },
  { slug: "back-extension", name: "Back Extension", group: "back", equipment: "bodyweight" },

  // ---- Shoulders ----
  { slug: "overhead-press", name: "Overhead Press", group: "shoulders", equipment: "barbell", compound: true },
  { slug: "db-shoulder-press", name: "Dumbbell Shoulder Press", group: "shoulders", equipment: "dumbbell", compound: true },
  { slug: "arnold-press", name: "Arnold Press", group: "shoulders", equipment: "dumbbell" },
  { slug: "lateral-raise", name: "Lateral Raise", group: "shoulders", equipment: "dumbbell" },
  { slug: "front-raise", name: "Front Raise", group: "shoulders", equipment: "dumbbell" },
  { slug: "rear-delt-fly", name: "Rear Delt Fly", group: "shoulders", equipment: "dumbbell" },
  { slug: "cable-lateral-raise", name: "Cable Lateral Raise", group: "shoulders", equipment: "cable" },
  { slug: "upright-row", name: "Upright Row", group: "shoulders", equipment: "barbell" },

  // ---- Legs ----
  { slug: "back-squat", name: "Back Squat", group: "legs", equipment: "barbell", compound: true },
  { slug: "front-squat", name: "Front Squat", group: "legs", equipment: "barbell", compound: true },
  { slug: "hack-squat", name: "Hack Squat", group: "legs", equipment: "machine", compound: true },
  { slug: "leg-press", name: "Leg Press", group: "legs", equipment: "machine", compound: true },
  { slug: "bulgarian-split-squat", name: "Bulgarian Split Squat", group: "legs", equipment: "dumbbell", compound: true },
  { slug: "lunge", name: "Lunge", group: "legs", equipment: "dumbbell" },
  { slug: "goblet-squat", name: "Goblet Squat", group: "legs", equipment: "dumbbell" },
  { slug: "leg-extension", name: "Leg Extension", group: "legs", equipment: "machine" },
  { slug: "leg-curl", name: "Leg Curl", group: "legs", equipment: "machine" },
  { slug: "hip-thrust", name: "Hip Thrust", group: "legs", equipment: "barbell", compound: true },
  { slug: "calf-raise", name: "Standing Calf Raise", group: "legs", equipment: "machine" },
  { slug: "seated-calf-raise", name: "Seated Calf Raise", group: "legs", equipment: "machine" },

  // ---- Arms ----
  { slug: "barbell-curl", name: "Barbell Curl", group: "arms", equipment: "barbell" },
  { slug: "ez-bar-curl", name: "EZ-Bar Curl", group: "arms", equipment: "barbell" },
  { slug: "db-curl", name: "Dumbbell Curl", group: "arms", equipment: "dumbbell" },
  { slug: "hammer-curl", name: "Hammer Curl", group: "arms", equipment: "dumbbell" },
  { slug: "incline-db-curl", name: "Incline Dumbbell Curl", group: "arms", equipment: "dumbbell" },
  { slug: "preacher-curl", name: "Preacher Curl", group: "arms", equipment: "barbell" },
  { slug: "cable-curl", name: "Cable Curl", group: "arms", equipment: "cable" },
  { slug: "close-grip-bench", name: "Close-Grip Bench Press", group: "arms", equipment: "barbell", compound: true },
  { slug: "skull-crusher", name: "Skull Crusher", group: "arms", equipment: "barbell" },
  { slug: "tricep-pushdown", name: "Tricep Pushdown", group: "arms", equipment: "cable" },
  { slug: "overhead-tricep-extension", name: "Overhead Tricep Extension", group: "arms", equipment: "dumbbell" },
  { slug: "tricep-dip", name: "Tricep Dip", group: "arms", equipment: "bodyweight" },
  { slug: "wrist-curl", name: "Wrist Curl", group: "arms", equipment: "dumbbell" },

  // ---- Core ----
  { slug: "plank", name: "Plank", group: "core", equipment: "bodyweight" },
  { slug: "hanging-leg-raise", name: "Hanging Leg Raise", group: "core", equipment: "bodyweight" },
  { slug: "cable-crunch", name: "Cable Crunch", group: "core", equipment: "cable" },
  { slug: "crunch", name: "Crunch", group: "core", equipment: "bodyweight" },
  { slug: "russian-twist", name: "Russian Twist", group: "core", equipment: "bodyweight" },
  { slug: "ab-wheel-rollout", name: "Ab Wheel Rollout", group: "core", equipment: "bodyweight" },
  { slug: "side-plank", name: "Side Plank", group: "core", equipment: "bodyweight" },

  // ---- Full body ----
  { slug: "clean-and-press", name: "Clean and Press", group: "full_body", equipment: "barbell", compound: true },
  { slug: "power-clean", name: "Power Clean", group: "full_body", equipment: "barbell", compound: true },
  { slug: "kettlebell-swing", name: "Kettlebell Swing", group: "full_body", equipment: "kettlebell" },
  { slug: "farmers-walk", name: "Farmer's Walk", group: "full_body", equipment: "dumbbell" },
  { slug: "burpee", name: "Burpee", group: "full_body", equipment: "bodyweight" },
];

/** Slug → exercise, for resolving a logged set back to catalog metadata. */
export const EXERCISE_BY_SLUG: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((e) => [e.slug, e])
);

/**
 * The picker's list: curated catalog plus your own additions, deduped by slug
 * with the catalog winning, sorted by name. Pass the rows from
 * `GET /gym/exercises/custom`.
 */
export function allExercises(
  custom: { slug: string; name: string; muscle_group: string | null; equipment: string | null }[] = []
): Exercise[] {
  const merged = new Map(EXERCISES.map((e) => [e.slug, e]));
  for (const c of custom) {
    if (merged.has(c.slug)) continue;
    merged.set(c.slug, {
      slug: c.slug,
      name: c.name,
      group: (c.muscle_group as MuscleGroup) ?? "full_body",
      equipment: (c.equipment as Equipment) ?? "bodyweight",
    });
  }
  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Display name for a logged slug, falling back to the name stored on the row
 *  — a custom exercise deleted from the picker still has history to render. */
export function exerciseName(slug: string, fallback: string): string {
  return EXERCISE_BY_SLUG[slug]?.name ?? fallback;
}

// ---- Starter routines ----

/**
 * Templates for the "build a routine" screen. These are only a seed: cloning
 * one copies its days and exercises into your own editable routine, and
 * nothing links back here afterwards. Edit these freely — changing a template
 * never touches a routine already created from it.
 */
export interface StarterExercise {
  slug: string;
  sets: number;
  repsMin: number;
  repsMax?: number;
}

export interface StarterRoutine {
  key: string;
  name: string;
  blurb: string;
  days: { name: string; exercises: StarterExercise[] }[];
}

export const STARTER_ROUTINES: StarterRoutine[] = [
  {
    key: "ppl",
    name: "Push / Pull / Legs",
    blurb: "Three days, rotating. The default for most people training 3–6× a week.",
    days: [
      {
        name: "Push",
        exercises: [
          { slug: "bench-press", sets: 4, repsMin: 6, repsMax: 8 },
          { slug: "overhead-press", sets: 3, repsMin: 8, repsMax: 10 },
          { slug: "incline-db-press", sets: 3, repsMin: 8, repsMax: 12 },
          { slug: "lateral-raise", sets: 3, repsMin: 12, repsMax: 15 },
          { slug: "tricep-pushdown", sets: 3, repsMin: 10, repsMax: 15 },
        ],
      },
      {
        name: "Pull",
        exercises: [
          { slug: "deadlift", sets: 3, repsMin: 5 },
          { slug: "pull-up", sets: 3, repsMin: 6, repsMax: 10 },
          { slug: "barbell-row", sets: 3, repsMin: 8, repsMax: 10 },
          { slug: "seated-cable-row", sets: 3, repsMin: 10, repsMax: 12 },
          { slug: "db-curl", sets: 3, repsMin: 10, repsMax: 12 },
        ],
      },
      {
        name: "Legs",
        exercises: [
          { slug: "back-squat", sets: 4, repsMin: 6, repsMax: 8 },
          { slug: "romanian-deadlift", sets: 3, repsMin: 8, repsMax: 10 },
          { slug: "leg-press", sets: 3, repsMin: 10, repsMax: 12 },
          { slug: "leg-curl", sets: 3, repsMin: 10, repsMax: 15 },
          { slug: "calf-raise", sets: 4, repsMin: 12, repsMax: 15 },
        ],
      },
    ],
  },
  {
    key: "upper-lower",
    name: "Upper / Lower",
    blurb: "Two days, rotating. Good for 4× a week with more recovery per muscle.",
    days: [
      {
        name: "Upper",
        exercises: [
          { slug: "bench-press", sets: 4, repsMin: 6, repsMax: 8 },
          { slug: "barbell-row", sets: 4, repsMin: 6, repsMax: 8 },
          { slug: "overhead-press", sets: 3, repsMin: 8, repsMax: 10 },
          { slug: "lat-pulldown", sets: 3, repsMin: 10, repsMax: 12 },
          { slug: "db-curl", sets: 3, repsMin: 10, repsMax: 12 },
          { slug: "tricep-pushdown", sets: 3, repsMin: 10, repsMax: 12 },
        ],
      },
      {
        name: "Lower",
        exercises: [
          { slug: "back-squat", sets: 4, repsMin: 6, repsMax: 8 },
          { slug: "romanian-deadlift", sets: 3, repsMin: 8, repsMax: 10 },
          { slug: "bulgarian-split-squat", sets: 3, repsMin: 10, repsMax: 12 },
          { slug: "leg-curl", sets: 3, repsMin: 10, repsMax: 15 },
          { slug: "calf-raise", sets: 4, repsMin: 12, repsMax: 15 },
          { slug: "hanging-leg-raise", sets: 3, repsMin: 10, repsMax: 15 },
        ],
      },
    ],
  },
  {
    key: "full-body",
    name: "Full Body",
    blurb: "One day, repeated. Simplest to run when you train 2–3× a week.",
    days: [
      {
        name: "Full Body",
        exercises: [
          { slug: "back-squat", sets: 3, repsMin: 5 },
          { slug: "bench-press", sets: 3, repsMin: 5 },
          { slug: "barbell-row", sets: 3, repsMin: 6, repsMax: 8 },
          { slug: "overhead-press", sets: 3, repsMin: 8, repsMax: 10 },
          { slug: "plank", sets: 3, repsMin: 1 },
        ],
      },
    ],
  },
];
