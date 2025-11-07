'use client';

import { ProtectedRoute } from '@/components/auth/protected-route';
import { TicketList } from '@/components/dashboard/ticket-list';
import { TicketDetail } from '@/components/dashboard/ticket-detail';
import { CreateTicketDialog } from '@/components/dashboard/create-ticket-dialog';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { Header } from '@/components/layout/header';
import { useState, useEffect } from 'react';
import { getCurrentUser, getUserData } from '@/lib/firebase/auth';
import { getDashboards, subscribeToTickets, getTicket, getAllClients } from '@/lib/firebase/firestore';
import { logout } from '@/lib/firebase/auth';
import { useRouter } from 'next/navigation';
import type { Dashboard, User, Ticket, Client } from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function CommunicationPage() {
  const [userData, setUserData] = useState<User | null>(null);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [selectedDashboard, setSelectedDashboard] = useState<string>('');
  const [tickets, setTickets] = useState<(Ticket & { id: string })[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<(Ticket & { id: string }) | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<(Client & { id: string })[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const router = useRouter();

  useEffect(() => {
    const loadUserData = async () => {
      const user = getCurrentUser();
      if (user) {
        const data = await getUserData(user.uid);
        setUserData(data);

        if (data?.role === 'client' && data.clientId) {
          const dashboardsList = await getDashboards(data.clientId);
          setDashboards(dashboardsList);
          if (dashboardsList.length > 0) {
            setSelectedDashboard(dashboardsList[0].id);
          }
          setSelectedClientId(data.clientId);
        } else if (data?.role === 'admin') {
          const clientsList = await getAllClients();
          setClients(clientsList);
          if (clientsList.length > 0) {
            setSelectedClientId(clientsList[0].id);
          }
        }
      }
    };
    loadUserData();
  }, []);

  // Load dashboards when admin selects a client
  useEffect(() => {
    const loadDashboards = async () => {
      if (userData?.role === 'admin' && selectedClientId) {
        const dashboardsList = await getDashboards(selectedClientId);
        setDashboards(dashboardsList);
      }
    };
    loadDashboards();
  }, [selectedClientId, userData]);

  // Subscribe to tickets
  useEffect(() => {
    if (!userData) return;

    const clientIdForQuery = userData.role === 'admin' ? null : (userData.clientId || null);

    const unsubscribe = subscribeToTickets(clientIdForQuery, (newTickets) => {
      setTickets(newTickets);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData]);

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

  if (!userData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['admin', 'client']}>
      <div className="flex flex-col min-h-screen">
        <SidebarProvider>
          <div className="flex flex-col lg:flex-row flex-1 min-h-screen">
            <AppSidebar
              userData={userData}
              dashboards={dashboards}
              selectedDashboard={selectedDashboard}
              onDashboardChange={setSelectedDashboard}
              className="hidden lg:flex"
            />
            <div className="flex flex-col flex-1 min-h-screen">
              <Header onLogout={handleLogout} showSidebarTrigger={true} showDashboardSwitcher={false} />
              <SidebarInset className="flex-1">
          <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6 pt-6">
            {/* Admin Client Selector */}
            {userData.role === 'admin' && !selectedTicket && (
              <div className="flex items-center gap-4 mb-4">
                <label className="text-sm font-medium">Viewing tickets for:</label>
                <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                  <SelectTrigger className="w-[300px]">
                    <SelectValue placeholder="Select client..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Clients</SelectItem>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.clientName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center min-h-[400px]">
                <LoadingSpinner size="lg" />
              </div>
            ) : selectedTicket ? (
              <TicketDetail
                ticket={selectedTicket}
                dashboards={dashboards}
                isAdmin={userData.role === 'admin'}
                userDisplayName={userData.displayName}
                onBack={handleBackToList}
              />
            ) : (
              <TicketList
                tickets={tickets}
                dashboards={dashboards}
                isAdmin={userData.role === 'admin'}
                onCreateTicket={() => setCreateDialogOpen(true)}
                onSelectTicket={handleSelectTicket}
              />
            )}

            {/* Create Ticket Dialog */}
            <CreateTicketDialog
              open={createDialogOpen}
              onOpenChange={setCreateDialogOpen}
              clientId={selectedClientId}
              dashboards={dashboards}
              userDisplayName={userData.displayName}
              isAdmin={userData.role === 'admin'}
            />
          </div>
              </SidebarInset>
            </div>
          </div>
        </SidebarProvider>
      </div>
    </ProtectedRoute>
  );
}
