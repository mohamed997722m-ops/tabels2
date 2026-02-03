
import React, { useState, useEffect, useMemo } from 'react';
import { ScheduleItem, TaskItem, SessionType, GenderType, DAYS_AR, UserProfile, STUDY_YEARS, DEPARTMENTS, DEPARTMENT_SPECIALIZATIONS } from './types';
import NotificationToast from './components/NotificationToast';

// دالة لتوليد أصوات تنبيه برمجياً لضمان العمل أوفلاين بدون ملفات MP3 خارجية
const playTone = (freqs: number[], duration: number, type: OscillatorType = 'sine', volume = 0.1) => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    let startTime = ctx.currentTime;
    
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime + (i * 0.1));
      gain.gain.setValueAtTime(volume, startTime + (i * 0.1));
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + (i * 0.1) + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime + (i * 0.1));
      osc.stop(startTime + (i * 0.1) + duration);
    });
  } catch (e) {
    console.error("Audio Synthesis error", e);
  }
};

const SOUNDS = {
  success: () => playTone([523.25, 659.25, 783.99], 0.5, 'sine', 0.1), // نغمة نجاح صاعدة
  click: () => playTone([880], 0.1, 'sine', 0.05), // نغمة ضغطة خفيفة
  delete: () => playTone([300, 200], 0.3, 'sawtooth', 0.05), // نغمة حذف هابطة
  pop: () => playTone([600], 0.1, 'sine', 0.1), // نغمة فرقعة
  reminder: () => playTone([440, 880, 440, 880], 0.8, 'square', 0.05) // نغمة تنبيه قوية
};

// أيقونات SVG مدمجة لضمان العمل بدون FontAwesome أوفلاين
const Icons = {
  Route: () => <svg className="w-full h-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18" /></svg>,
  Calendar: () => <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>,
  Task: () => <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>,
  Medal: () => <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"></path><circle cx="12" cy="8" r="7"></circle></svg>,
  Plus: () => <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>,
  Globe: () => <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>,
  VolumeUp: () => <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>,
  VolumeMute: () => <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>,
  Male: () => <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="10" cy="14" r="5"></circle><path d="M14 10l7-7"></path><path d="M21 3h-6"></path><path d="M21 3v6"></path></svg>,
  Female: () => <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="9" r="6"></circle><path d="M12 15v7"></path><path d="M9 19h6"></path></svg>
};

