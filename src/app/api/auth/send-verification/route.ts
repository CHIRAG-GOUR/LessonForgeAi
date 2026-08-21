import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getAdmins, saveAdmins, AdminUser } from '@/data/authStore';
import { errorMessage } from '@/lib/errors';

const DEFAULT_TEACHER_TOOLS = [
  'lesson-forge',
  'assessment-studio',
  'rubric-builder',
  'academic-content',
  'lesson-hook',
  'worksheet-generator',
  'text-proofreader',
  'presentation-generator',
  'unit-plan-generator',
  'letter-of-recommendation',
  'project-based-learning'
];

export async function POST(req: Request) {
  try {
    const { email, name, token, uid } = await req.json();

    if (!email || !token || !uid) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Register into access list as unverified teacher
    try {
      const admins = await getAdmins();
      const existing = admins.find(a => a.email.toLowerCase() === cleanEmail);
      if (!existing) {
        const newTeacher: AdminUser = {
          email: cleanEmail,
          name: name || 'Educator',
          role: 'teacher',
          allowedTools: DEFAULT_TEACHER_TOOLS,
          isVerified: false,
          createdAt: Date.now()
        };
        admins.push(newTeacher);
        await saveAdmins(admins);
      }
    } catch (storeErr) {
      console.error('Failed to register pending teacher in store:', storeErr);
    }

    // Try sending verification email if SMTP credentials are configured
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: 'smtp.gmail.com',
          port: 465,
          secure: true,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        const verificationLink = `${appUrl}/verify?uid=${uid}&token=${token}`;

        const mailOptions = {
          from: `"LessonForge Support" <${process.env.SMTP_USER}>`,
          to: email,
          subject: 'Welcome to LessonForge! Registration Received',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
              <h2 style="color: #0d9488;">Welcome to LessonForge, ${name || 'Educator'}!</h2>
              <p>Thank you for registering. Your educator account has been received and submitted for administrator verification.</p>
              <p>Once an Admin or Sub-Admin approves your account, you will have full access to generate all lesson plans, assessments, and slide decks.</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${verificationLink}" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Confirm Email Address</a>
              </div>
              <p style="margin-top: 40px; font-size: 14px; color: #888;">Best regards,<br>The LessonForge Team</p>
            </div>
          `,
        };

        await transporter.sendMail(mailOptions);
      } catch (mailErr) {
        console.warn('Mail send failed, but user was registered:', mailErr);
      }
    }

    return NextResponse.json({ success: true, message: 'Registration submitted for verification' });
  } catch (error: unknown) {
    console.error('Error in send-verification route:', error);
    return NextResponse.json({ error: errorMessage(error) || 'Failed to process registration' }, { status: 500 });
  }
}
