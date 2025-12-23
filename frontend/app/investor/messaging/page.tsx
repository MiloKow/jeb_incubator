"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { UserProfileModal } from "@/components/ui/user-profile-modal";
import {
  MessageSquare,
  Send,
  Building2,
  Clock,
  Users
} from "lucide-react";
import { API_BASE_URL } from '@/lib/config';

interface Message {
  id: number;
  content: string;
  sender_id: number;
  sender_name: string;
  sender_role: string;
  created_at: string;
  is_read: boolean;
}

interface Conversation {
  id: number;
  startup_id: number;
  investor_id: number;
  subject: string;
  startup_name: string;
  investor_name: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
  messages?: Message[];
}

function InvestorMessagingContent() {
  const { token, user } = useAuth();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // États pour le modal de profil utilisateur
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  // Fonction pour ouvrir le profil utilisateur
  const openUserProfile = (userId: number) => {
    setSelectedUserId(userId);
    setIsProfileModalOpen(true);
  };

  // Composant pour afficher un nom d'utilisateur cliquable
  const ClickableUserName = ({ userId, name, role }: { userId: number; name: string; role?: string }) => (
    <button
      onClick={() => openUserProfile(userId)}
      className="text-blue-600 hover:text-blue-800 hover:underline font-medium"
      title={`View ${name}'s profile`}
    >
      {name}
      {role && <span className="text-xs text-gray-500 ml-1">({role})</span>}
    </button>
  );

  // Fetch conversations
  const fetchConversations = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/conversations`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setConversations(data);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Fetch conversation messages
  const fetchConversationMessages = useCallback(async (conversationId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedConversation(data);

        // Mark all messages as read
        await fetch(`${API_BASE_URL}/conversations/${conversationId}/read-all`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error('Error fetching conversation messages:', error);
    }
  }, [token]);

  // Send message
  const sendMessage = async () => {
    console.log('sendMessage called (investor)', {
      newMessage: newMessage.trim(),
      selectedConversation: selectedConversation?.id,
      sending
    });

    if (!newMessage.trim() || !selectedConversation || sending) {
      console.log('sendMessage blocked (investor):', {
        hasMessage: !!newMessage.trim(),
        hasConversation: !!selectedConversation,
        isSending: sending
      });
      return;
    }

    setSending(true);
    try {
      console.log('Sending message to conversation (investor):', selectedConversation.id);
      const response = await fetch(`${API_BASE_URL}/conversations/${selectedConversation.id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: newMessage.trim(),
          message_type: 'text',
        }),
      });

      console.log('Send message response (investor):', response.status, response.ok);

      if (response.ok) {
        const newMsg = await response.json();
        console.log('New message received (investor):', newMsg);
        setSelectedConversation(prev => prev ? {
          ...prev,
          messages: [...(prev.messages || []), newMsg]
        } : null);
        setNewMessage("");
        fetchConversations(); // Refresh conversation list
      } else {
        const errorData = await response.json();
        console.error('Failed to send message (investor):', errorData);
      }
    } catch (error) {
      console.error('Error sending message (investor):', error);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Auto-select conversation from URL parameter
  useEffect(() => {
    const conversationId = searchParams.get('conversation');
    if (conversationId && conversations.length > 0) {
      const targetConversation = conversations.find(conv => conv.id === parseInt(conversationId));
      if (targetConversation) {
        fetchConversationMessages(parseInt(conversationId));
      }
    }
  }, [searchParams, conversations, fetchConversationMessages]);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <ProtectedRoute requiredRole="investor">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="h-96 bg-gray-200 rounded"></div>
              <div className="lg:col-span-2 h-96 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requiredRole="investor">
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Messaging
          </h1>
          <p className="text-gray-600 mt-2">
            Connect with startups and founders.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Conversations List */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Conversations
                {conversations.length > 0 && (
                  <Badge variant="secondary">{conversations.length}</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[600px] overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No conversations yet</p>
                    <p className="text-sm">Invest in projects to start conversations with founders</p>
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                        selectedConversation?.id === conv.id ? 'bg-blue-50 border-blue-200' : ''
                      }`}
                      onClick={() => fetchConversationMessages(conv.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] text-white">
                              <Building2 className="h-4 w-4" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <h4 className="font-semibold text-sm">{conv.startup_name}</h4>
                            <p className="text-xs text-gray-500 truncate max-w-32">
                              {conv.last_message || 'No messages yet'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {conv.unread_count > 0 && (
                            <Badge className="bg-red-500 text-white text-xs">
                              {conv.unread_count}
                            </Badge>
                          )}
                          {conv.last_message_at && (
                            <p className="text-xs text-gray-400 mt-1">
                              <Clock className="h-3 w-3 inline mr-1" />
                              {formatTime(conv.last_message_at)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Chat Area */}
          <Card className="lg:col-span-2">
            {selectedConversation ? (
              <>
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    {selectedConversation.startup_name}
                  </CardTitle>
                  <p className="text-sm text-gray-600">{selectedConversation.subject}</p>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="h-[500px] p-4 overflow-y-auto">
                    {selectedConversation.messages && selectedConversation.messages.length > 0 ? (
                      <div className="space-y-4">
                        {selectedConversation.messages.map((message) => (
                          <div
                            key={message.id}
                            className={`flex ${
                              message.sender_id === user?.id ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            <div
                              className={`max-w-[70%] rounded-lg p-3 ${
                                message.sender_id === user?.id
                                  ? 'bg-gradient-to-r from-[#F18585] to-[#CB90F1] text-white'
                                  : 'bg-gray-100 text-gray-900'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs">
                                  {message.sender_id === user?.id ? (
                                    <span className="font-medium text-white">
                                      {message.sender_name}
                                    </span>
                                  ) : (
                                    <ClickableUserName
                                      userId={message.sender_id}
                                      name={message.sender_name}
                                      role={message.sender_role}
                                    />
                                  )}
                                </span>
                                <Badge
                                  variant="outline"
                                  className={`text-xs ${
                                    message.sender_id === user?.id ? 'border-white/50 text-white' : ''
                                  }`}
                                >
                                  {message.sender_role}
                                </Badge>
                              </div>
                              <p className="text-sm">{message.content}</p>
                              <p className={`text-xs mt-2 ${
                                message.sender_id === user?.id ? 'text-white/70' : 'text-gray-500'
                              }`}>
                                {formatTime(message.created_at)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 py-12">
                        <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>No messages yet</p>
                        <p className="text-sm">Start the conversation below</p>
                      </div>
                    )}
                  </div>
                  <div className="border-t p-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Type your message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            sendMessage();
                          }
                        }}
                        disabled={sending}
                      />
                      <Button
                        onClick={sendMessage}
                        disabled={sending || !newMessage.trim()}
                        className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </>
            ) : (
              <CardContent className="flex items-center justify-center h-[600px]">
                <div className="text-center text-gray-500">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Select a conversation to start messaging</p>
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      </div>

      {/* Modal de profil utilisateur */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        userId={selectedUserId}
      />
    </ProtectedRoute>
  );
}

export default function InvestorMessagingPage() {
  return (
    <Suspense fallback={
      <ProtectedRoute requiredRole="investor">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="h-96 bg-gray-200 rounded"></div>
              <div className="lg:col-span-2 h-96 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    }>
      <InvestorMessagingContent />
    </Suspense>
  );
}
