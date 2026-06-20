const db = require('../config/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { initializeDatabase } = require('../models/schema');

function seed() {
  // Initialize schema first
  initializeDatabase();

  // Check if already seeded
  const existingDepts = db.prepare('SELECT COUNT(*) as count FROM departments').get();
  if (existingDepts.count > 0) {
    console.log('⚠️  Database already seeded. Skipping.');
    return;
  }

  console.log('🌱 Seeding database...\n');

  // ─── DEPARTMENTS ────────────────────────────────────────
  const departments = [
    { id: uuidv4(), name: 'Public Works Department (PWD)', code: 'PWD', description: 'Handles civic infrastructure including roads, bridges, and public buildings', contact_email: 'pwd@delhi.gov.in' },
    { id: uuidv4(), name: 'Municipal Corporation (MCD)', code: 'MCD', description: 'Manages public services including sanitation, parks, and municipal facilities', contact_email: 'mcd@delhi.gov.in' },
    { id: uuidv4(), name: 'Delhi Police', code: 'POLICE', description: 'Handles law enforcement, public safety, and traffic management', contact_email: 'police@delhi.gov.in' },
    { id: uuidv4(), name: 'Delhi Jal Board / BSES / TPDDL', code: 'UTILITIES', description: 'Manages water supply, electricity distribution, and utility services', contact_email: 'utilities@delhi.gov.in' },
  ];

  const insertDept = db.prepare('INSERT INTO departments (id, name, code, description, contact_email) VALUES (?, ?, ?, ?, ?)');
  departments.forEach(d => insertDept.run(d.id, d.name, d.code, d.description, d.contact_email));
  console.log(`  ✓ ${departments.length} departments created`);

  // ─── CATEGORY-DEPARTMENT MAP ────────────────────────────
  const categoryMap = [
    { category: 'Civic Infrastructure', dept_code: 'PWD' },
    { category: 'Public Services', dept_code: 'MCD' },
    { category: 'Law Enforcement', dept_code: 'POLICE' },
    { category: 'Utilities', dept_code: 'UTILITIES' },
  ];

  const insertMap = db.prepare('INSERT INTO category_department_map (id, category, department_id) VALUES (?, ?, ?)');
  categoryMap.forEach(m => {
    const dept = departments.find(d => d.code === m.dept_code);
    insertMap.run(uuidv4(), m.category, dept.id);
  });
  console.log(`  ✓ ${categoryMap.length} category-department mappings created`);

  // ─── DISTRICTS ──────────────────────────────────────────
  const districtNames = [
    'Central', 'East', 'New Delhi', 'North', 'North East',
    'North West', 'Shahdara', 'South', 'South East', 'South West', 'West'
  ];

  const districts = districtNames.map(name => ({
    id: uuidv4(),
    name,
    code: name.toUpperCase().replace(/\s+/g, '_')
  }));

  const insertDistrict = db.prepare('INSERT INTO districts (id, name, code) VALUES (?, ?, ?)');
  districts.forEach(d => insertDistrict.run(d.id, d.name, d.code));
  console.log(`  ✓ ${districts.length} Delhi districts created`);

  // ─── CMO ACCOUNT ────────────────────────────────────────
  const cmoPasswordHash = bcrypt.hashSync('cmo@delhi2026', 10);
  const cmoId = uuidv4();
  db.prepare('INSERT INTO users (id, name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?, ?)')
    .run(cmoId, 'Chief Minister Office', 'cmo@delhi.gov.in', cmoPasswordHash, 'cmo', '011-23392020');
  console.log('  ✓ CMO account created (cmo@delhi.gov.in / cmo@delhi2026)');

  // ─── ADMIN ACCOUNTS ────────────────────────────────────
  const admins = [
    { name: 'Rajesh Kumar', email: 'admin.pwd@delhi.gov.in', password: 'admin@pwd2026', dept_code: 'PWD', phone: '9811000001' },
    { name: 'Priya Sharma', email: 'admin.mcd@delhi.gov.in', password: 'admin@mcd2026', dept_code: 'MCD', phone: '9811000002' },
    { name: 'Vikram Singh', email: 'admin.police@delhi.gov.in', password: 'admin@police2026', dept_code: 'POLICE', phone: '9811000003' },
    { name: 'Anita Gupta', email: 'admin.utilities@delhi.gov.in', password: 'admin@util2026', dept_code: 'UTILITIES', phone: '9811000004' },
  ];

  const insertUser = db.prepare('INSERT INTO users (id, name, email, password_hash, role, department_id, phone) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const adminRecords = admins.map(a => {
    const id = uuidv4();
    const dept = departments.find(d => d.code === a.dept_code);
    insertUser.run(id, a.name, a.email, bcrypt.hashSync(a.password, 10), 'admin', dept.id, a.phone);
    return { ...a, id, department_id: dept.id };
  });
  console.log(`  ✓ ${admins.length} department admin accounts created`);

  // ─── CITIZENS ───────────────────────────────────────────
  const citizenData = [
    { name: 'Amit Verma', mobile: '9876543210' },
    { name: 'Sunita Devi', mobile: '9876543211' },
    { name: 'Mohammad Irfan', mobile: '9876543212' },
    { name: 'Kavita Rao', mobile: '9876543213' },
    { name: 'Harpreet Kaur', mobile: '9876543214' },
    { name: 'Ramesh Gupta', mobile: '9876543215' },
    { name: 'Fatima Khan', mobile: '9876543216' },
    { name: 'Deepak Joshi', mobile: '9876543217' },
  ];

  const insertCitizen = db.prepare('INSERT INTO citizens (id, name, mobile, is_verified) VALUES (?, ?, ?, 1)');
  const citizenRecords = citizenData.map(c => {
    const id = uuidv4();
    insertCitizen.run(id, c.name, c.mobile);
    return { ...c, id };
  });
  console.log(`  ✓ ${citizenData.length} citizens created`);

  // ─── COMPLAINTS (20) ───────────────────────────────────
  const now = new Date();
  const daysAgo = (n) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000).toISOString();

  const getSLADeadline = (priority, createdAt) => {
    const slaHours = { critical: 24, high: 72, medium: 168, low: 336 };
    const date = new Date(createdAt);
    date.setHours(date.getHours() + slaHours[priority]);
    return date.toISOString();
  };

  let complaintCounter = 0;
  const generateNumber = () => {
    complaintCounter++;
    return `DEL-2026-${String(complaintCounter).padStart(5, '0')}`;
  };

  const getDistrict = (name) => districts.find(d => d.name === name);
  const getDept = (code) => departments.find(d => d.code === code);
  const getAdmin = (code) => adminRecords.find(a => a.dept_code === code);

  const complaintsData = [
    { citizen: 0, category: 'Civic Infrastructure', district: 'New Delhi', description: 'Massive potholes on Janpath Road near Connaught Place causing accidents. Multiple vehicles damaged in the last week.', status: 'in_progress', priority: 'critical', daysOld: 2, dept: 'PWD' },
    { citizen: 1, category: 'Public Services', district: 'South', description: 'Garbage collection has been stopped for 5 days in Saket Block J. Entire street is filled with waste and causing health hazard.', status: 'assigned', priority: 'high', daysOld: 3, dept: 'MCD' },
    { citizen: 2, category: 'Law Enforcement', district: 'North West', description: 'All street lights are non-functional on the main road near Rohini Sector 11 park. Very unsafe for women and children at night.', status: 'in_progress', priority: 'high', daysOld: 5, dept: 'POLICE' },
    { citizen: 3, category: 'Utilities', district: 'East', description: 'Water supply has been consistently muddy and brown for the past week in Preet Vihar. Residents are forced to buy bottled water.', status: 'resolved', priority: 'critical', daysOld: 8, dept: 'UTILITIES', resolved: true },
    { citizen: 4, category: 'Civic Infrastructure', district: 'Central', description: 'Broken pavement on Ajmal Khan Road, Karol Bagh. An elderly woman fell and fractured her hip last Tuesday.', status: 'pending', priority: 'high', daysOld: 1, dept: 'PWD' },
    { citizen: 5, category: 'Public Services', district: 'West', description: 'Public park in Janakpuri C-Block is completely overgrown. Broken benches, non-functional lights, and stray dog menace.', status: 'assigned', priority: 'medium', daysOld: 6, dept: 'MCD' },
    { citizen: 6, category: 'Utilities', district: 'South West', description: 'Daily power cuts of 4-6 hours in Dwarka Sector 6 for the past 10 days. No prior notice given by BSES.', status: 'in_progress', priority: 'critical', daysOld: 10, dept: 'UTILITIES' },
    { citizen: 7, category: 'Law Enforcement', district: 'South East', description: 'Unauthorized commercial vehicles parking on residential streets in Lajpat Nagar causing massive traffic jams every evening.', status: 'resolved', priority: 'medium', daysOld: 15, dept: 'POLICE', resolved: true },
    { citizen: 0, category: 'Civic Infrastructure', district: 'North', description: 'Drainage system is completely clogged in Civil Lines. Even light rain causes flooding up to 2 feet on the main road.', status: 'pending', priority: 'critical', daysOld: 1, dept: 'PWD' },
    { citizen: 1, category: 'Public Services', district: 'New Delhi', description: 'Public toilet at Mandi House metro station is in a deplorable condition. No water, broken doors, extremely unhygienic.', status: 'assigned', priority: 'medium', daysOld: 4, dept: 'MCD' },
    { citizen: 2, category: 'Utilities', district: 'South', description: 'Extremely low water pressure during 6-9 AM in Hauz Khas Village. Residents unable to fill tanks for daily use.', status: 'pending', priority: 'high', daysOld: 2, dept: 'UTILITIES' },
    { citizen: 3, category: 'Civic Infrastructure', district: 'East', description: 'Stray cattle roaming freely near Laxmi Nagar metro station. Caused 3 accidents this month on the main road.', status: 'in_progress', priority: 'medium', daysOld: 7, dept: 'PWD' },
    { citizen: 4, category: 'Public Services', district: 'West', description: 'Stagnant water breeding dengue mosquitoes near Rajouri Garden market. Multiple dengue cases reported in the area.', status: 'pending', priority: 'critical', daysOld: 1, dept: 'MCD' },
    { citizen: 5, category: 'Law Enforcement', district: 'North West', description: 'Loud music and parties running past midnight daily in Pitampura Society. Residents unable to sleep. Police not responding.', status: 'resolved', priority: 'low', daysOld: 20, dept: 'POLICE', resolved: true },
    { citizen: 6, category: 'Civic Infrastructure', district: 'South West', description: 'Major road cave-in near Najafgarh drain. A 10-foot wide crater has formed on the main road, extremely dangerous.', status: 'assigned', priority: 'critical', daysOld: 1, dept: 'PWD' },
    { citizen: 7, category: 'Utilities', district: 'North East', description: 'Gas pipeline leak smell reported near Seelampur metro station. Residents very concerned about safety.', status: 'pending', priority: 'critical', daysOld: 0, dept: 'UTILITIES' },
    { citizen: 0, category: 'Public Services', district: 'Shahdara', description: 'Municipal school building roof leaking badly during monsoon. Classrooms are unusable. 200+ students affected.', status: 'assigned', priority: 'high', daysOld: 3, dept: 'MCD' },
    { citizen: 2, category: 'Civic Infrastructure', district: 'Central', description: 'Footpath completely encroached by hawkers near Chandni Chowk metro station. Pedestrians forced to walk on busy road.', status: 'pending', priority: 'medium', daysOld: 4, dept: 'PWD' },
    { citizen: 4, category: 'Utilities', district: 'South East', description: 'Transformer explosion in Kalkaji area. Entire block without electricity for 48 hours. No response from maintenance team.', status: 'in_progress', priority: 'critical', daysOld: 2, dept: 'UTILITIES' },
    { citizen: 6, category: 'Law Enforcement', district: 'North', description: 'Reckless driving and illegal racing on GT Road near ISBT at night. Multiple complaints filed but no action taken.', status: 'pending', priority: 'high', daysOld: 3, dept: 'POLICE' },
  ];

  const insertComplaint = db.prepare(`
    INSERT INTO complaints (id, complaint_number, citizen_id, district_id, department_id, assigned_admin_id, 
      category, priority, status, description, image_url, admin_remarks, sla_deadline, resolved_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (id, complaint_id, changed_by, changed_by_role, old_status, new_status, remarks, action_type, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction(() => {
    complaintsData.forEach(c => {
      const id = uuidv4();
      const number = generateNumber();
      const citizen = citizenRecords[c.citizen];
      const district = getDistrict(c.district);
      const dept = getDept(c.dept);
      const admin = getAdmin(c.dept);
      const createdAt = daysAgo(c.daysOld);
      const slaDeadline = getSLADeadline(c.priority, createdAt);
      const resolvedAt = c.resolved ? daysAgo(c.daysOld - 2) : null;
      const assignedAdminId = c.status !== 'pending' ? admin.id : null;
      const remarks = c.status === 'resolved' ? 'Issue has been resolved. Thank you for your patience.' : 
                       c.status === 'in_progress' ? 'Team dispatched to inspect and resolve the issue.' :
                       c.status === 'assigned' ? 'Complaint forwarded to the concerned department.' : null;

      insertComplaint.run(
        id, number, citizen.id, district.id, dept.id, assignedAdminId,
        c.category, c.priority, c.status, c.description, null, remarks,
        slaDeadline, resolvedAt, createdAt, createdAt
      );

      // Create audit log for initial filing
      insertAudit.run(uuidv4(), id, citizen.id, 'citizen', null, 'pending', 'Complaint filed by citizen', 'filed', createdAt);

      // Create additional audit logs for status changes
      if (c.status !== 'pending') {
        insertAudit.run(uuidv4(), id, admin.id, 'admin', 'pending', 'assigned', 'Auto-assigned to department', 'status_change', daysAgo(c.daysOld - 0.5));
      }
      if (c.status === 'in_progress') {
        insertAudit.run(uuidv4(), id, admin.id, 'admin', 'assigned', 'in_progress', 'Team dispatched to location', 'status_change', daysAgo(c.daysOld - 1));
      }
      if (c.status === 'resolved') {
        insertAudit.run(uuidv4(), id, admin.id, 'admin', 'assigned', 'in_progress', 'Investigation started', 'status_change', daysAgo(c.daysOld - 1));
        insertAudit.run(uuidv4(), id, admin.id, 'admin', 'in_progress', 'resolved', 'Issue resolved successfully', 'status_change', daysAgo(c.daysOld - 2));
      }
    });
  });

  insertMany();
  console.log(`  ✓ ${complaintsData.length} complaints with audit trails created`);

  console.log('\n🎉 Seeding complete!\n');
  console.log('  Login Credentials:');
  console.log('  ─────────────────────────────────────────');
  console.log('  CMO:      cmo@delhi.gov.in / cmo@delhi2026');
  console.log('  PWD:      admin.pwd@delhi.gov.in / admin@pwd2026');
  console.log('  MCD:      admin.mcd@delhi.gov.in / admin@mcd2026');
  console.log('  Police:   admin.police@delhi.gov.in / admin@police2026');
  console.log('  Utilities: admin.utilities@delhi.gov.in / admin@util2026');
  console.log('  ─────────────────────────────────────────');
}

// Run if called directly
if (require.main === module) {
  seed();
  process.exit(0);
}

module.exports = seed;
