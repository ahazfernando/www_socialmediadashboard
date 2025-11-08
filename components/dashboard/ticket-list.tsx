'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Ticket as TicketIcon, Plus, Search, Filter } from 'lucide-react';
import type { Ticket, TicketStatus, TicketPriority, TicketCategory, Dashboard } from '@/lib/types/firestore';
import { formatDistanceToNow } from 'date-fns';

interface TicketListProps {
  tickets: (Ticket & { id: string })[];
  dashboards: (Dashboard & { id: string })[];
  isAdmin: boolean;
  onCreateTicket: () => void;
  onSelectTicket: (ticketId: string) => void;
  disableCreateTicket?: boolean;
}

const statusColors: Record<TicketStatus, string> = {
  'open': 'bg-blue-500',
  'in-progress': 'bg-yellow-500',
  'resolved': 'bg-green-500',
  'closed': 'bg-gray-500',
};

const priorityColors: Record<TicketPriority, string> = {
  'low': 'bg-gray-400',
  'medium': 'bg-blue-400',
  'high': 'bg-orange-400',
  'urgent': 'bg-red-500',
};

export function TicketList({ tickets, dashboards, isAdmin, onCreateTicket, onSelectTicket, disableCreateTicket }: TicketListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterDashboard, setFilterDashboard] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket => {
      // Search filter
      const matchesSearch =
        ticket.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.description.toLowerCase().includes(searchQuery.toLowerCase());

      // Status filter
      const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus;

      // Priority filter
      const matchesPriority = filterPriority === 'all' || ticket.priority === filterPriority;

      // Dashboard filter
      const matchesDashboard = filterDashboard === 'all' || ticket.dashboardId === filterDashboard;

      // Category filter
      const matchesCategory = filterCategory === 'all' || ticket.category === filterCategory;

      return matchesSearch && matchesStatus && matchesPriority && matchesDashboard && matchesCategory;
    });
  }, [tickets, searchQuery, filterStatus, filterPriority, filterDashboard, filterCategory]);

  const getDashboardName = (dashboardId?: string) => {
    if (!dashboardId) return 'General';
    const dashboard = dashboards.find(d => d.id === dashboardId);
    return dashboard ? `${dashboard.platformPageName} (${dashboard.platform})` : 'Unknown';
  };

  return (
    <Card className='p-2'>
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TicketIcon className="h-5 w-5" />
              Support Tickets
            </CardTitle>
            <CardDescription>
              {isAdmin ? 'Manage client support requests' : 'Track your support requests'}
            </CardDescription>
          </div>
          <Button onClick={onCreateTicket} disabled={disableCreateTicket} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            New Ticket
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Search and Filters */}
        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger>
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="bug">Bug</SelectItem>
                <SelectItem value="feature-request">Feature Request</SelectItem>
                <SelectItem value="content-change">Content Change</SelectItem>
                <SelectItem value="question">Question</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterDashboard} onValueChange={setFilterDashboard}>
              <SelectTrigger>
                <SelectValue placeholder="Dashboard" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dashboards</SelectItem>
                {dashboards.map((dashboard) => (
                  <SelectItem key={dashboard.id} value={dashboard.id}>
                    {dashboard.platformPageName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Ticket List */}
        <div className="space-y-2">
          {filteredTickets.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <TicketIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No tickets found</p>
            </div>
          ) : (
            filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => onSelectTicket(ticket.id!)}
                className="border rounded-none p-3 sm:p-4 hover:bg-muted/50 cursor-pointer transition-colors"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm sm:text-base">{ticket.title}</h3>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`${statusColors[ticket.status]} text-white text-xs`}>
                        {ticket.status}
                      </Badge>
                      <Badge className={`${priorityColors[ticket.priority]} text-white text-xs`}>
                        {ticket.priority}
                      </Badge>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                    {ticket.description}
                  </p>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2 sm:gap-4 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-xs w-fit">
                      {ticket.category}
                    </Badge>
                    {ticket.dashboardId && (
                      <span className="truncate">
                        Dashboard: {getDashboardName(ticket.dashboardId)}
                      </span>
                    )}
                    <span className="whitespace-nowrap">
                      Created {formatDistanceToNow(ticket.createdAt, { addSuffix: true })}
                    </span>
                    <span className="truncate">
                      by {ticket.createdByName}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
