// src/app/api/auth/signup/route.ts
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import bcrypt from 'bcryptjs';
import { Resend } from 'resend';

// 1. Ρύθμιση του Sanity Client αποκλειστικά για ΕΓΓΡΑΦΗ (B2B Write)
// Χρησιμοποιεί το Project Write Token που μόλις έφτιαξες χωρίς CDN για να έχουμε "φρέσκα" δεδομένα
const sanityWriteClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: '2024-01-01', 
  useCdn: false, 
  token: process.env.SANITY_API_WRITE_TOKEN, // Το sk... token στο .env.local
});

// 2. Αρχικοποίηση του Resend για τα emails
const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  try {
    // Διάβασμα των στοιχείων από το request body της φόρμας
    const body = await request.json();
    const { 
      username, 
      password, 
      fullName, 
      companyName, 
      email, 
      phone, 
      afm, 
      country 
    } = body;

    // Έλεγχος αν υπάρχουν όλα τα υποχρεωτικά πεδία
    if (!username || !password || !fullName || !email || !phone || !afm) {
      return NextResponse.json(
        { message: 'Παρακαλώ συμπληρώστε όλα τα υποχρεωτικά πεδία.' },
        { status: 400 }
      );
    }

    // Έλεγχος στο Sanity αν υπάρχει ήδη χρήστης με το ίδιο email ή username
    const existingUserQuery = `*[_type == "user" && (email == $email || username == $username)][0]`;
    const existingUser = await sanityWriteClient.fetch(existingUserQuery, { email, username });

    if (existingUser) {
      return NextResponse.json(
        { message: 'Το username ή το email χρησιμοποιείται ήδη.' },
        { status: 400 }
      );
    }

    // Hashing του κωδικού πρόσβασης για λόγους ασφαλείας
    const hashedPassword = await bcrypt.hash(password, 10);

    // Προετοιμασία του εγγράφου για το Sanity
    const newUser = {
      _type: 'user',
      username,
      fullName,
      email,
      password: hashedPassword,
      companyName: companyName || '', // Προαιρετικό πεδίο
      phone,
      afm,
      country: country || 'Ελλάδα',
      isApproved: false, // Ξεκινάει πάντα ως "False" μέχρι να το εγκρίνεις εσύ
    };

    // Εγγραφή του χρήστη στη βάση του Sanity
    await sanityWriteClient.create(newUser);

    // Δημιουργία του HTML περιεχομένου για το email ειδοποίησης που θα λάβεις
    const emailHtml = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 5px;">
        <h2 style="color: #4a0304; border-bottom: 2px solid #9b844f; padding-bottom: 10px;">Νέα αίτηση εγγραφής B2B στο Angeles Workshop</h2>
        <p style="font-size: 16px;">Ένας νέος συνεργάτης υπέβαλε αίτηση χονδρικής. Ακολουθούν τα στοιχεία του:</p>
        
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; width: 150px;">Ονοματεπώνυμο:</td>
            <td style="padding: 8px 0;">${fullName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Username:</td>
            <td style="padding: 8px 0;">${username}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Email:</td>
            <td style="padding: 8px 0;"><a href="mailto:${email}">${email}</a></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Τηλέφωνο:</td>
            <td style="padding: 8px 0;">${phone}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #4a0304;">Α.Φ.Μ.:</td>
            <td style="padding: 8px 0; font-weight: bold;">${afm}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Επωνυμία:</td>
            <td style="padding: 8px 0;">${companyName || 'Δεν δηλώθηκε'}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Χώρα:</td>
            <td style="padding: 8px 0;">${country}</td>
          </tr>
        </table>
        
        <br />
        <div style="text-align: center; margin-top: 30px;">
          <a href="https://your-sanity-studio-url.sanity.studio" 
             style="display: inline-block; padding: 12px 24px; background: #4a0304; color: #9b844f; border: 1px solid #9b844f; text-decoration: none; font-weight: bold; border-radius: 4px; letter-spacing: 0.5px;">
            ΜΕΤΑΒΑΣΗ ΣΤΟ SANITY ΓΙΑ ΕΓΚΡΙΣΗ
          </a>
        </div>
      </div>
    `;

    // Αποστολή του Email μέσω Resend αν υπάρχει το API Key
    if (process.env.RESEND_API_KEY) {
      await resend.emails.send({
        from: 'Angeles Workshop B2B <onboarding@resend.dev>', // Μπορείς να βάλεις το δικό σου domain αν το κάνεις verify στο Resend
        to: ['angelesworkshop.b2b@gmail.com'], // Αντικατάστησέ το με το κανονικό σου email για να λαμβάνεις τις αιτήσεις
        subject: `⚠️ Νέα Αίτηση Εγγραφής B2B - ${companyName || fullName}`,
        html: emailHtml,
      });
    }

    return NextResponse.json(
      { message: 'Η αίτηση εγγραφής υποβλήθηκε επιτυχώς και εκκρεμεί έγκριση.' },
      { status: 201 }
    );

  } catch (error: any) {
    console.error('Signup Error:', error);
    return NextResponse.json(
      { message: 'Παρουσιάστηκε εσωτερικό σφάλμα διακομιστή.', error: error.message },
      { status: 500 }
    );
  }
}