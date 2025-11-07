'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import type { Dashboard, User } from '@/lib/types/firestore';

interface SidebarProps {
  userData: User | null;
  dashboards: (Dashboard & { id: string })[];
  selectedDashboard: string;
  onDashboardChange: (dashboardId: string) => void;
  onLogout: () => void;
}

export function Sidebar({
  userData,
  dashboards,
  selectedDashboard,
  onDashboardChange,
  onLogout,
}: SidebarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();

  const selectedDashboardData = dashboards.find(d => d.id === selectedDashboard);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-gray-800 text-white rounded-none"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          {isMobileMenuOpen ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          )}
        </svg>
      </button>

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-40 h-screen w-72 bg-gray-800 text-white
          transition-transform duration-300 ease-in-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-gray-700">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            {userData && (
              <p className="text-sm text-gray-400 mt-1">
                Welcome, {userData.displayName}
              </p>
            )}
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto py-6 px-4 space-y-6">
            {/* Client Role - Dashboard Selection */}
            {userData?.role === 'client' && dashboards.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-3">
                  Select Dashboard
                </label>
                <div className="space-y-2">
                  {dashboards.map((dashboard) => (
                    <button
                      key={dashboard.id}
                      onClick={() => {
                        onDashboardChange(dashboard.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`
                        w-full text-left px-4 py-3 rounded-none transition-colors
                        ${
                          selectedDashboard === dashboard.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        }
                      `}
                    >
                      <div className="font-medium">{dashboard.platformPageName}</div>
                      <div className="text-xs opacity-75 capitalize mt-1">
                        {dashboard.platform}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Current Dashboard Info */}
            {selectedDashboardData && (
              <div className="bg-gray-700 rounded-none p-4">
                <div className="text-xs font-semibold text-gray-400 uppercase mb-2">
                  Current Dashboard
                </div>
                <div className="font-medium">{selectedDashboardData.platformPageName}</div>
                <div className="text-xs text-gray-400 capitalize mt-1">
                  {selectedDashboardData.platform}
                </div>
              </div>
            )}

            {/* Admin Actions */}
            {userData?.role === 'admin' && (
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-3">
                  Admin Actions
                </label>
                <div className="space-y-2">
                  <Button
                    onClick={() => {
                      router.push('/admin/upload');
                      setIsMobileMenuOpen(false);
                    }}
                    variant="outline"
                    className="w-full justify-start bg-gray-700 hover:bg-gray-600 border-gray-600 text-white"
                  >
                    <svg
                      className="w-4 h-4 mr-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                    Upload Report
                  </Button>
                  <Button
                    onClick={() => {
                      router.push('/admin/manage-images');
                      setIsMobileMenuOpen(false);
                    }}
                    variant="outline"
                    className="w-full justify-start bg-gray-700 hover:bg-gray-600 border-gray-600 text-white"
                  >
                    <svg
                      className="w-4 h-4 mr-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    Manage Images
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Logout Button */}
          <div className="p-4 border-t border-gray-700">
            <Button
              onClick={() => {
                onLogout();
                setIsMobileMenuOpen(false);
              }}
              variant="ghost"
              className="w-full justify-start text-red-400 hover:text-red-300 hover:bg-gray-700"
            >
              <svg
                className="w-4 h-4 mr-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
}
