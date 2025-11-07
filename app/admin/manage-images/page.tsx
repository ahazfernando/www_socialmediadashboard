'use client';

import { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAllClients, getDashboards, getWeeklyReports } from '@/lib/firebase/firestore';
import { getCurrentUser, logout } from '@/lib/firebase/auth';
import { useRouter } from 'next/navigation';
import { getPostThumbnailUrl, extractMediaId, isValidCloudinaryMediaId } from '@/lib/utils/cloudinary';
import type { Client, Dashboard, WeeklyReport, Post } from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { ArrowLeft, Image as ImageIcon } from 'lucide-react';
import { Header } from '@/components/layout/header';

interface PostWithContext extends Post {
  clientId: string;
  clientName: string;
  dashboardId: string;
  dashboardName: string;
  reportId: string;
  reportName: string;
}

export default function ManageImagesPage() {
  const [clients, setClients] = useState<(Client & { id: string })[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedDashboardId, setSelectedDashboardId] = useState('');
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [posts, setPosts] = useState<PostWithContext[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [mediaIdInput, setMediaIdInput] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const router = useRouter();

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
      loadPosts(selectedClientId, selectedDashboardId);
    } else {
      setPosts([]);
    }
  }, [selectedClientId, selectedDashboardId]);

  const loadClients = async () => {
    const clientsList = await getAllClients();
    setClients(clientsList);
  };

  const loadDashboards = async (clientId: string) => {
    const dashboardsList = await getDashboards(clientId);
    // Filter only Facebook and Instagram dashboards (LinkedIn doesn't have posts)
    const fbIgDashboards = dashboardsList.filter(
      d => d.platform === 'facebook' || d.platform === 'instagram'
    );
    setDashboards(fbIgDashboards);
  };

  const loadPosts = async (clientId: string, dashboardId: string) => {
    setLoading(true);
    try {
      const reports = await getWeeklyReports(clientId, dashboardId);
      const client = clients.find(c => c.id === clientId);
      const dashboard = dashboards.find(d => d.id === dashboardId);

      const allPosts: PostWithContext[] = [];

      reports.forEach(report => {
        if (report.posts && report.posts.length > 0) {
          report.posts.forEach(post => {
            allPosts.push({
              ...post,
              clientId,
              clientName: client?.clientName || 'Unknown',
              dashboardId,
              dashboardName: dashboard?.platformPageName || 'Unknown',
              reportId: report.id,
              reportName: report.reportName,
            });
          });
        }
      });

      // Sort by publish time (newest first)
      allPosts.sort((a, b) => new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime());

      setPosts(allPosts);

      // Initialize media ID inputs with existing values
      const initialInputs: Record<string, string> = {};
      allPosts.forEach(post => {
        if (post.cloudinaryMediaId) {
          initialInputs[post.postId] = post.cloudinaryMediaId;
        }
      });
      setMediaIdInput(initialInputs);
    } catch (error) {
      console.error('Error loading posts:', error);
      setMessage({ type: 'error', text: 'Failed to load posts' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMediaId = async (post: PostWithContext) => {
    const mediaId = mediaIdInput[post.postId]?.trim() || '';

    // Validate media ID if provided
    if (mediaId && !isValidCloudinaryMediaId(mediaId)) {
      setMessage({ type: 'error', text: 'Invalid Cloudinary media ID format' });
      return;
    }

    setSaving(prev => ({ ...prev, [post.postId]: true }));
    setMessage(null);

    try {
      const user = getCurrentUser();
      if (!user) {
        setMessage({ type: 'error', text: 'You must be logged in' });
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch('/api/update-post-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          clientId: post.clientId,
          dashboardId: post.dashboardId,
          reportId: post.reportId,
          postId: post.postId,
          cloudinaryMediaId: mediaId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update post image');
      }

      setMessage({ type: 'success', text: 'Post image updated successfully!' });
      setEditingPostId(null);

      // Update local state
      setPosts(prev =>
        prev.map(p =>
          p.postId === post.postId ? { ...p, cloudinaryMediaId: mediaId || undefined } : p
        )
      );
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update post image' });
    } finally {
      setSaving(prev => ({ ...prev, [post.postId]: false }));
    }
  };

  const handleInputChange = (postId: string, value: string) => {
    // Auto-extract media ID from full Cloudinary URL
    const extractedId = extractMediaId(value);
    setMediaIdInput(prev => ({ ...prev, [postId]: extractedId }));
  };

  const filteredPosts = posts.filter(post =>
    post.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.reportName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleBack = () => {
    router.push('/admin');
  };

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
                  <ImageIcon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Manage Post Images</h1>
                  <p className="text-muted-foreground mt-1">Add Cloudinary media IDs to display images for posts</p>
                </div>
              </div>
            </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filter Posts</CardTitle>
            <CardDescription>Select client and dashboard to view posts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Client</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => {
                    setSelectedClientId(e.target.value);
                    setSelectedDashboardId('');
                  }}
                  className="w-full px-4 py-2 border rounded-none"
                >
                  <option value="">Select a client</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.clientName || client.id}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Dashboard</label>
                <select
                  value={selectedDashboardId}
                  onChange={(e) => setSelectedDashboardId(e.target.value)}
                  className="w-full px-4 py-2 border rounded-none"
                  disabled={!selectedClientId}
                >
                  <option value="">Select a dashboard</option>
                  {dashboards.map(dashboard => (
                    <option key={dashboard.id} value={dashboard.id}>
                      {dashboard.platformPageName} ({dashboard.platform})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedDashboardId && (
              <div>
                <label className="block text-sm font-medium mb-2">Search Posts</label>
                <input
                  type="text"
                  placeholder="Search by post text or report name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border rounded-none"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {message && (
          <div
            className={`mb-4 p-4 rounded-none ${
              message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}
          >
            {message.text}
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <LoadingSpinner size="lg" />
            <p className="text-sm text-muted-foreground">Loading posts...</p>
          </div>
        )}

        {!loading && selectedDashboardId && filteredPosts.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center text-gray-500">
              No posts found. Try adjusting your filters or search term.
            </CardContent>
          </Card>
        )}

        {!loading && filteredPosts.length > 0 && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Showing {filteredPosts.length} post{filteredPosts.length !== 1 ? 's' : ''}
            </p>

            {filteredPosts.map((post, index) => (
              <Card key={`${post.reportId}-${post.postId}-${index}`}>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* Image Preview */}
                    <div className="md:col-span-2">
                      {(() => {
                        const mediaId = mediaIdInput[post.postId] || post.cloudinaryMediaId;
                        const imageUrl = mediaId ? getPostThumbnailUrl(mediaId) : null;

                        if (imageUrl) {
                          return (
                            <img
                              src={imageUrl}
                              alt="Post"
                              className="w-full h-32 object-cover rounded-none"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                              }}
                            />
                          );
                        }

                        return (
                          <div className="w-full h-32 bg-gray-200 rounded-none flex items-center justify-center">
                            <span className="text-gray-500 text-xs">
                              {mediaId ? 'Cloud name not set' : 'No image'}
                            </span>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Post Info */}
                    <div className="md:col-span-6">
                      <p className="text-xs text-gray-500 mb-1">
                        {post.reportName} • {new Date(post.publishTime).toLocaleDateString()}
                      </p>
                      <p className="text-sm line-clamp-3 mb-2">{post.text}</p>
                      <div className="flex gap-4 text-xs text-gray-600">
                        <span>👁️ {post.views.toLocaleString()} views</span>
                        <span>❤️ {post.reactions.toLocaleString()} reactions</span>
                        <span>💬 {post.comments.toLocaleString()} comments</span>
                      </div>
                    </div>

                    {/* Media ID Input */}
                    <div className="md:col-span-4">
                      <label className="block text-sm font-medium mb-2">
                        Cloudinary Media ID
                        {post.cloudinaryMediaId && !editingPostId && (
                          <span className="ml-2 text-xs text-green-600">✓ Set</span>
                        )}
                      </label>
                      {editingPostId === post.postId ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={mediaIdInput[post.postId] || ''}
                            onChange={(e) => handleInputChange(post.postId, e.target.value)}
                            placeholder="Enter media ID or paste full URL"
                            className="w-full px-3 py-2 text-sm border rounded-none"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleSaveMediaId(post)}
                              disabled={saving[post.postId]}
                            >
                              {saving[post.postId] ? 'Saving...' : 'Save'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingPostId(null);
                                setMediaIdInput(prev => ({
                                  ...prev,
                                  [post.postId]: post.cloudinaryMediaId || '',
                                }));
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-sm text-gray-600 truncate">
                            {post.cloudinaryMediaId || 'Not set'}
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingPostId(post.postId)}
                          >
                            {post.cloudinaryMediaId ? 'Edit' : 'Add Image'}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
