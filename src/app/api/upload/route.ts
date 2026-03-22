import { v2 as cloudinary } from 'cloudinary';
import { NextResponse } from 'next/server';
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to Cloudinary using upload_stream for reliability with buffers
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'auto',
          folder: 'ticket-posters',
          // We can add more options here like eager transformations if needed
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload_stream error:', error);
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
      
      uploadStream.end(buffer);
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Detailed upload API error:', error);
    return NextResponse.json({ 
      error: 'Failed to upload image to Cloudinary.',
      details: error.message 
    }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION'].includes((session?.user as any)?.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { url } = await request.json();
    if (!url) {
      return NextResponse.json({ error: 'No URL provided' }, { status: 400 });
    }

    // Extract public_id from Cloudinary URL reliably
    // Example: https://res.cloudinary.com/cloud_name/image/upload/v1234567/folder/image_name.jpg
    // We want "folder/image_name"
    const regex = /\/upload\/(?:v\d+\/)?(.+)\.[a-z]+$/;
    const match = url.match(regex);
    const publicId = match ? match[1] : null;

    if (!publicId) {
      console.error('Could not extract publicId from URL:', url);
      return NextResponse.json({ error: 'Invalid Cloudinary URL' }, { status: 400 });
    }

    console.log('Deleting from Cloudinary publicId:', publicId);

    const result = await cloudinary.uploader.destroy(publicId);
    console.log('Cloudinary destroy result:', result);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Cloudinary delete error:', error);
    return NextResponse.json({ 
      error: 'Failed to delete image from Cloudinary.',
      details: error.message 
    }, { status: 500 });
  }
}
