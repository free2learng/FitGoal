import { FitnessVideo, VideoCategory } from "@/lib/types";

export type OpenFitnessVideoSource = {
  id: string;
  category: VideoCategory;
  bodyPart: string;
  fileName: string;
  videoUrl: string;
  title: string;
  author: string;
  license: string;
  sourcePage: string;
};

export const openFitnessVideoSources: OpenFitnessVideoSource[] = [
  {
    id: "squat-demo",
    category: "Legs",
    bodyPart: "Legs",
    fileName: "Squat - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/5/5c/Squat_-_exercise_demonstration_video.webm",
    title: "Weighted squat demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Squat_-_exercise_demonstration_video.webm"
  },
  {
    id: "bench-press-demo",
    category: "Chest",
    bodyPart: "Chest",
    fileName: "Bench press - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/d/df/Bench_press_-_exercise_demonstration_video.webm",
    title: "Bench press demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Bench_press_-_exercise_demonstration_video.webm"
  },
  {
    id: "bent-over-row-demo",
    category: "Back",
    bodyPart: "Back",
    fileName: "Bent-over row - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/b/b2/Bent-over_row_-_exercise_demonstration_video.webm",
    title: "Bent-over row demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Bent-over_row_-_exercise_demonstration_video.webm"
  },
  {
    id: "deadlift-demo",
    category: "Back",
    bodyPart: "Back and hamstrings",
    fileName: "Deadlift - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/6/62/Deadlift_-_exercise_demonstration_video.webm",
    title: "Deadlift demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Deadlift_-_exercise_demonstration_video.webm"
  },
  {
    id: "pull-up-demo",
    category: "Back",
    bodyPart: "Back and arms",
    fileName: "Pull-ups - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/1/15/Pull-ups_-_exercise_demonstration_video.webm",
    title: "Pull-up demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Pull-ups_-_exercise_demonstration_video.webm"
  },
  {
    id: "shoulder-press-demo",
    category: "Shoulders",
    bodyPart: "Shoulders",
    fileName: "Shoulder press - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/6/69/Shoulder_press_-_exercise_demonstration_video.webm",
    title: "Shoulder press demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Shoulder_press_-_exercise_demonstration_video.webm"
  },
  {
    id: "incline-press-demo",
    category: "Chest",
    bodyPart: "Upper chest",
    fileName: "Incline press - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/8/80/Incline_press_-_exercise_demonstration_video.webm",
    title: "Incline press demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Incline_press_-_exercise_demonstration_video.webm"
  },
  {
    id: "leg-raise-demo",
    category: "Abs / core",
    bodyPart: "Core",
    fileName: "Leg raises - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/b/bf/Leg_raises_-_exercise_demonstration_video.webm",
    title: "Leg raise demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Leg_raises_-_exercise_demonstration_video.webm"
  },
  {
    id: "hanging-crunch-demo",
    category: "Abs / core",
    bodyPart: "Core",
    fileName: "Hanging crunches - exercise demonstration video.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/5/5e/Hanging_crunches_-_exercise_demonstration_video.webm",
    title: "Hanging crunch demonstration",
    author: "FitnessScape",
    license: "CC BY 3.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Hanging_crunches_-_exercise_demonstration_video.webm"
  },
  {
    id: "single-leg-squat-demo",
    category: "Legs",
    bodyPart: "Legs and balance",
    fileName: "Basic single leg squat.webm",
    videoUrl: "https://upload.wikimedia.org/wikipedia/commons/1/16/Basic_single_leg_squat.webm",
    title: "Single-leg squat demonstration",
    author: "RickyBennison",
    license: "CC BY-SA 4.0",
    sourcePage: "https://commons.wikimedia.org/wiki/File:Basic_single_leg_squat.webm"
  }
];

// Real, correctly labelled clips with the attribution their Creative Commons licences require.
export const openSourceVideos: FitnessVideo[] = openFitnessVideoSources.map((source) => ({
  id: `open-${source.id}`,
  title: source.title,
  category: source.category,
  bodyPart: source.bodyPart,
  difficulty: "intermediate",
  durationSeconds: 0,
  thumbnailUrl: "",
  videoUrl: source.videoUrl,
  coachName: source.author,
  creditText: `Video by ${source.author}, ${source.license}, via Wikimedia Commons`,
  sourceUrl: source.sourcePage,
  tags: ["exercise demo", source.category.toLowerCase()],
  targetMuscles: [],
  coachTips: [],
  safetyNotes: [],
  likeCount: 0
}));
