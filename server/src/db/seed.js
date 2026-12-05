import { db, migrate } from './db.js';
import { newId, hashPassword } from '../utils/auth.js';
import { config } from '../config.js';

await main();

async function main() {
  migrate();

  const adminEmail = config.adminEmail.toLowerCase();
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    const passwordHash = await hashPassword(config.adminPassword);
    db.prepare('INSERT INTO users (id,name,email,password_hash,role) VALUES (?,?,?,?,?)')
      .run(newId('usr'), 'CareerLoop Admin', adminEmail, passwordHash, 'admin');
    console.log(`Created admin: ${adminEmail}`);
  } else {
    console.log('Admin already exists');
  }

  const jobCount = db.prepare('SELECT COUNT(*) as c FROM jobs').get().c;
  if (jobCount === 0) {
    const insert = db.prepare(`INSERT INTO jobs (id,title,company,location,type,work_mode,description,apply_url,tags,is_active) VALUES (@id,@title,@company,@location,@type,@work_mode,@description,@apply_url,@tags,1)`);
    const jobs = [
      { id: newId('job'), title: 'Frontend Developer (Entry Level)', company: 'Example Studio', location: 'Bengaluru, India', type: 'job', work_mode: 'hybrid', description: 'Work with a product team to build accessible web interfaces. This sample listing demonstrates how opportunities appear on CareerLoop; confirm details on the employer page.', apply_url: 'https://example.com/careers/frontend', tags: JSON.stringify(['Frontend', 'JavaScript', 'Entry level']) },
      { id: newId('job'), title: 'Product Design Intern', company: 'Sample Labs', location: 'Remote', type: 'internship', work_mode: 'remote', description: 'Assist with user research, wireframes, and design systems. This sample listing demonstrates how internships appear on CareerLoop; confirm details on the employer page.', apply_url: 'https://example.com/careers/design-intern', tags: JSON.stringify(['Design', 'Internship', 'Remote']) },
      { id: newId('job'), title: 'Data Analyst Intern', company: 'Demo Analytics', location: 'Mumbai, India', type: 'internship', work_mode: 'onsite', description: 'Support reporting and data quality checks while learning real analytics workflows. This sample listing demonstrates how internships appear on CareerLoop; confirm details on the employer page.', apply_url: 'https://example.com/careers/data-intern', tags: JSON.stringify(['Data', 'SQL', 'Internship']) },
    ];
    for (const job of jobs) insert.run(job);
    console.log(`Seeded ${jobs.length} jobs`);
  } else {
    console.log('Jobs already exist');
  }

  const eventCount = db.prepare('SELECT COUNT(*) as c FROM events').get().c;
  if (eventCount === 0) {
    const insert = db.prepare(`INSERT INTO events (id,title,organizer,location,mode,starts_at,ends_at,description,registration_url,tags,is_active) VALUES (@id,@title,@organizer,@location,@mode,@starts_at,@ends_at,@description,@registration_url,@tags,1)`);
    const events = [
      { id: newId('evt'), title: 'Resume Workshop for Students', organizer: 'CareerLoop Community', location: 'Online', mode: 'online', starts_at: new Date(Date.now() + 7*24*3600*1000).toISOString(), ends_at: null, description: 'A practical workshop on building a clear resume and presenting projects confidently. Sample event listing; confirm details on the registration page.', registration_url: 'https://example.com/events/resume-workshop', tags: JSON.stringify(['Resume', 'Workshop']) },
      { id: newId('evt'), title: 'Mock Interview Meetup', organizer: 'CareerLoop Community', location: 'Pune, India', mode: 'offline', starts_at: new Date(Date.now() + 14*24*3600*1000).toISOString(), ends_at: null, description: 'Practice interview answers with peers and get structured feedback. Sample event listing; confirm details on the registration page.', registration_url: 'https://example.com/events/mock-interview', tags: JSON.stringify(['Interview', 'Practice']) },
    ];
    for (const event of events) insert.run(event);
    console.log(`Seeded ${events.length} events`);
  } else {
    console.log('Events already exist');
  }

  db.close();
  console.log('Seed complete');
}
