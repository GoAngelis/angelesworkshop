// src/app/api/auth/login/route.ts
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const sanityClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: '2024-01-01',
  useCdn: false,
  token: process.env.SANITY_API_WRITE_TOKEN,
});

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ message: 'Συμπληρώστε όλα τα πεδία.' }, { status: 400 });
    }

    // Αναζήτηση χρήστη στο Sanity
    const query = `*[_type == "user" && username == $username][0]`;
    const user = await sanityClient.fetch(query, { username });

    if (!user) {
      return NextResponse.json({ message: 'Λανθασμένο username ή password.' }, { status: 401 });
    }

    // Έλεγχος κωδικού πρόσβασης
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ message: 'Λανθασμένο username ή password.' }, { status: 401 });
    }

    // ⚠️ ΕΛΕΓΧΟΣ ΕΓΚΡΙΣΗΣ B2B
    if (!user.isApproved) {
      return NextResponse.json({ 
        message: 'Ο λογαριασμός σας εκκρεμεί για έγκριση από το εργαστήριο.' 
      }, { status: 403 });
    }

    // Δημιουργία JWT Token
    const token = jwt.sign(
      { userId: user._id, username: user.username, isApproved: user.isApproved },
      JWT_SECRET,
      { expiresIn: '7d' } // 7 ημέρες παραμονή συνδεδεμένος
    );

    // Δημιουργία Response και προσθήκη του HTTP-Only Cookie
    const response = NextResponse.json({ 
      success: true, 
      user: { username: user.username, fullName: user.fullName } 
    });

    response.cookies.set({
      name: 'b2b_session',
      value: token,
      httpOnly: true, // Αόρατο από JavaScript για προστασία από XSS επιθέσεις
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 ημέρες σε δευτερόλεπτα
      path: '/',
    });

    return response;

  } catch (error: any) {
    console.error('Login Error:', error);
    return NextResponse.json({ message: 'Εσωτερικό σφάλμα διακομιστή.' }, { status: 500 });
  }
}