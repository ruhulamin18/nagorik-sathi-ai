import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { updateCitizenProfile } from '@/db/repository';
import { getSessionFromRequest } from '@/lib/auth-server';

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(20).refine(
    (value) => value === '' || /^01[3-9]\d{8}$/.test(value.replace(/[\s-]/g, '')),
    'সঠিক বাংলাদেশি মোবাইল নম্বর দিন।'
  ),
  wardId: z.string().min(1),
  contactPreference: z.enum(['Web + SMS', 'Web Portal Only']),
});

export async function PATCH(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'লগইন করুন।' }, { status: 401 });
  if (session.role !== 'citizen' || !session.uid) {
    return NextResponse.json({ error: 'এই কাজটি করার অনুমতি নেই।' }, { status: 403 });
  }

  const parsed = profileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'তথ্য সঠিক নয়।' }, { status: 400 });
  }
  const phone = parsed.data.phone.replace(/[\s-]/g, '');
  if (!updateCitizenProfile({
    uid: session.uid,
    nameBn: parsed.data.name,
    phone,
    wardId: parsed.data.wardId,
    contactPreference: parsed.data.contactPreference,
  })) {
    return NextResponse.json({ error: 'প্রোফাইল পাওয়া যায়নি।' }, { status: 404 });
  }
  return NextResponse.json({ name: parsed.data.name, phone, wardId: parsed.data.wardId, contactPreference: parsed.data.contactPreference });
}
