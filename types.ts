// types.ts

export interface Assignment {
  title: string;
  // Based on Canvas, common types are assignment, discussion, quiz, page.
  type: 'assignment' | 'discussion' | 'quiz' | 'page';
  points?: number;
  // A string representation of the due date, e.g., "YYYY-MM-DD"
  dueDate?: string;
  // The name of the attached file, if any
  fileName?: string;
  // The actual file object, for client-side use
  file?: File;
}

export interface Module {
  title: string;
  items: Assignment[];
}

export interface CoursePlan {
  modules: Module[];
}