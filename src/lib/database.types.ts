export interface Database {
  public: {
    Tables: {
      user_progress: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          module_id: string;
          completed: boolean;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          module_id: string;
          completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          module_id?: string;
          completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      highlights: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          module_id: string;
          selected_text: string;
          start_offset: number;
          end_offset: number;
          color: string;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          module_id: string;
          selected_text: string;
          start_offset: number;
          end_offset: number;
          color?: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          module_id?: string;
          selected_text?: string;
          start_offset?: number;
          end_offset?: number;
          color?: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      notes: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          module_id: string;
          content: string;
          highlight_id: string | null;
          section_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          module_id: string;
          content: string;
          highlight_id?: string | null;
          section_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          module_id?: string;
          content?: string;
          highlight_id?: string | null;
          section_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      bookmarks: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          module_id: string;
          title: string;
          section_id: string | null;
          scroll_position: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          module_id: string;
          title: string;
          section_id?: string | null;
          scroll_position?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          module_id?: string;
          title?: string;
          section_id?: string | null;
          scroll_position?: number | null;
          created_at?: string;
        };
      };
      srs_decks: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          name?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      srs_cards: {
        Row: {
          id: string;
          deck_id: string;
          front: string;
          back: string;
          module_id: string | null;
          ease: number;
          interval: number;
          repetitions: number;
          due_date: string;
          lapses: number;
          stability: number;
          difficulty: number;
          starred: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          deck_id: string;
          front: string;
          back: string;
          module_id?: string | null;
          ease?: number;
          interval?: number;
          repetitions?: number;
          due_date?: string;
          lapses?: number;
          stability?: number;
          difficulty?: number;
          starred?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          deck_id?: string;
          front?: string;
          back?: string;
          module_id?: string | null;
          ease?: number;
          interval?: number;
          repetitions?: number;
          due_date?: string;
          lapses?: number;
          stability?: number;
          difficulty?: number;
          starred?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      study_sessions: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          module_id: string | null;
          duration_seconds: number;
          session_type: 'reading' | 'quiz' | 'review';
          score: number | null;
          total: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          module_id?: string | null;
          duration_seconds: number;
          session_type: 'reading' | 'quiz' | 'review';
          score?: number | null;
          total?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          module_id?: string | null;
          duration_seconds?: number;
          session_type?: 'reading' | 'quiz' | 'review';
          score?: number | null;
          total?: number | null;
          created_at?: string;
        };
      };
      user_cards: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          module_id: string | null;
          front: string;
          back: string;
          ease: number;
          interval: number;
          repetitions: number;
          due_date: string;
          lapses: number;
          starred: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          module_id?: string | null;
          front: string;
          back: string;
          ease?: number;
          interval?: number;
          repetitions?: number;
          due_date?: string;
          lapses?: number;
          starred?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          course_id?: string;
          module_id?: string | null;
          front?: string;
          back?: string;
          ease?: number;
          interval?: number;
          repetitions?: number;
          due_date?: string;
          lapses?: number;
          starred?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
