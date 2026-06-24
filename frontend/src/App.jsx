import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Circle, 
  Trash2, 
  Plus, 
  LogOut, 
  User, 
  Sparkles, 
  TrendingUp, 
  Flame, 
  CheckSquare, 
  AlertCircle,
  Edit2,
  X,
  Check
} from 'lucide-react';

const API_BASE = '/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  
  // Auth Form State
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  
  // App Core State
  const [plans, setPlans] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ completionRate: 0, streak: 0, totalTasks: 0, completedTasks: 0 });
  const [activePlanId, setActivePlanId] = useState('all'); // 'all' or specific plan ID

  // Plan Generator Form State
  const [subjectName, setSubjectName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState('2');
  const [isGenerating, setIsGenerating] = useState(false);
  const [planSuccessMsg, setPlanSuccessMsg] = useState('');

  // Task Creation Form State
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPlanId, setTaskPlanId] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Edit Task State
  const [editingTask, setEditingTask] = useState(null); // Task object currently being edited
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDueDate, setEditDueDate] = useState('');

  // Fetch initial data when token is loaded
  useEffect(() => {
    if (token) {
      fetchPlans();
      fetchTasks();
      fetchStats();
    }
  }, [token]);

  const getHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  });

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${API_BASE}/plans`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setPlans(data);
      }
    } catch (err) {
      console.error('Error fetching plans:', err);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API_BASE}/tasks`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Error fetching tasks:', err);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/users/streak-progress`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  // Auth Handlers
  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!usernameInput || !passwordInput) {
      setAuthError('Please fill in all fields.');
      return;
    }
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setUsernameInput('');
      setPasswordInput('');
    } catch (err) {
      setAuthError('Server connection failed. Try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setPlans([]);
    setTasks([]);
  };

  // Generate Plan Handler
  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    if (!subjectName || !examDate || !hoursPerDay) return;
    setIsGenerating(true);
    setPlanSuccessMsg('');

    try {
      const res = await fetch(`${API_BASE}/plans/generate`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          subject_name: subjectName,
          exam_date: examDate,
          hours_per_day: parseFloat(hoursPerDay)
        })
      });
      const data = await res.json();
      if (res.ok) {
        setPlanSuccessMsg(`Plan generated! ${data.days_scheduled} study tasks created.`);
        setSubjectName('');
        setExamDate('');
        setHoursPerDay('2');
        fetchPlans();
        fetchTasks();
        fetchStats();
      } else {
        alert(data.error || 'Failed to generate plan');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeletePlan = async (id) => {
    if (!confirm('Are you sure you want to delete this study plan? This will also delete associated tasks.')) return;
    try {
      const res = await fetch(`${API_BASE}/plans/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        if (activePlanId === id) setActivePlanId('all');
        fetchPlans();
        fetchTasks();
        fetchStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Task Handlers
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle || !taskDueDate) return;

    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          title: taskTitle,
          description: taskDesc,
          due_date: taskDueDate,
          study_plan_id: taskPlanId ? parseInt(taskPlanId) : null
        })
      });
      if (res.ok) {
        setTaskTitle('');
        setTaskDesc('');
        setTaskDueDate('');
        setTaskPlanId('');
        setIsAddingTask(false);
        fetchTasks();
        fetchStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleTaskStatus = async (task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      const res = await fetch(`${API_BASE}/tasks/${task.id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchTasks();
        fetchStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchTasks();
        fetchStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startEditTask = (task) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDesc(task.description || '');
    setEditDueDate(task.due_date);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/tasks/${editingTask.id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
          title: editTitle,
          description: editDesc,
          due_date: editDueDate
        })
      });
      if (res.ok) {
        setEditingTask(null);
        fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (activePlanId === 'all') return true;
    return t.study_plan_id === parseInt(activePlanId);
  });

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
        {/* Dynamic decorative backdrop */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500 rounded-full blur-3xl"></div>
        </div>

        <div className="w-full max-w-md glass-panel rounded-2xl shadow-2xl p-8 relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center p-3 bg-blue-500/10 rounded-xl mb-4 border border-blue-500/20">
              <BookOpen className="w-10 h-10 text-blue-400" />
            </div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Smart Study Planner
            </h1>
            <p className="text-slate-400 mt-2">Optimize study routines with AI intelligence</p>
          </div>

          {authError && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-200 text-sm rounded-lg flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Username</label>
              <input
                type="text"
                placeholder="Enter username"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500 transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Password</label>
              <input
                type="password"
                placeholder="Enter password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500 transition-colors"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-lg transition-colors shadow-lg shadow-blue-500/10 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              {authMode === 'login' ? 'Login Account' : 'Register Account'}
            </button>
          </form>

          <div className="mt-6 text-center border-t border-slate-800 pt-6">
            <button
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError('');
              }}
              className="text-sm text-blue-400 hover:underline hover:text-blue-300"
            >
              {authMode === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 pb-12">
      {/* HEADER NAVBAR */}
      <header className="glass-panel sticky top-0 z-40 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/15 border border-blue-500/25 rounded-lg text-blue-400">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">Smart Study Planner</h1>
              <p className="text-xs text-slate-400 hidden sm:block">AI-Assisted Educational Platform</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-300">
              <User className="w-4 h-4 text-blue-400" />
              <span>{user?.username}</span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-400 bg-slate-900 hover:bg-red-500/10 border border-slate-800 hover:border-red-500/20 rounded-lg transition-all"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: WELCOME, STATS, & SCHEDULER (4 COLS) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* WELCOME CARD */}
          <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                Welcome back, {user?.username}! <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse" />
              </h2>
              <p className="text-slate-400 text-sm mt-1">Ready to crush your goals today? Let's check your stats.</p>
            </div>
          </div>

          {/* QUICK STATS */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-panel p-4 rounded-xl flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>STREAK</span>
                <Flame className="w-4 h-4 text-orange-500" />
              </div>
              <div className="mt-4">
                <span className="text-3xl font-bold text-white">{stats.streak}</span>
                <span className="text-xs text-slate-400 ml-1">days</span>
              </div>
            </div>
            <div className="glass-panel p-4 rounded-xl flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>COMPLETION</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-4">
                <span className="text-3xl font-bold text-white">{stats.completionRate}%</span>
                <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2">
                  <div 
                    className="bg-emerald-400 h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${stats.completionRate}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* STUDY PLAN GENERATOR */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-400" />
              AI Plan Generator
            </h3>
            
            {planSuccessMsg && (
              <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs rounded-lg flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>{planSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleGeneratePlan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Subject Name</label>
                <input
                  type="text"
                  placeholder="e.g. Organic Chemistry, Algorithms"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Exam Date</label>
                <input
                  type="date"
                  value={examDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Hours Available / Day</label>
                <select
                  value={hoursPerDay}
                  onChange={(e) => setHoursPerDay(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="1">1 hour</option>
                  <option value="2">2 hours</option>
                  <option value="3">3 hours</option>
                  <option value="4">4 hours</option>
                  <option value="5">5+ hours</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {isGenerating ? 'Generating Schedule...' : 'Generate Plan'}
              </button>
            </form>
          </div>

          {/* ACTIVE STUDY PLANS LIST */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-400" />
              Active Study Plans
            </h3>

            {plans.length === 0 ? (
              <p className="text-sm text-slate-500">No active study plans yet. Create one above!</p>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={() => setActivePlanId('all')}
                  className={`w-full text-left px-4 py-3 rounded-lg text-sm transition-all border flex justify-between items-center ${
                    activePlanId === 'all'
                      ? 'bg-blue-600/10 border-blue-500/50 text-blue-400 font-semibold'
                      : 'bg-slate-900/60 border-transparent text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <span>All Tasks & Plans</span>
                  <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">{tasks.length}</span>
                </button>

                {plans.map((p) => {
                  const planTaskCount = tasks.filter(t => t.study_plan_id === p.id).length;
                  return (
                    <div
                      key={p.id}
                      className={`group w-full rounded-lg border text-sm transition-all flex items-center justify-between p-1 ${
                        activePlanId === p.id
                          ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400 font-semibold'
                          : 'bg-slate-900/60 border-transparent text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      <button
                        onClick={() => setActivePlanId(p.id)}
                        className="flex-1 text-left px-3 py-2 flex flex-col"
                      >
                        <span className="truncate">{p.subject_name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">Exam: {p.exam_date}</span>
                      </button>
                      
                      <div className="flex items-center gap-2 pr-2">
                        <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">{planTaskCount}</span>
                        <button
                          onClick={() => handleDeletePlan(p.id)}
                          className="p-1 text-slate-500 hover:text-red-400 rounded transition-colors"
                          title="Delete plan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: TASK MANAGER & TO-DOS (8 COLS) */}
        <div className="lg:col-span-8 space-y-6">

          {/* TASK CONTROL HEADER */}
          <div className="glass-panel p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <CheckSquare className="w-6 h-6 text-blue-400" />
                Tasks & Milestones
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">
                {activePlanId === 'all' 
                  ? 'Showing tasks across all subjects' 
                  : `Showing tasks for ${plans.find(p => p.id === activePlanId)?.subject_name}`
                }
              </p>
            </div>

            <button
              onClick={() => setIsAddingTask(!isAddingTask)}
              className="inline-flex items-center justify-center px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Custom Task
            </button>
          </div>

          {/* ADD CUSTOM TASK FORM */}
          {isAddingTask && (
            <div className="glass-panel p-6 rounded-2xl border border-blue-500/30">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-md font-bold text-white">Create Custom Task</h3>
                <button onClick={() => setIsAddingTask(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateTask} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Task Title</label>
                  <input
                    type="text"
                    placeholder="Enter task objective"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Link to Plan (Optional)</label>
                  <select
                    value={taskPlanId}
                    onChange={(e) => setTaskPlanId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">None (Independent Task)</option>
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>{p.subject_name}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Description / Notes</label>
                  <textarea
                    placeholder="Provide additional details or resources..."
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    rows="3"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                  ></textarea>
                </div>

                <div className="sm:col-span-2 flex justify-end gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingTask(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-350 text-sm font-semibold rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    Save Task
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* EDIT TASK DIALOG */}
          {editingTask && (
            <div className="glass-panel p-6 rounded-2xl border border-indigo-500/30">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-md font-bold text-white">Edit Task Details</h3>
                <button onClick={() => setEditingTask(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Task Title</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Description / Notes</label>
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    rows="3"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                  ></textarea>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingTask(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-350 text-sm font-semibold rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TASKS LIST */}
          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className="glass-panel p-10 rounded-2xl text-center">
                <CheckSquare className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 font-semibold">No tasks scheduled</p>
                <p className="text-slate-500 text-xs mt-1">Generate a study plan or create a custom task above.</p>
              </div>
            ) : (
              filteredTasks.map((t) => (
                <div 
                  key={t.id}
                  className={`glass-panel p-4 rounded-xl flex items-start gap-4 transition-all border ${
                    t.status === 'completed' 
                      ? 'border-slate-800/80 bg-slate-900/30 opacity-70' 
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <button
                    onClick={() => handleToggleTaskStatus(t)}
                    className="mt-1 text-slate-400 hover:text-blue-400 transition-colors"
                  >
                    {t.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <h4 className={`font-semibold text-sm ${t.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                      {t.title}
                    </h4>
                    {t.description && (
                      <p className="text-slate-400 text-xs mt-1 leading-relaxed">{t.description}</p>
                    )}
                    
                    <div className="flex flex-wrap items-center gap-3 mt-3">
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        <Clock className="w-3.5 h-3.5" />
                        Due: {t.due_date}
                      </span>

                      {t.study_plan_id && (
                        <span className="inline-flex items-center text-[10px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                          {plans.find(p => p.id === t.study_plan_id)?.subject_name || 'Subject Plan'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-1.5 self-start">
                    <button
                      onClick={() => startEditTask(t)}
                      className="p-1.5 text-slate-500 hover:text-indigo-400 hover:bg-slate-900 rounded transition-colors"
                      title="Edit task"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteTask(t.id)}
                      className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-900 rounded transition-colors"
                      title="Delete task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>

      </main>
    </div>
  );
}
