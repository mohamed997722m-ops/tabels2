
export type SessionType = 'محاضرة' | 'سكشن';
export type GenderType = 'ذكر' | 'أنثى';

export interface UserProfile {
  name: string;
  age: string;
  studyYear: string;
  department: string;
  gender: GenderType;
  specialization?: string; // التخصص الفرعي
  customAppName: string;
  isSetupComplete: boolean;
}

export interface ScheduleItem {
  id: string;
  subjectName: string;
  type: SessionType;
  location: string;
  dayOfWeek: number; // 0 (الأحد) إلى 6 (السبت)
  startTime: string; // صيغة HH:mm
  attended: boolean;
  recorded: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  isCompleted: boolean;
}

export const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const STUDY_YEARS = ['تمهيدي', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'خريج'];
export const DEPARTMENTS = ['هندسة', 'طب', 'صيدلة', 'حاسبات', 'تجارة', 'حقوق', 'آداب', 'علوم', 'تربية', 'إعلام', 'أخرى'];

// خريطة التخصصات الفرعية لكل قسم
export const DEPARTMENT_SPECIALIZATIONS: Record<string, string[]> = {
  'حاسبات': ['AI (ذكاء اصطناعي)', 'نظم معلومات (IS)', 'علوم حاسب (CS)', 'هندسة برمجيات', 'أمن سيبراني', 'عام'],
  'هندسة': ['اتصالات وإلكترونيات', 'حاسبات وتحكم', 'ميكانيكا', 'كهرباء', 'عمارة', 'مدني', 'طبية'],
  'تجارة': ['محاسبة', 'إدارة أعمال', 'اقتصاد', 'علوم سياسية', 'نظم معلومات'],
  'علوم': ['رياضيات', 'فيزياء', 'كيمياء', 'جيولوجيا', 'بيولوجي'],
  'طب': ['بشري', 'أسنان', 'تمريض', 'علاج طبيعي']
};
