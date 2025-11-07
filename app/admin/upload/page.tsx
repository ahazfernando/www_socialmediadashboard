'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getAllClients, getDashboards } from '@/lib/firebase/firestore';
import { getCurrentUser } from '@/lib/firebase/auth';
import type { Client, Dashboard } from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { ArrowLeft, FileUp } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { logout } from '@/lib/firebase/auth';

const facebookFileKeys = [
  { key: 'postsFile', label: 'Posts CSV' },
  { key: 'viewsFile', label: 'Views CSV' },
  { key: 'viewersFile', label: 'Viewers CSV' },
  { key: 'interactionsFile', label: 'Interactions CSV' },
  { key: 'followsFile', label: 'Follows CSV' },
  { key: 'linkClicksFile', label: 'Link Clicks CSV' },
  { key: 'visitsFile', label: 'Visits CSV' },
];

const instagramFileKeys = [
  { key: 'postsFile', label: 'Posts CSV' },
  { key: 'viewsFile', label: 'Views CSV' },
  { key: 'reachFile', label: 'Reach CSV' },
  { key: 'interactionsFile', label: 'Interactions CSV' },
  { key: 'followsFile', label: 'Follows CSV' },
  { key: 'linkClicksFile', label: 'Link Clicks CSV' },
  { key: 'visitsFile', label: 'Visits CSV' },
];

const linkedinFileKeys = [
  { key: 'contentFile', label: 'Content CSV' },
  { key: 'followersFile', label: 'Followers CSV' },
  { key: 'visitorsFile', label: 'Visitors CSV' },
];

