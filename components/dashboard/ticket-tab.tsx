'use client';

import { useState, useEffect } from 'react';
import { TicketList } from './ticket-list';
import { TicketDetail } from './ticket-detail';
import { CreateTicketDialog } from './create-ticket-dialog';
import { subscribeToTickets, getTicket, getDashboards } from '@/lib/firebase/firestore';
import type { Ticket, Dashboard } from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface TicketTabProps {
  clientId: string;
  userDisplayName: string;
  isAdmin?: boolean;
  selectedDashboardId?: string; // Pre-select dashboard for ticket creation
}

export function TicketTab({ clientId, userDisplayName, isAdmin = false, selectedDashboardId }: TicketTabProps) {
  const [tickets, setTickets] = useState<(Ticket & { id: string })[]>([]);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<(Ticket & { id: string }) | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboards = async () => {
      try {
        const dashboardsList = await getDashboards(clientId);
        setDashboards(dashboardsList);
      } catch (error) {
        console.error('Error loading dashboards:', error);
      }
    };

    loadDashboards();
  }, [clientId]);

  useEffect(() => {
    if (!clientId && !isAdmin) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const clientIdForQuery = isAdmin ? null : clientId;

    const unsubscribe = subscribeToTickets(clientIdForQuery, (newTickets) => {
      const filteredTickets = isAdmin ? newTickets : newTickets.filter(t => t.clientId === clientId);
      setTickets(filteredTickets);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [clientId, isAdmin]);

  const handleSelectTicket = async (ticketId: string) => {
    const ticket = await getTicket(ticketId);
    if (ticket) {
      setSelectedTicket(ticket);
    }
  };

  const handleBackToList = () => {
    setSelectedTicket(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <>
      {selectedTicket ? (
        <TicketDetail
          ticket={selectedTicket}
          dashboards={dashboards}
          isAdmin={isAdmin}
          userDisplayName={userDisplayName}
          onBack={handleBackToList}
        />
      ) : (
        <TicketList
          tickets={tickets}
          dashboards={dashboards}
          isAdmin={isAdmin}
          onCreateTicket={() => setCreateDialogOpen(true)}
          onSelectTicket={handleSelectTicket}
        />
      )}

      <CreateTicketDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        clientId={clientId}
        dashboards={dashboards}
        userDisplayName={userDisplayName}
        isAdmin={isAdmin}
      />
    </>
  );
}
