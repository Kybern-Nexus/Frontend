import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    placesApiKey: process.env.NEXT_PUBLIC_API_KEY?.trim() || '',
  });
}
