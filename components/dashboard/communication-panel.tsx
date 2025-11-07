'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, MessageSquare } from 'lucide-react';
import { sendMessage, subscribeToMessages, markMessageAsRead, getAllClients } from '@/lib/firebase/firestore';
import { getCurrentUser, getUserData } from '@/lib/firebase/auth';
import type { Message, User, Client } from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';

interface CommunicationPanelProps {
  clientId?: string; // Optional for admin view
}

export function CommunicationPanel({ clientId: propClientId }: CommunicationPanelProps) {
  const [messages, setMessages] = useState<(Message & { id: string })[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<User | null>(null);
  const [selectedClientId, setSelectedClientId] = useState(propClientId || '');
  const [clients, setClients] = useState<(Client & { id: string })[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadUserData = async () => {
      const user = getCurrentUser();
      if (user) {
        const data = await getUserData(user.uid);
        setUserData(data);

        // If admin, load all clients
        if (data?.role === 'admin') {
          const clientsList = await getAllClients();
          setClients(clientsList);
        }
      }
    };
    loadUserData();
  }, []);

  useEffect(() => {
    if (!userData) return;

    const effectiveClientId = userData.role === 'admin' ? selectedClientId : userData.clientId;
    if (!effectiveClientId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToMessages(effectiveClientId, (newMessages) => {
      setMessages(newMessages);
      setLoading(false);

      // Mark unread messages as read
      const currentUserId = getCurrentUser()?.uid;
      if (currentUserId) {
        newMessages.forEach((msg) => {
          if (!msg.readBy.includes(currentUserId)) {
            markMessageAsRead(msg.id, currentUserId);
          }
        });
      }
    });

    return () => unsubscribe();
  }, [userData, selectedClientId]);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !userData) return;

    const effectiveClientId = userData.role === 'admin' ? selectedClientId : userData.clientId;
    if (!effectiveClientId) return;

    setSending(true);
    try {
      const currentUser = getCurrentUser();
      if (!currentUser) return;

      await sendMessage({
        clientId: effectiveClientId,
        senderId: currentUser.uid,
        senderName: userData.displayName || 'Unknown',
        senderRole: userData.role,
        content: newMessage.trim(),
      });
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  if (!userData) {
    return (
      <Card>
        <CardContent className="py-8 flex items-center justify-center min-h-screen">
          <LoadingSpinner size="lg" />
        </CardContent>
      </Card>
    );
  }

  // Admin needs to select a client first
  if (userData.role === 'admin' && !selectedClientId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Communication
          </CardTitle>
          <CardDescription>Send messages to clients</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Select a client</label>
              <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a client..." />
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
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col h-[600px]">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Communication
            </CardTitle>
            <CardDescription>
              {userData.role === 'admin' ? 'Chat with client' : 'Messages from your account manager'}
            </CardDescription>
          </div>
          {userData.role === 'admin' && clients.length > 0 && (
            <Select value={selectedClientId} onValueChange={setSelectedClientId}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select client..." />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.clientName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-4 gap-4 min-h-0">
        {/* Messages Area */}
        <ScrollArea className="flex-1 pr-4 min-h-[400px]" ref={scrollRef}>
          {loading ? (
            <div className="flex justify-center items-center min-h-[400px]">
              <LoadingSpinner size="md" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-center py-8">
              <MessageSquare className="h-12 w-12 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No messages yet</p>
              <p className="text-xs text-muted-foreground">Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => {
                const isOwnMessage = message.senderId === getCurrentUser()?.uid;
                return (
                  <div
                    key={message.id}
                    className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-none px-4 py-2 ${
                        isOwnMessage
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold">
                          {message.senderName}
                        </span>
                        <span className="text-xs opacity-70">
                          {formatDistanceToNow(message.createdAt, { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="flex gap-2">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="resize-none"
            rows={2}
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
            className="h-full w-12 px-0"
          >
            {sending ? (
              <LoadingSpinner size="sm" className="border-white border-t-transparent" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
