/**
 * Campus Services Management System
 * Shared localStorage data store
 */

const CSM = {
  /* ── keys ── */
  KEYS: {
    TASKS:     'csm_tasks',
    USER:      'csm_user',
    ACCEPTORS: 'csm_acceptors', // { taskId: [{ name, email, status, acceptedAt }] }
  },

  /* ── user ── */
  getUser()  { return JSON.parse(localStorage.getItem(this.KEYS.USER) || 'null'); },
  setUser(u) { localStorage.setItem(this.KEYS.USER, JSON.stringify(u)); },
  logout()   { localStorage.removeItem(this.KEYS.USER); window.location.href = 'login.html'; },

  /* ── per-user accepted key ── */
  _acceptedKey() {
    const u = this.getUser();
    const id = (u && u.email) ? u.email.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'guest';
    return 'csm_accepted_' + id;
  },

  /* ── tasks (admin writes, student reads) ── */
  getTasks() { return JSON.parse(localStorage.getItem(this.KEYS.TASKS) || '[]'); },
  saveTasks(arr) { localStorage.setItem(this.KEYS.TASKS, JSON.stringify(arr)); },

  addTask(task) {
    const tasks = this.getTasks();
    task.id = 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);
    task.postedAt = new Date().toISOString();
    tasks.unshift(task);
    this.saveTasks(tasks);
    return task;
  },

  deleteTask(id) {
    // Remove from task list
    this.saveTasks(this.getTasks().filter(t => t.id !== id));
    // Remove from the global acceptors registry
    const reg = this.getAcceptors();
    delete reg[id];
    this.saveAcceptors(reg);
    // Remove from the current user's personal accepted list (if any)
    const acc = this.getAccepted();
    if (acc[id]) { delete acc[id]; this.saveAccepted(acc); }
  },

  /* ── student accepted tasks (per-user) ── */
  getAccepted() { return JSON.parse(localStorage.getItem(this._acceptedKey()) || '{}'); },
  saveAccepted(obj) { localStorage.setItem(this._acceptedKey(), JSON.stringify(obj)); },

  acceptTask(taskId) {
    const u = this.getUser();
    if (!u) return;
    // 1. Write to personal key
    const acc = this.getAccepted();
    if (!acc[taskId]) {
      acc[taskId] = { status: 'Pending', acceptedAt: new Date().toISOString() };
      this.saveAccepted(acc);
    }
    // 2. Register in global acceptors so admin can see
    const reg = this.getAcceptors();
    if (!reg[taskId]) reg[taskId] = [];
    const already = reg[taskId].find(r => r.email === u.email);
    if (!already) {
      reg[taskId].push({ name: u.name || 'Student', email: u.email, status: 'Pending', acceptedAt: new Date().toISOString() });
      this.saveAcceptors(reg);
    }
  },

  updateTaskStatus(taskId, status) {
    const u = this.getUser();
    // Update personal key
    const acc = this.getAccepted();
    if (acc[taskId]) { acc[taskId].status = status; this.saveAccepted(acc); }
    // Sync into global acceptors registry
    if (u) {
      const reg = this.getAcceptors();
      if (reg[taskId]) {
        const entry = reg[taskId].find(r => r.email === u.email);
        if (entry) { entry.status = status; this.saveAcceptors(reg); }
      }
    }
  },

  isAccepted(taskId) { return !!this.getAccepted()[taskId]; },

  getMyTasks() {
    const acc = this.getAccepted();
    const all = this.getTasks();
    return all
      .filter(t => acc[t.id])
      .map(t => ({ ...t, myStatus: acc[t.id].status, acceptedAt: acc[t.id].acceptedAt }));
  },

  getAvailableTasks() {
    const acc = this.getAccepted();
    return this.getTasks().filter(t => !acc[t.id]);
  },

  /* ── global acceptors registry (admin reads) ── */
  getAcceptors() { return JSON.parse(localStorage.getItem(this.KEYS.ACCEPTORS) || '{}'); },
  saveAcceptors(obj) { localStorage.setItem(this.KEYS.ACCEPTORS, JSON.stringify(obj)); },

  // Helper for admin: get acceptors list for a specific task
  getTaskAcceptors(taskId) { return (this.getAcceptors()[taskId] || []); },

  /* ── seed demo tasks if empty ── */
  seedIfEmpty() {
    if (this.getTasks().length > 0) return;
    const demo = [
      { title:'Data Entry for Student Records',   category:'Administration', catClass:'cat--admin',    description:'Enter student information into the campus database system.',              points:150, deadline:'2026-03-15' },
      { title:'Campus Event Photography',          category:'Media',          catClass:'cat--media',    description:'Capture photos during the annual science fair event.',                   points:200, deadline:'2026-03-18' },
      { title:'Library Book Organization',         category:'Organization',   catClass:'cat--org',      description:'Help organize and categorize new library acquisitions.',                   points:100, deadline:'2026-03-20' },
      { title:'Research Survey Distribution',      category:'Research',       catClass:'cat--research', description:'Distribute and collect surveys for psychology department research.',       points:125, deadline:'2026-03-22' },
      { title:'Social Media Content Creation',     category:'Marketing',      catClass:'cat--marketing',description:'Create engaging social media posts for campus events.',                   points:180, deadline:'2026-03-25' },
      { title:'Lab Equipment Setup',               category:'Technical',      catClass:'cat--technical',description:'Assist in setting up chemistry lab equipment for experiments.',           points:160, deadline:'2026-03-28' },
    ];
    demo.forEach(t => this.addTask(t));
  },
};
