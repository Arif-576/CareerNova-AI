import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 118);
  if (cleaned.length >= 2) return cleaned;
  return `id-${cleaned || "item"}`;
}

export interface CloudRoadmapCompletion {
  userId: string;
  taskKey: string;
  rawTaskKey?: string;
  level: number;
  xpAwarded: number;
  taskTitle: string;
}

export interface CloudCourseCompletion {
  userId: string;
  courseId: string;
  title: string;
  provider: string;
  xpAwarded: number;
}

export async function saveRoadmapCompletionToCloud(
  userId: string,
  input: { taskKey: string; level: number; xpAwarded: number; taskTitle: string },
): Promise<{ saved: boolean; alreadyCompleted: boolean; safeTaskKey: string }> {
  const safeTaskKey = sanitizeFirestoreId(input.taskKey);
  const path = `users/${userId}/roadmapProgress/${safeTaskKey}`;
  const ref = doc(db, "users", userId, "roadmapProgress", safeTaskKey);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return { saved: false, alreadyCompleted: true, safeTaskKey };
    }
    const boundedLevel = Math.min(5, Math.max(1, Math.round(input.level)));
    const boundedXp = Math.min(500, Math.max(0, Math.round(input.xpAwarded)));
    const boundedTitle = input.taskTitle.trim().slice(0, 200) || "Completed task";
    await setDoc(ref, {
      userId,
      taskKey: safeTaskKey,
      level: boundedLevel,
      xpAwarded: boundedXp,
      taskTitle: boundedTitle,
      createdAt: serverTimestamp(),
    });
    return { saved: true, alreadyCompleted: false, safeTaskKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadRoadmapCompletionsFromCloud(
  userId: string,
): Promise<CloudRoadmapCompletion[]> {
  const path = `users/${userId}/roadmapProgress`;
  try {
    const q = query(collection(db, "users", userId, "roadmapProgress"), where("userId", "==", userId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudRoadmapCompletion);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourseCompletionToCloud(
  userId: string,
  input: { courseId: string; title: string; provider: string; xpAwarded?: number },
): Promise<{ saved: boolean; alreadyCompleted: boolean; safeCourseId: string }> {
  const safeCourseId = sanitizeFirestoreId(input.courseId);
  const path = `users/${userId}/courseCompletions/${safeCourseId}`;
  const ref = doc(db, "users", userId, "courseCompletions", safeCourseId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return { saved: false, alreadyCompleted: true, safeCourseId };
    }
    await setDoc(ref, {
      userId,
      courseId: safeCourseId,
      title: input.title.trim().slice(0, 200),
      provider: (input.provider.trim() || "CareerNova").slice(0, 120),
      xpAwarded: Math.min(100, Math.max(0, Math.round(input.xpAwarded ?? 100))),
      createdAt: serverTimestamp(),
    });
    return { saved: true, alreadyCompleted: false, safeCourseId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCourseCompletionsFromCloud(
  userId: string,
): Promise<CloudCourseCompletion[]> {
  const path = `users/${userId}/courseCompletions`;
  try {
    const q = query(collection(db, "users", userId, "courseCompletions"), where("userId", "==", userId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudCourseCompletion);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGoalToCloud(
  userId: string,
  input: {
    title: string;
    category?: "Get a job" | "Career switch" | "Promotion" | "Start a company" | "Other";
    progress?: number;
  },
): Promise<{ goalId: string }> {
  const goalId = sanitizeFirestoreId(`goal-${input.title.slice(0, 64)}`);
  const path = `users/${userId}/goals/${goalId}`;
  const ref = doc(db, "users", userId, "goals", goalId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return { goalId };
    }
    await setDoc(ref, {
      userId,
      title: input.title.trim().slice(0, 200),
      category: input.category || "Get a job",
      progress: Math.min(100, Math.max(0, Math.round(input.progress ?? 0))),
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { goalId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAllUserCloudData(userId: string): Promise<void> {
  const subcollections = [
    "roadmapProgress",
    "courseCompletions",
    "goals",
    "memories",
    "applications",
  ] as const;

  for (const sub of subcollections) {
    const path = `users/${userId}/${sub}`;
    try {
      const q = query(collection(db, "users", userId, sub), where("userId", "==", userId), limit(100));
      const snap = await getDocs(q);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  try {
    await deleteDoc(doc(db, "users", userId, "preferences", "settings"));
    await deleteDoc(doc(db, "users", userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}`);
  }
}
