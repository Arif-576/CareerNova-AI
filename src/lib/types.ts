export type CareerProfile = { name: string; country: string; education: string; currentRole: string; experience: string; dreamCareer: string; skills: string[]; interests: string[]; weeklyHours: number };
export type CareerMatch = { title: string; score: number; salary: string; difficulty: "Foundational" | "Intermediate" | "Advanced"; skills: string[]; description: string };
export type RoadmapTask = { title: string; description: string; week: number; status: "todo" | "doing" | "done" };
