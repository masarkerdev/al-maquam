// ============================================================
//  Al Maqam Foundation Management System — Seed
//  Run:  npx prisma db seed
//  package.json:  "prisma": { "seed": "ts-node prisma/seed.ts" }
//  Requires:  npm i -D ts-node && npm i bcryptjs && npm i -D @types/bcryptjs
// ============================================================

import { PrismaClient, RoleName, MemberStatus, ContributionStatus, PaymentMethod, ExpenseCategory, ExpenseStatus, DonationType, NoticeAudience, NoticePriority, MeetingStatus, ActivityAction } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const now = new Date();
const YEAR = now.getFullYear();
const MONTH = now.getMonth() + 1; // 1..12

async function hash(pw: string) {
  return bcrypt.hash(pw, 10);
}

async function main() {
  console.log('🌱 Seeding Al Maqam Foundation database...');

  // ----------------------------------------------------------
  // 1) ROLES  (idempotent via unique `name`)
  // ----------------------------------------------------------
  const roleData: { name: RoleName; description: string }[] = [
    { name: RoleName.SUPER_ADMIN, description: 'System owner — full access incl. users, roles, settings, audit logs.' },
    { name: RoleName.ADMIN, description: 'Day-to-day operator — members, notices, meetings, record finances.' },
    { name: RoleName.ACCOUNTANT, description: 'Treasurer — record/approve finances, generate reports.' },
    { name: RoleName.MEMBER, description: 'Regular member — view own profile, dues, notices, meetings.' },
  ];

  const roles: Record<string, string> = {};
  for (const r of roleData) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
    roles[r.name] = role.id;
  }
  console.log('✓ Roles ready');

  // ----------------------------------------------------------
  // 2) STAFF USERS  (idempotent via unique `email`)
  // ----------------------------------------------------------
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@almaqam.org' },
    update: {},
    create: {
      email: 'superadmin@almaqam.org',
      passwordHash: await hash('SuperAdmin@123'),
      roleId: roles.SUPER_ADMIN,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@almaqam.org' },
    update: {},
    create: {
      email: 'admin@almaqam.org',
      passwordHash: await hash('Admin@123'),
      roleId: roles.ADMIN,
    },
  });

  const accountant = await prisma.user.upsert({
    where: { email: 'accountant@almaqam.org' },
    update: {},
    create: {
      email: 'accountant@almaqam.org',
      passwordHash: await hash('Accountant@123'),
      roleId: roles.ACCOUNTANT,
    },
  });
  console.log('✓ Staff users ready');

  // ----------------------------------------------------------
  // 3) MEMBERS  (each with a linked login account)
  // ----------------------------------------------------------
  const memberSeed = [
    { no: 'AMF-0001', name: 'Abdullah Rahman', phone: '01710000001', email: 'abdullah@almaqam.org', monthly: 500 },
    { no: 'AMF-0002', name: 'Fatima Begum',    phone: '01710000002', email: 'fatima@almaqam.org',   monthly: 500 },
    { no: 'AMF-0003', name: 'Yusuf Karim',      phone: '01710000003', email: 'yusuf@almaqam.org',    monthly: 1000 },
    { no: 'AMF-0004', name: 'Aisha Siddiqua',   phone: '01710000004', email: 'aisha@almaqam.org',    monthly: 300 },
    { no: 'AMF-0005', name: 'Ibrahim Hossain',  phone: '01710000005', email: 'ibrahim@almaqam.org',  monthly: 500 },
  ];

  const members: { id: string; monthly: number }[] = [];

  for (const m of memberSeed) {
    const memberUser = await prisma.user.upsert({
      where: { email: m.email },
      update: {},
      create: {
        email: m.email,
        passwordHash: await hash('Member@123'),
        roleId: roles.MEMBER,
      },
    });

    const profile = await prisma.memberProfile.upsert({
      where: { membershipNo: m.no },
      update: {},
      create: {
        membershipNo: m.no,
        fullName: m.name,
        phone: m.phone,
        email: m.email,
        address: 'Chittagong, Bangladesh',
        joinDate: new Date(`${YEAR - 1}-01-15`),
        monthlyContributionAmount: m.monthly,
        status: MemberStatus.ACTIVE,
        userId: memberUser.id,
      },
    });

    members.push({ id: profile.id, monthly: m.monthly });
  }
  console.log(`✓ ${members.length} members ready`);

  // ----------------------------------------------------------
  // 4) CONTRIBUTIONS  (current month, idempotent via unique period)
  // ----------------------------------------------------------
  for (let i = 0; i < members.length; i++) {
    const member = members[i];
    // first two members fully paid, third partial, rest pending
    const paid =
      i < 2 ? member.monthly : i === 2 ? Math.round(member.monthly / 2) : 0;
    const status =
      paid === 0
        ? ContributionStatus.PENDING
        : paid < member.monthly
        ? ContributionStatus.PARTIAL
        : ContributionStatus.PAID;

    await prisma.contribution.upsert({
      where: {
        uniq_member_period: {
          memberId: member.id,
          periodYear: YEAR,
          periodMonth: MONTH,
        },
      },
      update: {},
      create: {
        memberId: member.id,
        periodYear: YEAR,
        periodMonth: MONTH,
        amountDue: member.monthly,
        amountPaid: paid,
        status,
        paidAt: paid > 0 ? now : null,
        paymentMethod: paid > 0 ? PaymentMethod.CASH : null,
        recordedById: accountant.id,
      },
    });
  }
  console.log('✓ Contributions ready');

  // ----------------------------------------------------------
  // 5) EXPENSES
  // ----------------------------------------------------------
  const existingExpenses = await prisma.expense.count();
  if (existingExpenses === 0) {
    await prisma.expense.createMany({
      data: [
        {
          category: ExpenseCategory.UTILITIES,
          title: 'Electricity bill',
          amount: 1200,
          expenseDate: new Date(`${YEAR}-${String(MONTH).padStart(2, '0')}-05`),
          status: ExpenseStatus.PAID,
          requestedById: admin.id,
          approvedById: accountant.id,
          approvedAt: now,
        },
        {
          category: ExpenseCategory.CHARITY,
          title: 'Food distribution program',
          amount: 5000,
          expenseDate: new Date(`${YEAR}-${String(MONTH).padStart(2, '0')}-10`),
          status: ExpenseStatus.APPROVED,
          requestedById: admin.id,
          approvedById: accountant.id,
          approvedAt: now,
        },
        {
          category: ExpenseCategory.MAINTENANCE,
          title: 'Office repair',
          amount: 2500,
          expenseDate: new Date(`${YEAR}-${String(MONTH).padStart(2, '0')}-12`),
          status: ExpenseStatus.PENDING,
          requestedById: admin.id,
        },
      ],
    });
    console.log('✓ Expenses ready');
  } else {
    console.log('• Expenses already present, skipping');
  }

  // ----------------------------------------------------------
  // 6) DONATIONS
  // ----------------------------------------------------------
  const existingDonations = await prisma.donation.count();
  if (existingDonations === 0) {
    await prisma.donation.createMany({
      data: [
        {
          donorName: 'Yusuf Karim',
          donorPhone: '01710000003',
          memberId: members[2].id,
          amount: 10000,
          donationType: DonationType.ZAKAT,
          donationDate: new Date(`${YEAR}-${String(MONTH).padStart(2, '0')}-03`),
          paymentMethod: PaymentMethod.BANK,
          recordedById: accountant.id,
        },
        {
          donorName: 'Anonymous',
          amount: 3000,
          donationType: DonationType.SADAQAH,
          donationDate: new Date(`${YEAR}-${String(MONTH).padStart(2, '0')}-08`),
          paymentMethod: PaymentMethod.MOBILE,
          isAnonymous: true,
          recordedById: accountant.id,
        },
      ],
    });
    console.log('✓ Donations ready');
  } else {
    console.log('• Donations already present, skipping');
  }

  // ----------------------------------------------------------
  // 7) NOTICES
  // ----------------------------------------------------------
  const existingNotices = await prisma.notice.count();
  if (existingNotices === 0) {
    await prisma.notice.createMany({
      data: [
        {
          title: 'Monthly contribution reminder',
          body: 'Please pay your monthly contribution before the 10th of this month.',
          audience: NoticeAudience.MEMBERS,
          priority: NoticePriority.IMPORTANT,
          isPublished: true,
          publishedAt: now,
          createdById: admin.id,
        },
        {
          title: 'General meeting announcement',
          body: 'A general meeting will be held at the end of this month. Details to follow.',
          audience: NoticeAudience.ALL,
          priority: NoticePriority.NORMAL,
          isPublished: true,
          publishedAt: now,
          createdById: admin.id,
        },
      ],
    });
    console.log('✓ Notices ready');
  } else {
    console.log('• Notices already present, skipping');
  }

  // ----------------------------------------------------------
  // 8) MEETINGS
  // ----------------------------------------------------------
  const existingMeetings = await prisma.meeting.count();
  if (existingMeetings === 0) {
    const inTwoWeeks = new Date(now);
    inTwoWeeks.setDate(inTwoWeeks.getDate() + 14);

    await prisma.meeting.create({
      data: {
        title: 'Monthly General Meeting',
        agenda: 'Review of monthly finances, upcoming programs, member feedback.',
        location: 'Foundation Hall, Chittagong',
        scheduledAt: inTwoWeeks,
        status: MeetingStatus.SCHEDULED,
        createdById: admin.id,
      },
    });
    console.log('✓ Meetings ready');
  } else {
    console.log('• Meetings already present, skipping');
  }

  // ----------------------------------------------------------
  // 9) ACTIVITY LOG (sample entry)
  // ----------------------------------------------------------
  await prisma.activityLog.create({
    data: {
      action: ActivityAction.CREATE,
      entity: 'Seed',
      entityId: null,
      changes: { note: 'Initial database seed executed' },
      userId: superAdmin.id,
    },
  });
  console.log('✓ Activity log ready');

  console.log('\n✅ Seed complete.');
  console.log('   Login accounts (password in parentheses):');
  console.log('   • superadmin@almaqam.org (SuperAdmin@123)');
  console.log('   • admin@almaqam.org (Admin@123)');
  console.log('   • accountant@almaqam.org (Accountant@123)');
  console.log('   • member logins: <name>@almaqam.org (Member@123)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
