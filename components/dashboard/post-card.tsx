'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Post } from '@/lib/types/firestore';
import { format } from 'date-fns';
import { getPostThumbnailUrl } from '@/lib/utils/cloudinary';

interface PostCardProps {
  post: Post;
  platform?: 'facebook' | 'instagram' | 'linkedin';
}

export function PostCard({ post, platform = 'facebook' }: PostCardProps) {
  const platformName = platform === 'instagram' ? 'Instagram' : platform === 'linkedin' ? 'LinkedIn' : 'Facebook';
  const [imageError, setImageError] = useState(false);
  const imageUrl = post.cloudinaryMediaId ? getPostThumbnailUrl(post.cloudinaryMediaId) : null;

  return (
    <Card className="flex flex-col h-full overflow-hidden">
      {/* Display Cloudinary image if available */}
      {imageUrl && !imageError && (
        <div className="relative w-full h-48 bg-gray-100">
          <img
            src={imageUrl}
            alt="Post content"
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
            loading="lazy"
          />
        </div>
      )}

      <CardHeader>
        <CardDescription>
          {post.publishTime ? format(new Date(post.publishTime), 'MMM d, yyyy @ h:mm a') : 'No date'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 flex-grow">
        <p className="text-sm text-gray-700 max-h-24 overflow-y-auto border p-2 rounded-none bg-gray-50">
          {post.text}
        </p>
        <div className="grid grid-cols-3 gap-4 text-center pt-2">
          <div>
            <p className="font-bold text-xl">{post.views.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Views</p>
          </div>
          <div>
            <p className="font-bold text-xl">{post.reach.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Reach</p>
          </div>
          <div>
            <p className="font-bold text-xl">{post.engagements.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Engagements</p>
          </div>
        </div>
        {post.videoViews != null && (
          <div className="grid grid-cols-3 gap-4 text-center pt-2">
            <div>
              <p className="font-bold text-xl">{post.videoViews.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Video Views</p>
            </div>
            <div>
              <p className="font-bold text-xl">{post.secondsViewed?.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Seconds Viewed</p>
            </div>
            <div>
              <p className="font-bold text-xl">{post.averageSecondsViewed?.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Avg. Seconds</p>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <a
          href={post.permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline text-sm font-medium"
        >
          View on {platformName}
        </a>
      </CardFooter>
    </Card>
  );
}
