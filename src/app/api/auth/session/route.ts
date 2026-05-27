// src/app/api/auth/session/route.ts
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export async function GET(request: Request) {
  try {
    // Διάβασμα του cookie από το request
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = Object.fromEntries(
      cookieHeader.split('; ').map(c => c.split('='))
    );
    
    const token = cookies['b2b_session'];

    if (!token) {
      // Αν δεν υπάρχει cookie, ο χρήστης είναι απλός επισκέπτης (π.χ. Incognito)
      return NextResponse.json({ isB2BUser: false, user: null });
    }

    // Επαλήθευση του Token
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      return NextResponse.json({
        isB2BUser: decoded.isApproved || false,
        user: { username: decoded.username }
      });
    } catch (err) {
      // Αν το token έληξε ή πειράχτηκε
      return NextResponse.json({ isB2BUser: false, user: null });
    }

  } catch (error) {
    return NextResponse.json({ isB2BUser: false, user: null }, { status: 500 });
  }
}