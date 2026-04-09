export type DateRange = {
  start: Date | null;
  end: Date | null;
};

export type NoteEntry = {
  id: string;
  content: string;
  createdAt: string;
};

export type NotesStore = Record<string, string>;

export type Holiday = {
  name: string;
  type: 'national' | 'regional' | 'international';
};

export type MonthTheme = {
  primary: string;
  primaryDark: string;
  accent: string;
  bgLight: string;
  gradient: string;
  imageUrl: string;
  imageAlt: string;
};
