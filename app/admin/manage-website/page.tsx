'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  getAllClients,
  getDashboards,
  getWebsiteTasks,
  getWebsiteMilestones,
  getWebsiteChanges,
  getWebsitePerformance,
  getWebsiteDashboardData,
  createWebsiteTask,
  updateWebsiteTask,
  deleteWebsiteTask,
  createWebsiteMilestone,
  updateWebsiteMilestone,
  deleteWebsiteMilestone,
  createWebsiteChange,
  deleteWebsiteChange,
  updateWebsitePerformance,
  updateWebsiteDashboardData
} from '@/lib/firebase/firestore';
import { getCurrentUser, logout } from '@/lib/firebase/auth';
import type {
  Client,
  Dashboard,
  WebsiteTask,
  WebsiteMilestone,
  WebsiteChange,
  WebsitePerformance,
  TaskStatus,
  TaskPriority,
  MilestoneStatus,
  ChangeType
} from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { ArrowLeft, Globe, Plus, Pencil, Trash2, Save, X, Activity } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { ResponsiveTabs } from '@/components/ui/responsive-tabs';

export default function ManageWebsitePage() {
  const router = useRouter();
  const [clients, setClients] = useState<(Client & { id: string })[]>([]);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedDashboardId, setSelectedDashboardId] = useState('');

  // Data states
  const [tasks, setTasks] = useState<(WebsiteTask & { id: string })[]>([]);
  const [milestones, setMilestones] = useState<(WebsiteMilestone & { id: string })[]>([]);
  const [changes, setChanges] = useState<(WebsiteChange & { id: string })[]>([]);
  const [performance, setPerformance] = useState<WebsitePerformance | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states for new items
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [showChangeForm, setShowChangeForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    if (selectedClientId) {
      loadDashboards(selectedClientId);
    } else {
      setDashboards([]);
      setSelectedDashboardId('');
    }
  }, [selectedClientId]);

  useEffect(() => {
    if (selectedClientId && selectedDashboardId) {
      loadAllData();
    }
  }, [selectedClientId, selectedDashboardId]);

  const loadClients = async () => {
    const clientsList = await getAllClients();
    setClients(clientsList);
  };

  const loadDashboards = async (clientId: string) => {
    const dashboardsList = await getDashboards(clientId);
    // Filter only website dashboards
    const websiteDashboards = dashboardsList.filter(d => d.type === 'website-development');
    setDashboards(websiteDashboards);
    if (websiteDashboards.length > 0) {
      setSelectedDashboardId(websiteDashboards[0].id);
    }
  };

  const loadAllData = async () => {
    if (!selectedClientId || !selectedDashboardId) return;

    setLoading(true);
    try {
      const [tasksData, milestonesData, changesData, performanceData] = await Promise.all([
        getWebsiteTasks(selectedClientId, selectedDashboardId),
        getWebsiteMilestones(selectedClientId, selectedDashboardId),
        getWebsiteChanges(selectedClientId, selectedDashboardId),
        getWebsitePerformance(selectedClientId, selectedDashboardId)
      ]);

      setTasks(tasksData);
      setMilestones(milestonesData);
      setChanges(changesData);
      setPerformance(performanceData || {
        uptime: 99.9,
        avgLoadTime: 1.2,
        lighthouseScores: {
          performance: 95,
          accessibility: 92,
          seo: 88,
          bestPractices: 90
        }
      });
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const recalculateSummary = async () => {
    const tasksCompleted = tasks.filter(t => t.status === 'done').length;
    const tasksInProgress = tasks.filter(t => t.status === 'in-progress').length;
    const tasksPending = tasks.filter(t => t.status === 'todo').length;
    const openIssues = tasks.filter(t => t.status === 'blocked').length;

    const avgProgress = milestones.length > 0
      ? Math.round(milestones.reduce((sum, m) => sum + m.progress, 0) / milestones.length)
      : 0;

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const tasksThisWeek = tasks.filter(t =>
      t.completedDate && new Date(t.completedDate) >= oneWeekAgo
    ).length;

    await updateWebsiteDashboardData(selectedClientId, selectedDashboardId, {
      clientId: selectedClientId,
      dashboardId: selectedDashboardId,
      summary: {
        tasksCompleted,
        tasksInProgress,
        tasksPending,
        projectProgress: avgProgress,
        tasksThisWeek,
        openIssues
      }
    });
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleBack = () => {
    router.push('/admin');
  };

  const handleSavePerformance = async () => {
    if (!performance || !selectedClientId || !selectedDashboardId) return;

    setSaving(true);
    try {
      await updateWebsitePerformance(selectedClientId, selectedDashboardId, performance);
      alert('Performance data saved successfully');
    } catch (error) {
      console.error('Error saving performance:', error);
      alert('Failed to save performance data');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !selectedDashboardId) {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <div className="flex items-center justify-center min-h-screen">
          <LoadingSpinner size="lg" />
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="flex flex-col min-h-screen">
        <Header onLogout={handleLogout} showLogout={true} showSidebarTrigger={false} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {/* Back Button and Title */}
            <div className="mb-6">
              <Button
                variant="ghost"
                onClick={handleBack}
                className="mb-4"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Admin Dashboard
              </Button>
              <div className="flex items-center gap-3">
                <div className="rounded-none bg-primary/10 p-3">
                  <Globe className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Manage Website Dashboard</h1>
                  <p className="text-muted-foreground mt-1">Update tasks, milestones, and performance metrics</p>
                </div>
              </div>
            </div>

            {/* Client & Dashboard Selection */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Select Client & Dashboard</CardTitle>
                <CardDescription>Choose the client and website dashboard to manage</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="client">Client</Label>
                    <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                      <SelectTrigger id="client">
                        <SelectValue placeholder="Select a client..." />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.clientName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="dashboard">Website Dashboard</Label>
                    <Select
                      value={selectedDashboardId}
                      onValueChange={setSelectedDashboardId}
                      disabled={!selectedClientId || dashboards.length === 0}
                    >
                      <SelectTrigger id="dashboard">
                        <SelectValue placeholder="Select a dashboard..." />
                      </SelectTrigger>
                      <SelectContent>
                        {dashboards.map((dashboard) => (
                          <SelectItem key={dashboard.id} value={dashboard.id}>
                            {dashboard.platformPageName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Management Tabs */}
            {selectedClientId && selectedDashboardId && (
              loading ? (
                <div className="flex items-center justify-center min-h-[400px]">
                  <LoadingSpinner size="lg" />
                </div>
              ) : (
                <ResponsiveTabs
                  defaultValue="summary"
                  className="w-full"
                  tabs={[
                    {
                      value: 'summary',
                      label: 'KPI Summary',
                      content: (
                        <SummaryTab
                          clientId={selectedClientId}
                          dashboardId={selectedDashboardId}
                          recalculateSummary={recalculateSummary}
                        />
                      )
                    },
                    {
                      value: 'tasks',
                      label: 'Tasks',
                      content: (
                        <TasksTab
                          tasks={tasks}
                          setTasks={setTasks}
                          clientId={selectedClientId}
                          dashboardId={selectedDashboardId}
                          recalculateSummary={recalculateSummary}
                        />
                      )
                    },
                    {
                      value: 'milestones',
                      label: 'Milestones',
                      content: (
                        <MilestonesTab
                          milestones={milestones}
                          setMilestones={setMilestones}
                          clientId={selectedClientId}
                          dashboardId={selectedDashboardId}
                          recalculateSummary={recalculateSummary}
                        />
                      )
                    },
                    {
                      value: 'changes',
                      label: 'Recent Changes',
                      content: (
                        <ChangesTab
                          changes={changes}
                          setChanges={setChanges}
                          clientId={selectedClientId}
                          dashboardId={selectedDashboardId}
                        />
                      )
                    },
                    {
                      value: 'performance',
                      label: 'Performance',
                      content: (
                        <PerformanceTab
                          performance={performance}
                          setPerformance={setPerformance}
                          onSave={handleSavePerformance}
                          saving={saving}
                        />
                      )
                    }
                  ]}
                />
              )
            )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}

// TasksTab Component
function TasksTab({ tasks, setTasks, clientId, dashboardId, recalculateSummary }: any) {
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<(WebsiteTask & { id: string }) | null>(null);
  const [formData, setFormData] = useState<Partial<WebsiteTask>>({
    title: '',
    status: 'todo',
    priority: 'medium',
    assignee: '',
    progress: 0,
    blocker: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTask) {
        await updateWebsiteTask(clientId, dashboardId, editingTask.id, formData);
        setTasks(tasks.map((t: any) => t.id === editingTask.id ? { ...t, ...formData } : t));
      } else {
        const taskId = await createWebsiteTask(clientId, dashboardId, formData as Omit<WebsiteTask, 'id' | 'createdAt' | 'updatedAt'>);
        setTasks([{ id: taskId, ...formData, clientId, dashboardId }, ...tasks]);
      }
      await recalculateSummary();
      resetForm();
    } catch (error) {
      console.error('Error saving task:', error);
      alert('Failed to save task');
    }
  };

  const handleEdit = (task: WebsiteTask & { id: string }) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee,
      progress: task.progress || 0,
      blocker: task.blocker || '',
      completedDate: task.completedDate
    });
    setShowForm(true);
  };

  const handleDelete = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteWebsiteTask(clientId, dashboardId, taskId);
      setTasks(tasks.filter((t: any) => t.id !== taskId));
      await recalculateSummary();
    } catch (error) {
      console.error('Error deleting task:', error);
      alert('Failed to delete task');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      status: 'todo',
      priority: 'medium',
      assignee: '',
      progress: 0,
      blocker: ''
    });
    setEditingTask(null);
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Tasks ({tasks.length})</h2>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Task
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingTask ? 'Edit Task' : 'New Task'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="task-title">Title</Label>
                <Input
                  id="task-title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="task-status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value as TaskStatus })}>
                    <SelectTrigger id="task-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todo">To Do</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="task-priority">Priority</Label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData({ ...formData, priority: value as TaskPriority })}>
                    <SelectTrigger id="task-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="task-assignee">Assignee</Label>
                <Input
                  id="task-assignee"
                  value={formData.assignee}
                  onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="task-progress">Progress (%)</Label>
                <Input
                  id="task-progress"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.progress || 0}
                  onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
                />
              </div>

              {formData.status === 'done' && (
                <div>
                  <Label htmlFor="task-completed">Completed Date</Label>
                  <Input
                    id="task-completed"
                    type="date"
                    value={formData.completedDate || ''}
                    onChange={(e) => setFormData({ ...formData, completedDate: e.target.value })}
                  />
                </div>
              )}

              {formData.status === 'blocked' && (
                <div>
                  <Label htmlFor="task-blocker">Blocker Description</Label>
                  <Textarea
                    id="task-blocker"
                    value={formData.blocker || ''}
                    onChange={(e) => setFormData({ ...formData, blocker: e.target.value })}
                    placeholder="Describe what's blocking this task..."
                  />
                </div>
              )}

              <div className="flex gap-2">
                <Button type="submit">
                  <Save className="h-4 w-4 mr-2" />
                  {editingTask ? 'Update' : 'Create'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {tasks.map((task: WebsiteTask & { id: string }) => (
          <Card key={task.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold">{task.title}</h3>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span className={`text-xs px-2 py-1 rounded ${
                      task.status === 'done' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      task.status === 'in-progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                      task.status === 'blocked' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {task.status}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      task.priority === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' :
                      task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {task.priority}
                    </span>
                    <span className="text-xs text-muted-foreground">Assignee: {task.assignee}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(task)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(task.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// MilestonesTab Component
function MilestonesTab({ milestones, setMilestones, clientId, dashboardId, recalculateSummary }: any) {
  const [showForm, setShowForm] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<(WebsiteMilestone & { id: string }) | null>(null);
  const [formData, setFormData] = useState<Partial<WebsiteMilestone>>({
    name: '',
    progress: 0,
    status: 'pending',
    dueDate: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMilestone) {
        await updateWebsiteMilestone(clientId, dashboardId, editingMilestone.id, formData);
        setMilestones(milestones.map((m: any) => m.id === editingMilestone.id ? { ...m, ...formData } : m));
      } else {
        const milestoneId = await createWebsiteMilestone(clientId, dashboardId, formData as Omit<WebsiteMilestone, 'id' | 'createdAt' | 'updatedAt'>);
        setMilestones([{ id: milestoneId, ...formData, clientId, dashboardId }, ...milestones]);
      }
      await recalculateSummary();
      resetForm();
    } catch (error) {
      console.error('Error saving milestone:', error);
      alert('Failed to save milestone');
    }
  };

  const handleEdit = (milestone: WebsiteMilestone & { id: string }) => {
    setEditingMilestone(milestone);
    setFormData({
      name: milestone.name,
      progress: milestone.progress,
      status: milestone.status,
      dueDate: milestone.dueDate
    });
    setShowForm(true);
  };

  const handleDelete = async (milestoneId: string) => {
    if (!confirm('Are you sure you want to delete this milestone?')) return;
    try {
      await deleteWebsiteMilestone(clientId, dashboardId, milestoneId);
      setMilestones(milestones.filter((m: any) => m.id !== milestoneId));
      await recalculateSummary();
    } catch (error) {
      console.error('Error deleting milestone:', error);
      alert('Failed to delete milestone');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      progress: 0,
      status: 'pending',
      dueDate: ''
    });
    setEditingMilestone(null);
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Milestones ({milestones.length})</h2>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Milestone
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingMilestone ? 'Edit Milestone' : 'New Milestone'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="milestone-name">Name</Label>
                <Input
                  id="milestone-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="milestone-progress">Progress (%)</Label>
                  <Input
                    id="milestone-progress"
                    type="number"
                    min="0"
                    max="100"
                    value={formData.progress || 0}
                    onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="milestone-status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value as MilestoneStatus })}>
                    <SelectTrigger id="milestone-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="milestone-due">Due Date</Label>
                <Input
                  id="milestone-due"
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  required
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit">
                  <Save className="h-4 w-4 mr-2" />
                  {editingMilestone ? 'Update' : 'Create'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {milestones.map((milestone: WebsiteMilestone & { id: string }) => (
          <Card key={milestone.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold">{milestone.name}</h3>
                  <div className="flex gap-2 mt-2 flex-wrap items-center">
                    <span className={`text-xs px-2 py-1 rounded ${
                      milestone.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      milestone.status === 'in-progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {milestone.status === 'pending' ? 'Pending' : milestone.status === 'in-progress' ? 'In Progress' : 'Completed'}
                    </span>
                    <span className="text-xs text-muted-foreground">Due: {milestone.dueDate}</span>
                    <span className="text-xs font-semibold">{milestone.progress}% complete</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(milestone)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(milestone.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ChangesTab Component
function ChangesTab({ changes, setChanges, clientId, dashboardId }: any) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<WebsiteChange>>({
    type: 'feature',
    title: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const changeId = await createWebsiteChange(clientId, dashboardId, formData as Omit<WebsiteChange, 'id' | 'createdAt' | 'updatedAt'>);
      setChanges([{ id: changeId, ...formData, clientId, dashboardId }, ...changes]);
      resetForm();
    } catch (error) {
      console.error('Error saving change:', error);
      alert('Failed to save change');
    }
  };

  const handleDelete = async (changeId: string) => {
    if (!confirm('Are you sure you want to delete this change?')) return;
    try {
      await deleteWebsiteChange(clientId, dashboardId, changeId);
      setChanges(changes.filter((c: any) => c.id !== changeId));
    } catch (error) {
      console.error('Error deleting change:', error);
      alert('Failed to delete change');
    }
  };

  const resetForm = () => {
    setFormData({
      type: 'feature',
      title: '',
      description: '',
      date: new Date().toISOString().split('T')[0]
    });
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Recent Changes ({changes.length})</h2>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Change
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Change</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="change-type">Type</Label>
                <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value as ChangeType })}>
                  <SelectTrigger id="change-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="feature">Feature</SelectItem>
                    <SelectItem value="bugfix">Bug Fix</SelectItem>
                    <SelectItem value="improvement">Improvement</SelectItem>
                    <SelectItem value="content">Content Update</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="change-title">Title</Label>
                <Input
                  id="change-title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="change-description">Description</Label>
                <Textarea
                  id="change-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the change..."
                  required
                />
              </div>

              <div>
                <Label htmlFor="change-date">Date</Label>
                <Input
                  id="change-date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit">
                  <Save className="h-4 w-4 mr-2" />
                  Create
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {changes.map((change: WebsiteChange & { id: string }) => (
          <Card key={change.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded ${
                      change.type === 'feature' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                      change.type === 'bugfix' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                      change.type === 'improvement' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' :
                      'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                    }`}>
                      {change.type}
                    </span>
                    <span className="text-xs text-muted-foreground">{change.date}</span>
                  </div>
                  <h3 className="font-semibold mt-2">{change.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{change.description}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(change.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// SummaryTab Component
function SummaryTab({ clientId, dashboardId, recalculateSummary }: any) {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [formData, setFormData] = useState({
    tasksCompleted: 0,
    tasksInProgress: 0,
    tasksPending: 0,
    projectProgress: 0,
    tasksThisWeek: 0,
    openIssues: 0
  });

  useEffect(() => {
    loadSummaryData();
  }, [clientId, dashboardId]);

  const loadSummaryData = async () => {
    setLoading(true);
    try {
      const data = await getWebsiteDashboardData(clientId, dashboardId);
      if (data) {
        setDashboardData(data);
        setFormData(data.summary);
      }
    } catch (error) {
      console.error('Error loading summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAutoCalculate = async () => {
    setSaving(true);
    try {
      await recalculateSummary();
      await loadSummaryData();
      alert('KPI values recalculated successfully!');
    } catch (error) {
      console.error('Error recalculating:', error);
      alert('Failed to recalculate KPI values');
    } finally {
      setSaving(false);
    }
  };

  const handleManualSave = async () => {
    setSaving(true);
    try {
      await updateWebsiteDashboardData(clientId, dashboardId, {
        clientId,
        dashboardId,
        summary: formData
      } as any);
      await loadSummaryData();
      setManualMode(false);
      alert('KPI values updated successfully!');
    } catch (error) {
      console.error('Error saving summary:', error);
      alert('Failed to save KPI values');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">KPI Summary Values</h2>
          <p className="text-sm text-muted-foreground mt-1">
            These values are displayed as KPI cards on the client dashboard
          </p>
        </div>
        <div className="flex gap-2">
          {!manualMode ? (
            <>
              <Button onClick={handleAutoCalculate} disabled={saving} variant="outline">
                <Activity className="h-4 w-4 mr-2" />
                {saving ? 'Calculating...' : 'Auto-Calculate'}
              </Button>
              <Button onClick={() => setManualMode(true)} variant="outline">
                <Pencil className="h-4 w-4 mr-2" />
                Manual Edit
              </Button>
            </>
          ) : (
            <>
              <Button onClick={handleManualSave} disabled={saving}>
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
              <Button onClick={() => {
                setManualMode(false);
                setFormData(dashboardData?.summary || formData);
              }} variant="outline">
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current KPI Values</CardTitle>
          <CardDescription>
            {manualMode
              ? 'Edit the values manually below'
              : 'Click "Auto-Calculate" to update based on tasks and milestones, or "Manual Edit" to set custom values'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="tasksCompleted">Tasks Completed</Label>
              <Input
                id="tasksCompleted"
                type="number"
                min="0"
                value={manualMode ? formData.tasksCompleted : (dashboardData?.summary?.tasksCompleted || 0)}
                onChange={(e) => setFormData({ ...formData, tasksCompleted: parseInt(e.target.value) || 0 })}
                disabled={!manualMode}
              />
            </div>

            <div>
              <Label htmlFor="tasksInProgress">Tasks In Progress</Label>
              <Input
                id="tasksInProgress"
                type="number"
                min="0"
                value={manualMode ? formData.tasksInProgress : (dashboardData?.summary?.tasksInProgress || 0)}
                onChange={(e) => setFormData({ ...formData, tasksInProgress: parseInt(e.target.value) || 0 })}
                disabled={!manualMode}
              />
            </div>

            <div>
              <Label htmlFor="tasksPending">Tasks Pending</Label>
              <Input
                id="tasksPending"
                type="number"
                min="0"
                value={manualMode ? formData.tasksPending : (dashboardData?.summary?.tasksPending || 0)}
                onChange={(e) => setFormData({ ...formData, tasksPending: parseInt(e.target.value) || 0 })}
                disabled={!manualMode}
              />
            </div>

            <div>
              <Label htmlFor="projectProgress">Project Progress (%)</Label>
              <Input
                id="projectProgress"
                type="number"
                min="0"
                max="100"
                value={manualMode ? formData.projectProgress : (dashboardData?.summary?.projectProgress || 0)}
                onChange={(e) => setFormData({ ...formData, projectProgress: parseInt(e.target.value) || 0 })}
                disabled={!manualMode}
              />
            </div>

            <div>
              <Label htmlFor="tasksThisWeek">Tasks This Week</Label>
              <Input
                id="tasksThisWeek"
                type="number"
                min="0"
                value={manualMode ? formData.tasksThisWeek : (dashboardData?.summary?.tasksThisWeek || 0)}
                onChange={(e) => setFormData({ ...formData, tasksThisWeek: parseInt(e.target.value) || 0 })}
                disabled={!manualMode}
              />
            </div>

            <div>
              <Label htmlFor="openIssues">Open Issues</Label>
              <Input
                id="openIssues"
                type="number"
                min="0"
                value={manualMode ? formData.openIssues : (dashboardData?.summary?.openIssues || 0)}
                onChange={(e) => setFormData({ ...formData, openIssues: parseInt(e.target.value) || 0 })}
                disabled={!manualMode}
              />
            </div>
          </div>

          {!manualMode && dashboardData?.previousSummary && (
            <div className="mt-6 pt-6 border-t">
              <h3 className="text-sm font-semibold mb-4 text-muted-foreground">Previous Period (for comparison)</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Tasks Done:</span>
                  <p className="font-semibold">{dashboardData.previousSummary.tasksCompleted || 0}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">In Progress:</span>
                  <p className="font-semibold">{dashboardData.previousSummary.tasksInProgress || 0}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Pending:</span>
                  <p className="font-semibold">{dashboardData.previousSummary.tasksPending || 0}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Progress:</span>
                  <p className="font-semibold">{dashboardData.previousSummary.projectProgress || 0}%</p>
                </div>
                <div>
                  <span className="text-muted-foreground">This Week:</span>
                  <p className="font-semibold">{dashboardData.previousSummary.tasksThisWeek || 0}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Issues:</span>
                  <p className="font-semibold">{dashboardData.previousSummary.openIssues || 0}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// PerformanceTab Component
function PerformanceTab({ performance, setPerformance, onSave, saving }: any) {
  if (!performance) return <div>Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Performance Metrics</h2>
        <Button onClick={onSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General Metrics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="uptime">Uptime (%)</Label>
            <Input
              id="uptime"
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={performance.uptime}
              onChange={(e) => setPerformance({ ...performance, uptime: parseFloat(e.target.value) })}
            />
          </div>

          <div>
            <Label htmlFor="loadtime">Average Load Time (seconds)</Label>
            <Input
              id="loadtime"
              type="number"
              step="0.1"
              min="0"
              value={performance.avgLoadTime}
              onChange={(e) => setPerformance({ ...performance, avgLoadTime: parseFloat(e.target.value) })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lighthouse Scores</CardTitle>
          <CardDescription>All scores should be between 0-100</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="performance-score">Performance</Label>
            <Input
              id="performance-score"
              type="number"
              min="0"
              max="100"
              value={performance.lighthouseScores.performance}
              onChange={(e) => setPerformance({
                ...performance,
                lighthouseScores: {
                  ...performance.lighthouseScores,
                  performance: parseInt(e.target.value)
                }
              })}
            />
          </div>

          <div>
            <Label htmlFor="accessibility-score">Accessibility</Label>
            <Input
              id="accessibility-score"
              type="number"
              min="0"
              max="100"
              value={performance.lighthouseScores.accessibility}
              onChange={(e) => setPerformance({
                ...performance,
                lighthouseScores: {
                  ...performance.lighthouseScores,
                  accessibility: parseInt(e.target.value)
                }
              })}
            />
          </div>

          <div>
            <Label htmlFor="seo-score">SEO</Label>
            <Input
              id="seo-score"
              type="number"
              min="0"
              max="100"
              value={performance.lighthouseScores.seo}
              onChange={(e) => setPerformance({
                ...performance,
                lighthouseScores: {
                  ...performance.lighthouseScores,
                  seo: parseInt(e.target.value)
                }
              })}
            />
          </div>

          <div>
            <Label htmlFor="bestpractices-score">Best Practices</Label>
            <Input
              id="bestpractices-score"
              type="number"
              min="0"
              max="100"
              value={performance.lighthouseScores.bestPractices}
              onChange={(e) => setPerformance({
                ...performance,
                lighthouseScores: {
                  ...performance.lighthouseScores,
                  bestPractices: parseInt(e.target.value)
                }
              })}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
