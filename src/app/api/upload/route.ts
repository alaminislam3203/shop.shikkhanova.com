import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file =
      (formData.get('file') as File) ||
      (formData.get('avatar') as File) ||
      (formData.get('image') as File);

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'doogtvaoh';
    const apiKey = process.env.CLOUDINARY_API_KEY || '725797952838449';
    const apiSecret =
      process.env.CLOUDINARY_API_SECRET || 'HJy8HIi-RZGGALcFNrxVt2GkeD0';

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const strToSign = `timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(strToSign).digest('hex');

    const cloudinaryFormData = new FormData();
    cloudinaryFormData.append('file', file);
    cloudinaryFormData.append('api_key', apiKey);
    cloudinaryFormData.append('timestamp', timestamp);
    cloudinaryFormData.append('signature', signature);

    const cloudinaryRes = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: 'POST',
        body: cloudinaryFormData,
      }
    );

    const data = await cloudinaryRes.json();

    if (!cloudinaryRes.ok || !data.secure_url) {
      console.error('Cloudinary Upload Failed:', data);
      return NextResponse.json(
        { error: data.error?.message || 'Failed to upload to Cloudinary' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      url: data.secure_url,
      public_id: data.public_id,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error('Upload handler error:', err);
    return NextResponse.json(
      { error: err.message || 'Server error uploading image' },
      { status: 500 }
    );
  }
}

