'use client';

import { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Header } from '@/components/layout/header';
import { TicketList } from '@/components/dashboard/ticket-list';
import { TicketDetail } from '@/components/dashboard/ticket-detail';
import { CreateTicketDialog } from '@/components/dashboard/create-ticket-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getAllClients, getDashboards, subscribeToTickets, getTicket } from '@/lib/firebase/firestore';
import { getCurrentUser, getUserData } from '@/lib/firebase/auth';
import { logout } from '@/lib/firebase/auth';
import { useRouter } from 'next/navigation';
import type { Client, Dashboard, Ticket, User } from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Ticket as TicketIcon, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AdminCommunicationsPage() {
  const [userData, setUserData] = useState<User | null>(null);
  const [clients, setClients] = useState<(Client & { id: string })[]>([]);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [tickets, setTickets] = useState<(Ticket & { id: string })[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<(Ticket & { id: string }) | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const router = useRouter();

  useEffect(() => {
    const loadData = async () => {
      const user = getCurrentUser();
      if (!user) {
        router.push('/login');
        return;
      }

      try {
        const data = await getUserData(user.uid);
        setUserData(data);

        const clientsList = await getAllClients();
        setClients(clientsList);
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [router]);

  // Load dashboards when client is selected
  useEffect(() => {
    const loadDashboards = async () => {
      if (selectedClientId && selectedClientId !== 'all') {
        const dashboardsList = await getDashboards(selectedClientId);
        setDashboards(dashboardsList);
      } else {
        setDashboards([]);
      }
    };
    loadDashboards();
  }, [selectedClientId]);

  // Subscribe to tickets
  useEffect(() => {
    if (!userData) return;

    // Admin sees all tickets
    const unsubscribe = subscribeToTickets(null, (newTickets) => {
      // Filter by selected client if one is selected
      const filteredTickets = selectedClientId && selectedClientId !== 'all'
        ? newTickets.filter(t => t.clientId === selectedClientId)
        : newTickets;
      setTickets(filteredTickets);
    });

    return () => unsubscribe();
  }, [userData, selectedClientId]);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleSelectTicket = async (ticketId: string) => {
    const ticket = await getTicket(ticketId);
    if (ticket) {
      setSelectedTicket(ticket);
    }
  };

  const handleBackToList = () => {
    setSelectedTicket(null);
  };

  if (loading || !userData) {
    return (
      <ProtectedRoute allowedRoles={['admin']}>
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <LoadingSpinner size="lg" />
          <p className="text-sm text-muted-foreground">Loading support tickets...</p>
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
            <div className="mb-6">
              <Button
                variant="ghost"
                onClick={() => router.push('/admin')}
                className="mb-4"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Admin Dashboard
              </Button>
              <div className="flex items-center gap-3">
                <div className="rounded-none bg-primary/10 p-3">
                  <TicketIcon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Support Tickets</h1>
                  <p className="text-muted-foreground mt-1">
                    Manage client support requests and tickets
                  </p>
                </div>
              </div>
            </div>

            {/* Client Filter */}
            {!selectedTicket && (
              <div className="flex items-center gap-4 mb-6">
                <label className="text-sm font-medium">Filter by client:</label>
                <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                  <SelectTrigger className="w-[300px]">
                    <SelectValue placeholder="All Clients" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Clients</SelectItem>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.clientName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Ticket View */}
            {selectedTicket ? (
              <TicketDetail
                ticket={selectedTicket}
                dashboards={dashboards}
                isAdmin={true}
                userDisplayName={userData.displayName}
                onBack={handleBackToList}
              />
            ) : (
              <TicketList
                tickets={tickets}
                dashboards={dashboards}
                isAdmin={true}
                onCreateTicket={() => setCreateDialogOpen(true)}
                onSelectTicket={handleSelectTicket}
                disableCreateTicket={selectedClientId === 'all'}
              />
            )}

            {/* Create Ticket Dialog */}
            <CreateTicketDialog
              open={createDialogOpen}
              onOpenChange={setCreateDialogOpen}
              clientId={selectedClientId || (clients[0]?.id || '')}
              dashboards={dashboards}
              userDisplayName={userData.displayName}
              isAdmin={true}
            />
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