export default function AdminUploadPage() {
  const router = useRouter();
  const [clients, setClients] = useState<(Client & { id: string })[]>([]);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedDashboardId, setSelectedDashboardId] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<'facebook' | 'instagram' | 'linkedin' | null>(null);

  const [files, setFiles] = useState<Record<string, File | null>>({
    postsFile: null,
    viewsFile: null,
    viewersFile: null,
    reachFile: null,
    interactionsFile: null,
    followsFile: null,
    linkClicksFile: null,
    visitsFile: null,
    // LinkedIn files
    contentFile: null,
    followersFile: null,
    visitorsFile: null,
  });
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Date range for LinkedIn (required since filename doesn't contain dates)
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    if (selectedClientId) {
      loadDashboards(selectedClientId);
    }
  }, [selectedClientId]);

  useEffect(() => {
    if (selectedDashboardId) {
      const dashboard = dashboards.find((d) => d.id === selectedDashboardId);

      if (dashboard) {
        setSelectedPlatform(dashboard.platform);
        // Clear files and dates when switching platforms
        setFiles({
          postsFile: null,
          viewsFile: null,
          viewersFile: null,
          reachFile: null,
          interactionsFile: null,
          followsFile: null,
          linkClicksFile: null,
          visitsFile: null,
          contentFile: null,
          followersFile: null,
          visitorsFile: null,
        });
        setStartDate('');
        setEndDate('');
      }
    } else {
      setSelectedPlatform(null);
    }
  }, [selectedDashboardId, dashboards]);

  const loadClients = async () => {
    const clientsList = await getAllClients();
    setClients(clientsList);
  };

  const loadDashboards = async (clientId: string) => {
    const dashboardsList = await getDashboards(clientId);
    setDashboards(dashboardsList);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    sortAndSetFiles(droppedFiles);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      sortAndSetFiles(selectedFiles);
    }
  };

  const sortAndSetFiles = (filesToSort: File[]) => {
    const newFiles: Record<string, File | null> = {};

    filesToSort.forEach((file) => {
      const name = file.name.toLowerCase();

      // LinkedIn files (check first as they have unique patterns)
      if (name.includes('content') && !name.includes('post')) {
        newFiles.contentFile = file;
      } else if (name.includes('followers')) {
        newFiles.followersFile = file;
      } else if (name.includes('visitors')) {
        newFiles.visitorsFile = file;
      }
      // Facebook/Instagram files
      else if (name.includes('views') && !name.includes('video')) {
        newFiles.viewsFile = file;
      } else if (name.includes('viewers')) {
        newFiles.viewersFile = file;
      } else if (name.includes('reach')) {
        newFiles.reachFile = file;
      } else if (name.includes('interactions')) {
        newFiles.interactionsFile = file;
      } else if (name.includes('follows')) {
        newFiles.followsFile = file;
      } else if (name.includes('link clicks') || name.includes('link_clicks')) {
        newFiles.linkClicksFile = file;
      } else if (name.includes('visits')) {
        newFiles.visitsFile = file;
      } else {
        newFiles.postsFile = file;
      }
    });

    setFiles(prev => ({ ...prev, ...newFiles }));
  };

  const handleUpload = async () => {
    if (!selectedClientId || !selectedDashboardId || !selectedPlatform) {
      setMessage({ type: 'error', text: 'Please select a client and dashboard' });
      return;
    }

    // Determine required files and endpoint based on platform
    let requiredFileKeys: string[];
    let uploadEndpoint: string;

    if (selectedPlatform === 'linkedin') {
      requiredFileKeys = linkedinFileKeys.map(f => f.key);
      uploadEndpoint = '/api/upload-linkedin';

      // Validate date range for LinkedIn
      if (!startDate || !endDate) {
        setMessage({ type: 'error', text: 'Please select start and end dates for LinkedIn reports' });
        return;
      }

      // Validate date order
      if (new Date(startDate) > new Date(endDate)) {
        setMessage({ type: 'error', text: 'Start date must be before end date' });
        return;
      }
    } else if (selectedPlatform === 'instagram') {
      requiredFileKeys = instagramFileKeys.map(f => f.key);
      uploadEndpoint = '/api/upload';
    } else {
      requiredFileKeys = facebookFileKeys.map(f => f.key);
      uploadEndpoint = '/api/upload';
    }

    const missingFiles = requiredFileKeys.filter((fileType) => !files[fileType]);

    if (missingFiles.length > 0) {
      setMessage({ type: 'error', text: `Missing files: ${missingFiles.join(', ')}` });
      return;
    }

    setUploading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append('clientId', selectedClientId);
      formData.append('dashboardId', selectedDashboardId);

      // Only append platform for Facebook/Instagram (LinkedIn doesn't need it)
      if (selectedPlatform !== 'linkedin') {
        formData.append('platform', selectedPlatform);
      } else {
        // Append date range for LinkedIn
        formData.append('startDate', startDate);
        formData.append('endDate', endDate);
      }

      Object.entries(files).forEach(([key, file]) => {
        if (file && requiredFileKeys.includes(key)) {
          formData.append(key, file);
        }
      });

      const user = getCurrentUser();
      if (!user) {
        setMessage({ type: 'error', text: 'You must be logged in to upload files' });
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(uploadEndpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      setMessage({ type: 'success', text: 'Weekly report uploaded successfully!' });
      
      setFiles({});
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Upload failed' });
    } finally {
      setUploading(false);
    }
  };


  const currentFileKeys = selectedPlatform === 'linkedin'
    ? linkedinFileKeys
    : selectedPlatform === 'instagram'
    ? instagramFileKeys
    : facebookFileKeys;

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
          <div className="max-w-5xl mx-auto">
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
                  <FileUp className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold">Upload Weekly Report</h1>
                  <p className="text-muted-foreground mt-1">Upload performance data for client dashboards</p>
                </div>
              </div>
            </div>

            <Card>
          <CardHeader>
            <CardTitle>Select Client and Dashboard</CardTitle>
            <CardDescription>Choose the client and dashboard for past weekly report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Client</label>
              <Select
                value={selectedClientId}
                onValueChange={(value) => {
                  setSelectedClientId(value);
                  setSelectedDashboardId('');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.clientName || client.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedClientId && (
              <div>
                <label className="block text-sm font-medium mb-2">Dashboard</label>
                <Select
                  value={selectedDashboardId}
                  onValueChange={setSelectedDashboardId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a dashboard" />
                  </SelectTrigger>
                  <SelectContent>
                    {dashboards.map((dashboard) => (
                      <SelectItem key={dashboard.id} value={dashboard.id}>
                        {dashboard.platformPageName} ({dashboard.platform})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </CardContent>
        </Card>

        {selectedDashboardId && selectedPlatform === 'linkedin' && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Date Range</CardTitle>
              <CardDescription>
                LinkedIn CSV files don't contain date information in their filenames. Please specify the date range for this report.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2 border rounded-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2 border rounded-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500">
                💡 Tip: Your LinkedIn CSV data should match this date range (typically 7 days)
              </p>
            </CardContent>
          </Card>
        )}

        {selectedDashboardId && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Upload CSV Files</CardTitle>
              <CardDescription>
                Drag and drop all {selectedPlatform === 'linkedin' ? '3' : '7'} CSV files for <strong className="text-blue-600 uppercase">{selectedPlatform}</strong>, or click to select them.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-input')?.click()}
                className={`border-2 border-dashed rounded-none p-8 text-center cursor-pointer transition-colors ${
                  isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <p className="text-gray-500">Drag and drop files here, or click to select</p>
                <input
                  id="file-input"
                  type="file"
                  multiple
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileInputChange}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                {currentFileKeys.map(({ key, label }) => (
                  <div
                    key={key}
                    className={`p-3 border rounded-none ${
                      files[key] ? 'border-green-500 bg-green-50' : 'border-gray-300'
                    }`}
                  >
                    <p className="font-medium text-sm">{label}</p>
                    <p className="text-xs text-gray-600 truncate">
                      {files[key] ? files[key]?.name : 'Missing'}
                    </p>
                  </div>
                ))}
              </div>

              {message && (
                <div
                  className={`p-3 rounded-none ${
                    message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}
                >
                  {message.text}
                </div>
              )}

              <Button onClick={handleUpload} disabled={uploading} className="w-full">
                {uploading ? (
                  <div className="flex items-center gap-2">
                    <LoadingSpinner size="sm" className="border-white border-t-transparent" />
                  </div>
                ) : (
                  'Upload Weekly Report'
                )}
              </Button>
            </CardContent>
          </Card>
        )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}