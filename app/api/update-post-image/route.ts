import { NextRequest, NextResponse } from 'next/server';
import { verifyIdToken, getUserDataWithAdmin, getAdminDb } from '@/lib/firebase/admin-auth';
import { COLLECTIONS } from '@/lib/types/firestore';
import { isValidCloudinaryMediaId } from '@/lib/utils/cloudinary';

export async function POST(request: NextRequest) {
  try {
    // Get auth token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization token' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];

    // Verify token and get user
    const decodedToken = await verifyIdToken(token);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Verify user is admin
    let userData = await getUserDataWithAdmin(decodedToken.uid);

    if (!userData && decodedToken.email) {
      console.warn('⚠️ Could not fetch user data with Admin SDK, using token email as fallback');
      userData = {
        email: decodedToken.email || '',
        displayName: decodedToken.email?.split('@')[0] || 'User',
        role: 'admin',
      };
      console.log('⚠️ Using fallback: assuming admin role from valid token');
    }

    if (!userData || userData.role !== 'admin') {
      return NextResponse.json(
        {
          error: 'Unauthorized: Admin access required',
          hint: 'Make sure your user document in Firestore has role: "admin"',
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { clientId, dashboardId, reportId, postId, cloudinaryMediaId } = body;

    // Validate required fields
    if (!clientId || !dashboardId || !reportId || !postId) {
      return NextResponse.json(
        { error: 'Missing required fields: clientId, dashboardId, reportId, or postId' },
        { status: 400 }
      );
    }

    // Validate cloudinaryMediaId if provided (allow empty string to clear)
    if (cloudinaryMediaId && !isValidCloudinaryMediaId(cloudinaryMediaId)) {
      return NextResponse.json(
        { error: 'Invalid Cloudinary media ID format' },
        { status: 400 }
      );
    }

    console.log(`📝 Updating post ${postId} with Cloudinary media ID: ${cloudinaryMediaId || '(clearing)'}`);

    // Get Admin SDK database
    const db = await getAdminDb();
    if (!db) {
      throw new Error('Admin SDK not available. Please configure Firebase Admin SDK.');
    }

    // Get the report document
    const reportRef = db
      .collection(COLLECTIONS.CLIENTS)
      .doc(clientId)
      .collection(COLLECTIONS.DASHBOARDS)
      .doc(dashboardId)
      .collection(COLLECTIONS.WEEKLY_REPORTS)
      .doc(reportId);

    const reportDoc = await reportRef.get();

    if (!reportDoc.exists) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      );
    }

    const reportData = reportDoc.data();
    if (!reportData || !reportData.posts) {
      return NextResponse.json(
        { error: 'No posts found in report' },
        { status: 404 }
      );
    }

    // Find and update the specific post
    const posts = reportData.posts;
    const postIndex = posts.findIndex((p: any) => p.postId === postId);

    if (postIndex === -1) {
      return NextResponse.json(
        { error: 'Post not found in report' },
        { status: 404 }
      );
    }

    // Update the post with cloudinaryMediaId
    posts[postIndex].cloudinaryMediaId = cloudinaryMediaId || null;

    // Save updated posts array back to Firestore
    await reportRef.update({
      posts: posts,
    });

    console.log(`✅ Successfully updated post ${postId} with Cloudinary media ID`);

    return NextResponse.json({
      success: true,
      message: 'Post image updated successfully',
      postId,
      cloudinaryMediaId: cloudinaryMediaId || null,
    });
  } catch (error) {
    console.error('❌ Error updating post image:', error);

    let errorMessage = 'Unknown error occurred';
    if (error instanceof Error) {
      errorMessage = error.message;
    }

    return NextResponse.json(
      {
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
