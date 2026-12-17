/* Tests never touch the real database: they use <db>_test (from TEST_MONGODB_URI,
   or MONGODB_URI with the database name swapped) and drop it when done. */
import dotenv from "dotenv";

dotenv.config();
const base = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "";
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || base.replace(/\/([A-Za-z0-9_-]+)(\?|$)/, (_m, db, tail) => `/${db}_test${tail}`);
if (!/_test(\?|$)/.test(process.env.MONGODB_URI)) throw new Error("Refusing to run tests: the test database name must end in _test");
process.env.NODE_ENV = "test";
process.env.MAIL_ENABLED = "false";
process.env.JOBS_ENABLED = "false";
// Tests never call paid map services: no road matching, no address lookups.
process.env.ROAD_SNAP = "off";
process.env.GEOCODER = "off";
