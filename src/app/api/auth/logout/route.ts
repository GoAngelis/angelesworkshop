import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ message: "Logged out" });
  
  // Διαγράφουμε το cookie θέτοντας expires στο παρελθόν (1970)
  response.cookies.set('b2b_session', '', { 
    expires: new Date(0),
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  });
  
  return response;
}