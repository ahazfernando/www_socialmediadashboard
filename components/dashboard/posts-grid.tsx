'use client';

import { WeeklyReport, Post } from '@/lib/types/firestore';
import { PostCard } from './post-card';

interface PostsGridProps {
  reports: WeeklyReport[];
  platform?: 'facebook' | 'instagram' | 'linkedin';
}

export function PostsGrid({ reports, platform = 'facebook' }: PostsGridProps) {
  const allPosts: Post[] = reports.flatMap(report => report.posts);

  // Sort by publish time (newest first)
  allPosts.sort((a, b) => {
    if (!a.publishTime || !b.publishTime) return 0;
    return new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime();
  });

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-bold mb-4">Post Performance</h2>
      {allPosts.length === 0 ? (
        <p className="text-gray-500">No posts found for this period.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allPosts.map((post, index) => (
            <PostCard key={`${post.postId}-${index}`} post={post} platform={platform} />
          ))}
        </div>
      )}
    </div>
  );
}
