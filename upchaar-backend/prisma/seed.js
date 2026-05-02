import { PrismaClient } from '@prisma/client';
import bcryptjs from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding UPCHAAR database...');

  // Clean existing data (order matters for FK constraints)
  await prisma.notification.deleteMany();
  await prisma.ehrDocument.deleteMany();
  await prisma.labOrder.deleteMany();
  await prisma.referral.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.queueEvent.deleteMany();
  await prisma.journeyStep.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.otpSession.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.doctorSchedule.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.bloodBank.deleteMany();
  await prisma.hospitalWaitHistory.deleteMany();
  await prisma.department.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.hospital.deleteMany();

  // 1. Create demo hospital
  const hospital = await prisma.hospital.create({
    data: {
      name: 'LHMC Government Hospital, Kanpur',
      address: 'Hallett Hospital Road, Rawatpur',
      city: 'Kanpur',
      state: 'Uttar Pradesh',
      pincode: '208002',
      phone: '+91-512-2540296',
      latitude: 26.4499,
      longitude: 80.3319,
      imageUrl: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=800',
      rating: 3.8,
      bedsTotal: 450,
      bedsAvailable: 62,
      bedsUpdatedAt: new Date(),
      facilities: ['ICU', 'Blood Bank', 'X-Ray', 'OT', 'Pharmacy', 'Dialysis', 'Dental'],
      isActive: true,
    },
  });
  console.log(`✅ Hospital: ${hospital.name}`);

  // 2. Create 4 departments
  const deptData = [
    {
      name: 'General OPD',
      nameHindi: 'सामान्य ओपीडी',
      iconKey: 'general_opd',
      block: 'A',
      floor: 'Ground Floor',
      roomNo: '102',
      shortDescription: 'General outpatient consultation for common ailments and referrals.',
      navigationNote: 'Enter main gate → Block A straight ahead → Ground Floor, Room 102 on left.',
    },
    {
      name: 'Pathology Lab',
      nameHindi: 'पैथोलॉजी लैब',
      iconKey: 'pathology',
      block: 'C',
      floor: 'First Floor',
      roomNo: '201',
      shortDescription: 'Blood tests, urine analysis, and other diagnostic lab work.',
      navigationNote: 'From main gate → walk past Block A → Block C on right → Take stairs to 1st floor → Room 201.',
    },
    {
      name: 'Pharmacy',
      nameHindi: 'फार्मेसी',
      iconKey: 'pharmacy',
      block: 'A',
      floor: 'Ground Floor',
      roomNo: '110',
      shortDescription: 'Collect prescribed medicines. Bring prescription slip.',
      navigationNote: 'Block A → Ground Floor → Walk past Room 102 → Pharmacy window at Room 110.',
    },
    {
      name: 'Cardiology',
      nameHindi: 'हृदय रोग विभाग',
      iconKey: 'cardiology',
      block: 'B',
      floor: 'Second Floor',
      roomNo: '305',
      shortDescription: 'Heart-related consultations, ECG, and cardiac checkups.',
      navigationNote: 'From main gate → Block B is on the left → Take elevator to 2nd floor → Room 305.',
    },
  ];

  const departments = [];
  for (const d of deptData) {
    const dept = await prisma.department.create({
      data: { hospitalId: hospital.id, ...d },
    });
    departments.push(dept);
  }
  console.log(`✅ Departments: ${departments.map((d) => d.name).join(', ')}`);

  // 3. Wait history for the demo hospital (7 days)
  const waitMins = [18, 68, 52, 49, 61, 74, 28]; // Sun=0 ... Sat=6
  for (let day = 0; day < 7; day++) {
    await prisma.hospitalWaitHistory.create({
      data: {
        hospitalId: hospital.id,
        dayOfWeek: day,
        avgWaitMins: waitMins[day],
        sampleCount: 50 + day * 10,
      },
    });
  }
  console.log('✅ Wait history: 7 days seeded');

  // 4. Create 2 demo doctors for General OPD
  const opdDept = departments[0]; // General OPD
  const doctor1 = await prisma.doctor.create({
    data: {
      hospitalId: hospital.id,
      departmentId: opdDept.id,
      name: 'Dr. Anisha Gupta',
      specialization: 'General Medicine',
      phone: '8888888888',
      isAvailable: true,
    },
  });
  const doctor2 = await prisma.doctor.create({
    data: {
      hospitalId: hospital.id,
      departmentId: opdDept.id,
      name: 'Dr. Rajesh Kumar',
      specialization: 'General Medicine',
      phone: '8888888889',
      isAvailable: false,
    },
  });
  console.log(`✅ Doctors: ${doctor1.name}, ${doctor2.name}`);

  // Doctor schedules (Mon-Sat for doctor1)
  for (let day = 1; day <= 6; day++) {
    await prisma.doctorSchedule.create({
      data: {
        doctorId: doctor1.id,
        departmentId: opdDept.id,
        dayOfWeek: day,
        startTime: '09:00',
        endTime: '13:00',
        maxTokens: 50,
      },
    });
  }
  // doctor2 schedules (Mon-Fri afternoon)
  for (let day = 1; day <= 5; day++) {
    await prisma.doctorSchedule.create({
      data: {
        doctorId: doctor2.id,
        departmentId: opdDept.id,
        dayOfWeek: day,
        startTime: '14:00',
        endTime: '17:00',
        maxTokens: 30,
      },
    });
  }
  console.log('✅ Doctor schedules seeded');

  // 5. Blood bank — all 8 types
  const bloodTypes = [
    { bloodType: 'A+', unitsAvailable: 12 },
    { bloodType: 'A-', unitsAvailable: 3 },
    { bloodType: 'B+', unitsAvailable: 18 },
    { bloodType: 'B-', unitsAvailable: 2 },
    { bloodType: 'AB+', unitsAvailable: 7 },
    { bloodType: 'AB-', unitsAvailable: 1 },
    { bloodType: 'O+', unitsAvailable: 22 },
    { bloodType: 'O-', unitsAvailable: 5 },
  ];
  for (const bt of bloodTypes) {
    await prisma.bloodBank.create({
      data: { hospitalId: hospital.id, ...bt },
    });
  }
  console.log('✅ Blood bank: 8 types seeded');

  // 6. Staff accounts
  const adminHash = await bcryptjs.hash('admin123', 10);
  const doctorHash = await bcryptjs.hash('doctor123', 10);

  await prisma.staff.create({
    data: {
      name: 'Hospital Admin',
      role: 'admin',
      phone: '9999999999',
      password: adminHash,
      hospitalId: hospital.id,
    },
  });

  await prisma.staff.create({
    data: {
      name: 'Dr. Anisha Gupta',
      role: 'doctor',
      phone: '8888888888',
      password: doctorHash,
      hospitalId: hospital.id,
      doctorId: doctor1.id,
    },
  });
  console.log('✅ Staff: admin (9999999999) + doctor (8888888888)');

  console.log('\n🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
