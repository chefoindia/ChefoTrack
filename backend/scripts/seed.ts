/* Seeds the ChefoTech platform: the default plans (no prices) and the Super
   Admin from SEED_SUPERADMIN_EMAIL / SEED_SUPERADMIN_PASSWORD. Idempotent:
   an existing Super Admin is left alone (its password is NOT reset).

   npm run seed            plans + super admin
   npm run seed -- --demo  also a demo company with employees, zones and a
                           few days of attendance (clearly named "Demo")   */
import bcrypt from "bcryptjs";
import { env } from "../src/config/env";
import { connectDatabase, disconnectDatabase } from "../src/database/connect";
import { Company, CompanySettings, Employee, Shift, Subscription, User, Zone, Department, Designation } from "../src/models";
import { ensurePlans } from "../src/modules/subscriptions/subscriptions.service";

async function main() {
  await connectDatabase(env.MONGODB_URI);
  await ensurePlans();
  console.log("✓ plans present");

  if (!env.SEED_SUPERADMIN_EMAIL || !env.SEED_SUPERADMIN_PASSWORD) {
    console.log("! SEED_SUPERADMIN_EMAIL / SEED_SUPERADMIN_PASSWORD not set — no super admin created");
  } else {
    const existing = await User.findOne({ email: env.SEED_SUPERADMIN_EMAIL.toLowerCase() });
    if (existing) console.log(`✓ super admin ${existing.email} already exists (password unchanged)`);
    else {
      await User.create({
        role: "super_admin", companyId: null, name: "ChefoTech Admin", email: env.SEED_SUPERADMIN_EMAIL.toLowerCase(),
        passwordHash: await bcrypt.hash(env.SEED_SUPERADMIN_PASSWORD, 12), status: "active", emailVerifiedAt: new Date(), passwordChangedAt: new Date(),
      });
      console.log(`✓ super admin ${env.SEED_SUPERADMIN_EMAIL} created (password from .env)`);
    }
  }

  if (process.argv.includes("--demo")) {
    const email = "owner@demo.chefotrack.local";
    if (await Company.exists({ email: "demo@demo.chefotrack.local" })) {
      console.log("✓ demo company already exists");
    } else {
      const password = process.env.SEED_DEMO_PASSWORD || "Demo@12345";
      const company = await Company.create({
        name: "Demo Field Services", code: "DEMO01", email: "demo@demo.chefotrack.local", phone: "+910000000000",
        address: { line: "KIIT Square", city: "Bhubaneswar", state: "Odisha", pin: "751024" }, industry: "Field services", timezone: "Asia/Kolkata",
        emailVerifiedAt: new Date(),
      });
      const owner = await User.create({ companyId: company._id, role: "company_owner", name: "Demo Owner", email, phone: "+910000000001", passwordHash: await bcrypt.hash(password, 12), status: "active", emailVerifiedAt: new Date() });
      company.ownerUserId = owner._id;
      await company.save();
      await CompanySettings.create({ companyId: company._id });
      await Subscription.create({ companyId: company._id, planKey: "professional", status: "active" });
      const shift = await Shift.create({ companyId: company._id, name: "General shift", start: "09:30", end: "18:30", isDefault: true });
      const [ops] = await Department.create([{ companyId: company._id, name: "Field Operations" }, { companyId: company._id, name: "Sales" }]);
      const [exec] = await Designation.create([{ companyId: company._id, name: "Field Executive" }, { companyId: company._id, name: "Supervisor" }]);
      const zone = await Zone.create({ companyId: company._id, name: "KIIT Square Office", type: "office", center: { lat: 20.3534, lng: 85.8195 }, radius: 200, address: "KIIT Square, Bhubaneswar" });
      for (let i = 1; i <= 5; i++) {
        const emp = await Employee.create({
          companyId: company._id, code: `DEMO${String(i).padStart(3, "0")}`, name: `Demo Employee ${i}`, email: `emp${i}@demo.chefotrack.local`,
          departmentId: ops._id, designationId: exec._id, shiftId: shift._id, zoneIds: [zone._id], status: "active", trackingConsentAt: new Date(),
        });
        const u = await User.create({ companyId: company._id, role: "employee", name: emp.name, email: emp.email!, passwordHash: await bcrypt.hash(password, 12), status: "active", employeeId: emp._id });
        emp.userId = u._id;
        await emp.save();
      }
      console.log(`✓ demo company DEMO01 created — owner ${email}, employees emp1..5@demo.chefotrack.local (password from SEED_DEMO_PASSWORD or the documented demo default)`);
    }
  }
  await disconnectDatabase();
}

main().catch(async (e) => {
  console.error(e);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
