'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { createTicket } from '@/lib/firebase/firestore';
import { getCurrentUser } from '@/lib/firebase/auth';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { Dashboard, TicketPriority, TicketCategory } from '@/lib/types/firestore';

interface CreateTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  dashboards: (Dashboard & { id: string })[];
  userDisplayName: string;
  isAdmin: boolean;
}

export function CreateTicketDialog({
  open,
  onOpenChange,
  clientId,
  dashboards,
  userDisplayName,
  isAdmin,
}: CreateTicketDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [category, setCategory] = useState<TicketCategory>('question');
  const [dashboardId, setDashboardId] = useState<string>('general');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !description.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setCreating(true);
    try {
      const currentUser = getCurrentUser();
      if (!currentUser) {
        setError('You must be logged in to create a ticket');
        return;
      }

      const selectedDashboard = dashboards.find(d => d.id === dashboardId);

      await createTicket({
        clientId,
        dashboardId: dashboardId === 'general' ? undefined : dashboardId,
        dashboardType: selectedDashboard?.type,
        title: title.trim(),
        description: description.trim(),
        status: 'open',
        priority,
        category,
        createdBy: currentUser.uid,
        createdByName: userDisplayName,
        createdByRole: isAdmin ? 'admin' : 'client',
      });

      // Reset form
      setTitle('');
      setDescription('');
      setPriority('medium');
      setCategory('question');
      setDashboardId('general');
      onOpenChange(false);
    } catch (err) {
      console.error('Error creating ticket:', err);
      setError('Failed to create ticket. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Support Ticket</DialogTitle>
          <DialogDescription>
            Submit a new support request. Please provide as much detail as possible.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">
              Title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief summary of your issue or request"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">
              Description <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed description of your issue or request..."
              rows={5}
              required
            />
          </div>

          {/* Dashboard Selection */}
          <div className="space-y-2">
            <Label htmlFor="dashboard">
              Related Dashboard {!isAdmin && <span className="text-red-500">*</span>}
            </Label>
            <Select value={dashboardId} onValueChange={setDashboardId} required={!isAdmin}>
              <SelectTrigger id="dashboard">
                <SelectValue placeholder="Select a dashboard..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General / Not Specific</SelectItem>
                {dashboards.map((dashboard) => (
                  <SelectItem key={dashboard.id} value={dashboard.id}>
                    {dashboard.platformPageName} ({dashboard.platform}) - {dashboard.type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Select the dashboard this ticket relates to, or leave as General
            </p>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as TicketCategory)}>
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bug">Bug / Issue</SelectItem>
                <SelectItem value="feature-request">Feature Request</SelectItem>
                <SelectItem value="content-change">Content Change</SelectItem>
                <SelectItem value="question">Question</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Priority */}
          <div className="space-y-2">
            <Label htmlFor="priority">Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as TicketPriority)}>
              <SelectTrigger id="priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Error Message */}
          {error && (
            <div className="text-sm text-red-500 bg-red-50 border border-red-200 rounded-none p-3">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  Creating...
                </>
              ) : (
                'Create Ticket'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
