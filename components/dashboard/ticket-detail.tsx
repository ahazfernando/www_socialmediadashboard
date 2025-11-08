'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Send, Clock, User } from 'lucide-react';
import type { Ticket, TicketMessage, TicketStatus, TicketPriority, Dashboard } from '@/lib/types/firestore';
import { updateTicket, sendTicketMessage, subscribeToTicketMessages, getTicket } from '@/lib/firebase/firestore';
import { getCurrentUser } from '@/lib/firebase/auth';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { formatDistanceToNow, format } from 'date-fns';

interface TicketDetailProps {
  ticket: Ticket & { id: string };
  dashboards: (Dashboard & { id: string })[];
  isAdmin: boolean;
  userDisplayName: string;
  onBack: () => void;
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

export function TicketDetail({ ticket: initialTicket, dashboards, isAdmin, userDisplayName, onBack }: TicketDetailProps) {
  const [ticket, setTicket] = useState(initialTicket);
  const [messages, setMessages] = useState<(TicketMessage & { id: string })[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Subscribe to ticket updates
  useEffect(() => {
    if (!ticket.id) return;

    const pollTicket = async () => {
      const updatedTicket = await getTicket(ticket.id!);
      if (updatedTicket) {
        setTicket(updatedTicket);
      }
    };

    // Poll for updates every 2 seconds
    const interval = setInterval(pollTicket, 1000);

    return () => clearInterval(interval);
  }, [ticket.id]);

  useEffect(() => {
    if (!ticket.id) return;

    const unsubscribe = subscribeToTicketMessages(ticket.id, (newMessages) => {
      setMessages(newMessages);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [ticket.id]);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !ticket.id) return;

    setSending(true);
    try {
      const currentUser = getCurrentUser();
      if (!currentUser) return;

      await sendTicketMessage({
        ticketId: ticket.id,
        senderId: currentUser.uid,
        senderName: userDisplayName,
        senderRole: isAdmin ? 'admin' : 'client',
        content: newMessage.trim(),
      });
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!ticket.id) return;

    setUpdatingStatus(true);
    try {
      await updateTicket(ticket.id, { status: newStatus });
    } catch (error) {
      console.error('Error updating ticket status:', error);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePriorityChange = async (newPriority: TicketPriority) => {
    if (!ticket.id) return;

    try {
      await updateTicket(ticket.id, { priority: newPriority });
    } catch (error) {
      console.error('Error updating ticket priority:', error);
    }
  };

  const getDashboardName = (dashboardId?: string) => {
    if (!dashboardId) return 'General';
    const dashboard = dashboards.find(d => d.id === dashboardId);
    return dashboard ? `${dashboard.platformPageName} (${dashboard.platform})` : 'Unknown';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          <span className="hidden sm:inline">Back</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="space-y-4">
            <div className="flex flex-col gap-3">
              <CardTitle className="text-xl sm:text-2xl">{ticket.title}</CardTitle>
              <CardDescription className="text-sm">{ticket.description}</CardDescription>
            </div>

            {/* Ticket Metadata */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={`${statusColors[ticket.status]} text-white text-xs`}>
                {ticket.status}
              </Badge>
              <Badge className={`${priorityColors[ticket.priority]} text-white text-xs`}>
                {ticket.priority}
              </Badge>
              <Badge variant="outline" className="text-xs">{ticket.category}</Badge>
              {ticket.dashboardId && (
                <Badge variant="outline" className="text-xs">
                  {getDashboardName(ticket.dashboardId)}
                </Badge>
              )}
            </div>

            {/* Ticket Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4 border-t text-sm">
              <div>
                <p className="text-muted-foreground mb-1">Created by</p>
                <p className="font-medium">{ticket.createdByName}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Created</p>
                <p className="font-medium">{format(ticket.createdAt, 'MMM d, yyyy')}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Last updated</p>
                <p className="font-medium">{formatDistanceToNow(ticket.updatedAt, { addSuffix: true })}</p>
              </div>
              {ticket.resolvedAt && (
                <div>
                  <p className="text-muted-foreground mb-1">Resolved</p>
                  <p className="font-medium">{format(ticket.resolvedAt, 'MMM d, yyyy')}</p>
                </div>
              )}
            </div>

            {/* Admin Controls */}
            {isAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-4 border-t">
                <div>
                  <label className="text-xs sm:text-sm font-medium mb-2 block">Status</label>
                  <Select
                    value={ticket.status}
                    onValueChange={(value) => handleStatusChange(value as TicketStatus)}
                    disabled={updatingStatus}
                  >
                    <SelectTrigger className="text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs sm:text-sm font-medium mb-2 block">Priority</label>
                  <Select
                    value={ticket.priority}
                    onValueChange={(value) => handlePriorityChange(value as TicketPriority)}
                  >
                    <SelectTrigger className="text-sm">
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
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Messages Thread */}
          <div>
            <h3 className="text-sm sm:text-base font-semibold mb-3 sm:mb-4">Conversation</h3>
            <ScrollArea className="h-[300px] sm:h-[400px] border rounded-none p-3 sm:p-4" ref={scrollRef}>
              {loading ? (
                <div className="flex justify-center items-center h-full">
                  <LoadingSpinner size="md" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                  <p>No messages yet</p>
                  <p className="text-xs">Start the conversation below</p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {messages.map((message) => {
                    const isOwnMessage = message.senderId === getCurrentUser()?.uid;
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[80%] rounded-none px-3 sm:px-4 py-2 sm:py-3 ${
                            isOwnMessage
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
                            <User className="h-3 w-3 shrink-0" />
                            <span className="text-xs font-semibold truncate">
                              {message.senderName}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-xs shrink-0 ${isOwnMessage ? 'border-primary-foreground/50 text-primary-foreground' : ''}`}
                            >
                              {message.senderRole}
                            </Badge>
                          </div>
                          <p className="text-xs sm:text-sm whitespace-pre-wrap mb-1.5 sm:mb-2 break-words">{message.content}</p>
                          <div className="flex items-center gap-1 text-xs opacity-70">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span className="text-xs">
                              {formatDistanceToNow(message.createdAt, { addSuffix: true })}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Message Input */}
          {ticket.status !== 'closed' && (
            <div className="flex gap-2 items-end">
              <Textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                className="resize-none min-h-[40px] max-h-[120px]"
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
              />
              <Button
                onClick={handleSendMessage}
                disabled={sending || !newMessage.trim()}
                className="h-10 px-4 shrink-0"
              >
                {sending ? (
                  <LoadingSpinner size="sm" className="border-white border-t-transparent" />
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