const App: React.FC = () => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('uni_user_profile');
    return saved ? JSON.parse(saved) : null;
  });

  const [setupStep, setSetupStep] = useState(1);
  const [setupData, setSetupData] = useState<Partial<UserProfile>>({
    name: '', age: '', studyYear: STUDY_YEARS[1], department: DEPARTMENTS[3], gender: 'ذكر', specialization: 'عام', customAppName: 'مسار', isSetupComplete: false
  });

  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => {
    const saved = localStorage.getItem('uni_schedule');
    return saved ? JSON.parse(saved) : [];
  });
  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    const saved = localStorage.getItem('uni_tasks');
    return saved ? JSON.parse(saved) : [];
  });
  const [isSilent, setIsSilent] = useState<boolean>(() => {
    return localStorage.getItem('uni_silent') === 'true';
  });
  
  const [activeTab, setActiveTab] = useState<'schedule' | 'tasks' | 'stats'>('schedule');
  const [notification, setNotification] = useState<{ message: string; type: 'info' | 'reminder' } | null>(null);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [modalType, setModalType] = useState<'session' | 'task'>('session');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<ScheduleItem & TaskItem>>({
    type: 'محاضرة', dayOfWeek: 0, attended: false, recorded: false, dueDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => localStorage.setItem('uni_schedule', JSON.stringify(schedule)), [schedule]);
  useEffect(() => localStorage.setItem('uni_tasks', JSON.stringify(tasks)), [tasks]);
  useEffect(() => localStorage.setItem('uni_silent', String(isSilent)), [isSilent]);
  useEffect(() => {
    if (userProfile) localStorage.setItem('uni_user_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  const triggerNotification = (title: string, body: string, type: 'info' | 'reminder' = 'reminder') => {
    setNotification({ message: body, type });
    if (Notification.permission === "granted" && type === 'reminder') {
      new Notification(title, { body });
    }
  };

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      const s = now.getSeconds();
      const day = now.getDay();

      if (s !== 0) return;

      if (h === 21 && m === 0) {
        const tomorrow = (day + 1) % 7;
        const count = schedule.filter(s => s.dayOfWeek === tomorrow).length;
        if (count > 0) triggerNotification("مسار - بكرة في عظمة!", `يا ${userProfile?.name}، عندك بكرة ${count} جلسات.`);
      }

      schedule.forEach(s => {
        if (s.dayOfWeek === day) {
          const [sh, sm] = s.startTime.split(':').map(Number);
          const diff = (sh * 60 + sm) - (h * 60 + m);
          if (diff === 10) triggerNotification(`فاضل 10 دقايق!`, `جاهز لـ ${s.subjectName}؟`);
        }
      });
    };
    const inv = setInterval(check, 1000);
    return () => clearInterval(inv);
  }, [schedule, userProfile]);

  const toggleSilentMode = () => {
    const nextSilent = !isSilent;
    setIsSilent(nextSilent);
    if (nextSilent) {
      triggerNotification("تنبيه", "يا جدع عيب!", "info");
    } else {
      SOUNDS.click();
    }
  };

  const completeSetup = () => {
    if (setupData.name) {
      const finalProfile = { ...setupData, isSetupComplete: true } as UserProfile;
      setUserProfile(finalProfile);
      SOUNDS.success();
      if ("Notification" in window) Notification.requestPermission();
    }
  };

  const openAddModal = (type: 'session' | 'task', item?: ScheduleItem | TaskItem) => {
    setModalType(type);
    if (item) {
      setEditingId(item.id);
      setFormData(item);
    } else {
      setEditingId(null);
      setFormData(type === 'session' 
        ? { type: 'محاضرة', dayOfWeek: 0, attended: false, recorded: false, subjectName: '', startTime: '08:00', location: '' }
        : { title: '', dueDate: new Date().toISOString().split('T')[0], isCompleted: false }
      );
    }
    setShowAddModal(true);
    SOUNDS.click();
  };

  const handleSave = () => {
    if (modalType === 'session') {
      if (formData.subjectName && formData.startTime) {
        if (editingId) setSchedule(prev => prev.map(s => s.id === editingId ? { ...formData } as ScheduleItem : s));
        else setSchedule([...schedule, { ...formData, id: Date.now().toString() } as ScheduleItem]);
        SOUNDS.success();
        setShowAddModal(false);
      }
    } else {
      if (formData.title) {
        if (editingId) setTasks(prev => prev.map(t => t.id === editingId ? { ...formData } as TaskItem : t));
        else setTasks([...tasks, { ...formData, id: Date.now().toString(), isCompleted: false } as TaskItem]);
        SOUNDS.success();
        setShowAddModal(false);
      }
    }
  };

  const deleteItem = (id: string, type: 's' | 't') => {
    if (confirm('تأكيد الحذف؟')) {
      SOUNDS.delete();
      if (type === 's') setSchedule(schedule.filter(s => s.id !== id));
      else setTasks(tasks.filter(t => t.id !== id));
    }
  };

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id === id) {
        if (!t.isCompleted) SOUNDS.pop();
        return { ...t, isCompleted: !t.isCompleted };
      }
      return t;
    }));
  };

  const toggleProp = (id: string, prop: 'attended' | 'recorded') => {
    setSchedule(prev => prev.map(s => {
      if (s.id === id) {
        SOUNDS.click();
        return { ...s, [prop]: !s[prop] };
      }
      return s;
    }));
  };

  const stats = useMemo(() => ({
    total: schedule.length,
    attended: schedule.filter(s => s.attended).length,
    tasksDone: tasks.filter(t => t.isCompleted).length,
  }), [schedule, tasks]);

  const groupedSchedule = useMemo(() => {
    const active: ScheduleItem[] = [];
    const completed: ScheduleItem[] = [];
    schedule.forEach(s => {
      if (s.attended && s.recorded) completed.push(s);
      else active.push(s);
    });
    return { active, completed };
  }, [schedule]);

  const formatTimeDisplay = (timeStr?: string) => {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':').map(Number);
    const suffix = h >= 12 ? 'م' : 'ص';
    const displayH = h % 12 || 12;
    return `${displayH}:${m.toString().padStart(2, '0')} ${suffix}`;
  };

  if (!userProfile?.isSetupComplete) {
    const availableSpecs = setupData.department ? DEPARTMENT_SPECIALIZATIONS[setupData.department] : [];

    return (
      <div className="min-h-screen bg-indigo-700 flex items-center justify-center p-6 text-white text-center" dir="rtl">
        <div className="max-w-md w-full space-y-12 animate-in fade-in zoom-in duration-700">
          {setupStep === 1 && (
            <div className="space-y-8">
              <div className="w-24 h-24 bg-white rounded-[32px] mx-auto flex items-center justify-center text-indigo-700 p-4 shadow-2xl animate-float">
                <Icons.Route />
              </div>
              <div>
                <h1 className="text-5xl font-black tracking-tighter mb-2">مسار</h1>
                <p className="text-indigo-200 text-lg font-bold">تطبيق أوفلاين 100%</p>
              </div>
              <p className="text-indigo-100/80 leading-relaxed">أهلاً بك في تطبيقك الدراسي الجديد. يعمل بالكامل بدون إنترنت للحفاظ على خصوصيتك وتركيزك.</p>
              <button 
                onClick={() => { setSetupStep(2); SOUNDS.click(); }}
                className="w-full bg-white text-indigo-700 font-black py-5 rounded-[28px] shadow-xl hover:scale-105 active:scale-95 transition-all text-xl"
              >
                لنتعرف عليك
              </button>
            </div>
          )}

          {setupStep === 2 && (
            <div className="space-y-6">
              <h2 className="text-3xl font-black mb-6">من أنت يا بطل؟</h2>
              <div className="space-y-5 text-right">
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-indigo-200 uppercase mr-3">الاسم بالكامل</label>
                  <input type="text" placeholder="اسمك الكريم" className="w-full bg-indigo-600/50 border-2 border-indigo-400 rounded-3xl p-5 text-white placeholder-indigo-300 focus:bg-white focus:text-indigo-700 focus:border-white transition-all outline-none font-black" value={setupData.name} onChange={e => setSetupData({...setupData, name: e.target.value})} />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-indigo-200 uppercase mr-3">العمر</label>
                    <input type="number" placeholder="عمرك" className="w-full bg-indigo-600/50 border-2 border-indigo-400 rounded-3xl p-5 text-white placeholder-indigo-300 focus:bg-white focus:text-indigo-700 focus:border-white transition-all outline-none font-black" value={setupData.age} onChange={e => setSetupData({...setupData, age: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-indigo-200 uppercase mr-3">السنة الدراسية</label>
                    <select className="w-full bg-indigo-600/50 border-2 border-indigo-400 rounded-3xl p-5 text-white focus:bg-white focus:text-indigo-700 transition-all outline-none font-black cursor-pointer appearance-none text-center" value={setupData.studyYear} onChange={e => setSetupData({...setupData, studyYear: e.target.value})}>
                      {STUDY_YEARS.map(y => <option key={y} value={y} className="text-slate-900">{y}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-indigo-200 uppercase mr-3">النوع</label>
                    <div className="flex bg-indigo-600/50 p-2 rounded-3xl border-2 border-indigo-400 gap-2">
                      {(['ذكر', 'أنثى'] as GenderType[]).map(g => (
                        <button
                          key={g}
                          onClick={() => { setSetupData({...setupData, gender: g}); SOUNDS.click(); }}
                          className={`flex-1 py-4 rounded-2xl font-black transition-all flex items-center justify-center gap-2 ${setupData.gender === g ? 'bg-white text-indigo-700 shadow-lg' : 'text-indigo-200 hover:text-white'}`}
                        >
                          {g === 'ذكر' ? <Icons.Male /> : <Icons.Female />}
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-indigo-200 uppercase mr-3">القسم الأساسي</label>
                    <select className="w-full bg-indigo-600/50 border-2 border-indigo-400 rounded-3xl p-5 text-white focus:bg-white focus:text-indigo-700 transition-all outline-none font-black cursor-pointer appearance-none text-center" value={setupData.department} onChange={e => {
                      const dept = e.target.value;
                      const specs = DEPARTMENT_SPECIALIZATIONS[dept] || [];
                      setSetupData({...setupData, department: dept, specialization: specs.length > 0 ? specs[0] : 'عام'});
                    }}>
                      {DEPARTMENTS.map(d => <option key={d} value={d} className="text-slate-900">{d}</option>)}
                    </select>
                  </div>

                  {availableSpecs.length > 0 && (
                    <div className="space-y-2 animate-in slide-in-from-top duration-500">
                      <label className="text-[11px] font-black text-indigo-200 uppercase mr-3">التخصص الفرعي / النظم</label>
                      <div className="grid grid-cols-2 gap-2">
                        {availableSpecs.map(s => (
                          <button
                            key={s}
                            onClick={() => setSetupData({...setupData, specialization: s})}
                            className={`p-4 rounded-2xl border-2 font-black text-xs transition-all ${setupData.specialization === s ? 'bg-white text-indigo-700 border-white' : 'bg-indigo-600/30 border-indigo-400 text-indigo-100 hover:bg-indigo-500/50'}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <button 
                disabled={!setupData.name}
                onClick={() => { setSetupStep(3); SOUNDS.click(); }}
                className="w-full bg-white text-indigo-700 font-black py-5 rounded-[28px] shadow-xl hover:scale-105 active:scale-95 disabled:opacity-50 transition-all text-xl mt-4"
              >
                التالي
              </button>
            </div>
          )}

          {setupStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-3xl font-black mb-4">اسم البرنامج</h2>
              <input type="text" placeholder="مثلاً: منظمي، مستقبلي، ZNU" className="w-full bg-indigo-600/50 border-2 border-indigo-400 rounded-3xl p-6 text-white placeholder-indigo-300 focus:bg-white focus:text-indigo-700 focus:border-white transition-all outline-none font-black text-center" value={setupData.customAppName} onChange={e => setSetupData({...setupData, customAppName: e.target.value})} />
              <div className="flex gap-4">
                <button 
                  onClick={completeSetup}
                  className="flex-[2] bg-white text-indigo-700 font-black py-5 rounded-[28px] shadow-xl hover:scale-105 active:scale-95 transition-all text-xl"
                >
                  حفظ وانطلاق
                </button>
                <button 
                  onClick={() => { setSetupData({...setupData, customAppName: 'مسار'}); completeSetup(); }}
                  className="flex-1 bg-indigo-600 text-white font-bold py-5 rounded-[28px] border-2 border-indigo-400 hover:bg-indigo-500 transition-all"
                >
                  تخطي
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-right" dir="rtl">
      {/* Header */}
      <header className="bg-indigo-700 text-white pt-10 pb-12 px-6 rounded-b-[60px] shadow-2xl relative overflow-hidden">
        <div className="max-w-4xl mx-auto flex justify-between items-center relative z-10">
          <div>
            <h1 className="text-4xl font-black tracking-tighter">{userProfile.customAppName}</h1>
            <p className="text-indigo-200 text-xs font-bold mt-1 tracking-widest uppercase opacity-80">خطتك مسؤليتك (أوفلاين)</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => { setShowLangModal(true); SOUNDS.click(); }}
              className="w-14 h-14 rounded-3xl flex items-center justify-center transition-all shadow-lg bg-white/20 hover:bg-white/30"
            >
              <Icons.Globe />
            </button>
            <button 
              onClick={toggleSilentMode}
              className={`w-14 h-14 rounded-3xl flex items-center justify-center transition-all shadow-lg ${isSilent ? 'bg-red-500' : 'bg-white/20 hover:bg-white/30'}`}
            >
              {isSilent ? <Icons.VolumeMute /> : <Icons.VolumeUp />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 -mt-6">
        {/* Navigation Tabs */}
        <div className="flex bg-white p-2 rounded-[30px] mb-8 shadow-xl shadow-slate-200/50 border border-slate-100">
          {(['schedule', 'tasks', 'stats'] as const).map(t => (
            <button
              key={t}
              onClick={() => { setActiveTab(t); SOUNDS.click(); }}
              className={`flex-1 py-4 rounded-[22px] text-sm font-black transition-all flex items-center justify-center gap-2 ${activeTab === t ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <span className="w-5 h-5">{t === 'schedule' ? <Icons.Calendar /> : t === 'tasks' ? <Icons.Task /> : <Icons.Medal />}</span>
              {t === 'schedule' ? 'الجدول' : t === 'tasks' ? 'المهام' : 'الإنجاز'}
            </button>
          ))}
        </div>

        {/* User Info Bar */}
        <div className="mb-8 px-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
                {userProfile.gender === 'ذكر' ? <Icons.Male /> : <Icons.Female />}
             </div>
             <p className="text-slate-400 font-bold text-sm">أهلاً يا <span className="text-indigo-600">{userProfile.name}</span> ✨</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-slate-100 px-3 py-1 rounded-full text-[10px] font-black text-slate-500 uppercase">
              {userProfile.department} {userProfile.specialization && userProfile.specialization !== 'عام' ? `(${userProfile.specialization})` : ''}
            </span>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'schedule' && (
          <div className="space-y-8 animate-in slide-in-from-bottom duration-500">
            {DAYS_AR.map((day, idx) => {
              const daySessions = groupedSchedule.active.filter(s => s.dayOfWeek === idx).sort((a,b) => a.startTime.localeCompare(b.startTime));
              if (daySessions.length === 0) return null;
              return (
                <div key={day} className="space-y-5">
                  <h3 className="font-black text-slate-800 flex items-center gap-4 mr-4">
                    <span className="w-3 h-7 bg-indigo-500 rounded-full"></span>
                    {day}
                  </h3>
                  {daySessions.map(s => (
                    <div key={s.id} className="bg-white p-7 rounded-[40px] border border-slate-100 shadow-sm transition-all hover:shadow-2xl">
                      <div className="flex justify-between items-start mb-6">
                        <div className="flex gap-5">
                          <div className={`w-16 h-16 rounded-[24px] flex items-center justify-center text-3xl ${s.type === 'محاضرة' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                            {s.type === 'محاضرة' ? '📖' : '🧪'}
                          </div>
                          <div>
                            <h4 className="font-black text-2xl text-slate-900">{s.subjectName}</h4>
                            <p className="text-[13px] font-bold text-slate-400 mt-1">{formatTimeDisplay(s.startTime)} - {s.location}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => openAddModal('session', s)} className="w-10 h-10 bg-slate-50 rounded-xl text-slate-300 hover:text-indigo-600">✎</button>
                          <button onClick={() => deleteItem(s.id, 's')} className="w-10 h-10 bg-slate-50 rounded-xl text-slate-300 hover:text-red-500">✕</button>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <button onClick={() => toggleProp(s.id, 'attended')} className={`flex-1 py-4 rounded-3xl font-black border-2 transition-all ${s.attended ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-50 text-slate-400 bg-slate-50'}`}>
                          {s.attended ? 'تم الحضور' : 'لم أحضر'}
                        </button>
                        <button onClick={() => toggleProp(s.id, 'recorded')} className={`flex-1 py-4 rounded-3xl font-black border-2 transition-all ${s.recorded ? 'bg-blue-500 border-blue-500 text-white' : 'border-slate-50 text-slate-400 bg-slate-50'}`}>
                          {s.recorded ? 'سجلتها' : 'لم أسجل'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
            {schedule.length === 0 && <div className="text-center py-32 opacity-30 font-black">ابدأ برسم مسارك الدراسي (+)</div>}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-4 animate-in slide-in-from-bottom duration-500">
            {tasks.map(t => (
              <div key={t.id} className="bg-white p-6 rounded-[35px] border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <button onClick={() => toggleTask(t.id)} className={`w-10 h-10 rounded-2xl border-2 flex items-center justify-center ${t.isCompleted ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 text-transparent'}`}>✓</button>
                  <div>
                    <p className={`font-black text-xl ${t.isCompleted ? 'line-through text-slate-300' : 'text-slate-800'}`}>{t.title}</p>
                    <p className="text-xs font-bold text-slate-400">آخر موعد: {t.dueDate}</p>
                  </div>
                </div>
                <button onClick={() => deleteItem(t.id, 't')} className="text-slate-300 hover:text-red-500">✕</button>
              </div>
            ))}
            {tasks.length === 0 && <div className="text-center py-32 opacity-30 font-black">لا يوجد مهام حالية</div>}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white p-10 rounded-[45px] text-center shadow-lg">
                <p className="text-6xl font-black text-indigo-600">{stats.total}</p>
                <p className="text-xs font-black text-slate-400 mt-2 uppercase">إجمالي المواد</p>
              </div>
              <div className="bg-white p-10 rounded-[45px] text-center shadow-lg">
                <p className="text-6xl font-black text-emerald-500">{stats.tasksDone}</p>
                <p className="text-xs font-black text-slate-400 mt-2 uppercase">مهام مكتملة</p>
              </div>
            </div>
            <div className="bg-indigo-900 p-12 rounded-[55px] text-white text-center shadow-2xl">
              <div className="w-16 h-16 bg-white/10 rounded-full mx-auto mb-6 flex items-center justify-center text-indigo-300">
                  {userProfile.gender === 'ذكر' ? <Icons.Male /> : <Icons.Female />}
              </div>
              <p className="text-3xl font-black mb-4">يا {userProfile.name}</p>
              <p className="opacity-80 font-bold mb-2">أنت في قسم {userProfile.department}</p>
              <p className="text-xs font-black opacity-50 uppercase tracking-widest">{userProfile.customAppName}</p>
            </div>
          </div>
        )}
      </main>

      {/* FAB */}
      <button 
        onClick={() => openAddModal(activeTab === 'tasks' ? 'task' : 'session')}
        className="fixed bottom-32 left-8 w-20 h-20 bg-indigo-600 text-white rounded-[32px] shadow-2xl flex items-center justify-center hover:scale-110 transition-all z-40 p-5"
      >
        <Icons.Plus />
      </button>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t p-8 flex justify-around z-40 shadow-xl">
        <button onClick={() => setActiveTab('schedule')} className={`flex flex-col items-center gap-1 ${activeTab === 'schedule' ? 'text-indigo-600' : 'text-slate-300'}`}>
          <div className="w-8 h-8"><Icons.Calendar /></div>
          <span className="text-[10px] font-black">الجدول</span>
        </button>
        <button onClick={() => setActiveTab('tasks')} className={`flex flex-col items-center gap-1 ${activeTab === 'tasks' ? 'text-indigo-600' : 'text-slate-300'}`}>
          <div className="w-8 h-8"><Icons.Task /></div>
          <span className="text-[10px] font-black">المهام</span>
        </button>
        <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center gap-1 ${activeTab === 'stats' ? 'text-indigo-600' : 'text-slate-300'}`}>
          <div className="w-8 h-8"><Icons.Medal /></div>
          <span className="text-[10px] font-black">الإنجاز</span>
        </button>
      </nav>

      {/* Language Modal */}
      {showLangModal && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md flex items-center justify-center z-[70] p-6 animate-in fade-in duration-300 text-center">
          <div className="bg-white w-full max-w-sm rounded-[50px] p-12 space-y-8">
             <h3 className="text-2xl font-black text-slate-800">تريد تغير لغه العزه و الكرامه؟</h3>
             <button onClick={() => { setShowLangModal(false); SOUNDS.success(); }} className="w-full bg-indigo-600 text-white font-black py-5 rounded-[28px] text-xl">لا</button>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md flex items-end sm:items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-[60px] p-12 shadow-3xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-black text-slate-800">{editingId ? 'تعديل' : 'إضافة'} {modalType === 'session' ? 'جلسة' : 'مهمة'}</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-300 hover:text-red-500 font-bold text-2xl">✕</button>
            </div>
            
            <div className="space-y-8">
              {modalType === 'session' ? (
                <>
                  <div className="space-y-2">
                    <label className="text-[12px] font-black text-slate-400 mr-2">اسم المادة</label>
                    <input type="text" className="w-full bg-slate-50 rounded-[28px] p-6 font-black outline-none focus:ring-4 ring-indigo-500/10" value={formData.subjectName || ''} onChange={e => setFormData({...formData, subjectName: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[12px] font-black text-slate-400 mr-2">النوع</label>
                      <div className="flex bg-slate-50 p-2 rounded-[24px] gap-2">
                        {(['محاضرة', 'سكشن'] as SessionType[]).map(type => (
                          <button key={type} onClick={() => setFormData({...formData, type})} className={`flex-1 py-4 rounded-[20px] font-black transition-all ${formData.type === type ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>{type}</button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[12px] font-black text-slate-400 mr-2">اليوم</label>
                      <select className="w-full bg-slate-50 rounded-[24px] p-5 font-black outline-none appearance-none" value={formData.dayOfWeek} onChange={e => setFormData({...formData, dayOfWeek: Number(e.target.value)})}>
                        {DAYS_AR.map((d, i) => <option key={i} value={i}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="time" className="bg-slate-50 rounded-[24px] p-5 font-black text-center" value={formData.startTime || ''} onChange={e => setFormData({...formData, startTime: e.target.value})} />
                    <input type="text" placeholder="المكان" className="bg-slate-50 rounded-[24px] p-5 font-black" value={formData.location || ''} onChange={e => setFormData({...formData, location: e.target.value})} />
                  </div>
                </>
              ) : (
                <div className="space-y-6">
                  <input type="text" placeholder="عنوان المهمة" className="w-full bg-slate-50 rounded-[28px] p-6 font-black" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} />
                  <input type="date" className="w-full bg-slate-50 rounded-[28px] p-6 font-black" value={formData.dueDate || ''} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
                </div>
              )}
              <div className="flex gap-4 pt-6">
                <button onClick={handleSave} className="flex-[2] bg-indigo-600 text-white font-black py-6 rounded-[35px] text-xl">حفظ</button>
                <button onClick={() => setShowAddModal(false)} className="flex-1 bg-slate-100 text-slate-500 font-black py-6 rounded-[35px] text-xl">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {notification && (
        <NotificationToast message={notification.message} type={notification.type} isSilent={isSilent} onClose={() => setNotification(null)} />
      )}
    </div>
  );
};

export default App;
