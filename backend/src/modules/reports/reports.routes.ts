import { withLiveFigures } from "../attendance/attendance.service";
import { Router, type Response } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { madeWithChefoTrack } from "../../services/pdf-brand";
import { authenticate, cid, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Attendance, BreakRecord, Company, Department, Employee, GeofenceEvent, LeaveRequest, LocationRecord, TrackingSession } from "../../models";
import { ah, badRequest, forbidden } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { addDays, dateIn, dateRange, fmtTime, instantAt } from "../../utils/time";
import { trackDistance } from "../../utils/geo";
import { loadSettings } from "../settings/settings.service";

const r = Router();
r.use(authenticate, requirePermission("reports.view"));

const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const query = z
  .object({
    from: DATE.optional(),
    to: DATE.optional(),
    employeeId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    departmentId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    format: z.enum(["json", "csv", "xlsx", "pdf"]).default("json"),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: "`from` must be before `to`", path: ["from"] });

export const REPORT_TYPES = {
  attendance: "Attendance register",
  summary: "Attendance summary by employee",
  late: "Late arrivals",
  overtime: "Overtime",
  breaks: "Breaks",
  zones: "Zone visits",
  distance: "Distance travelled",
  leaves: "Leaves",
} as const;
type ReportType = keyof typeof REPORT_TYPES;

export interface Table {
  title: string;
  columns: { key: string; label: string; width?: number }[];
  rows: Record<string, string | number | null>[];
}

const hhmm = (m: number) => `${Math.floor((m || 0) / 60)}:${String((m || 0) % 60).padStart(2, "0")}`;

async function build(type: ReportType, companyId: Types.ObjectId, scope: Types.ObjectId[] | null, q: z.infer<typeof query>, tz: string): Promise<Table> {
  const to = q.to ?? dateIn(tz);
  const from = q.from ?? addDays(to, -6);
  if (dateRange(from, to).length > 93) throw badRequest("Choose a range of at most 93 days.");
  const empFilter: Record<string, unknown> = { companyId, deletedAt: null };
  if (scope) empFilter._id = { $in: scope };
  if (q.employeeId) {
    if (scope && !scope.some((s) => s.equals(q.employeeId!))) throw forbidden("This employee is not assigned to you.");
    empFilter._id = new Types.ObjectId(q.employeeId);
  }
  if (q.departmentId) empFilter.departmentId = new Types.ObjectId(q.departmentId);
  const emps = await Employee.find(empFilter, { name: 1, code: 1, departmentId: 1 }).sort({ name: 1 }).lean();
  const depts = new Map((await Department.find({ companyId }).lean()).map((d) => [String(d._id), d.name]));
  const info = new Map(emps.map((e) => [String(e._id), { name: e.name, code: e.code, dept: e.departmentId ? depts.get(String(e.departmentId)) ?? "" : "" }]));
  const ids = emps.map((e) => e._id);
  const base = { companyId, employeeId: { $in: ids } };
  const who = (id: unknown) => info.get(String(id)) ?? { name: "?", code: "", dept: "" };
  const range = `${from} to ${to}`;

  switch (type) {
    case "attendance":
    case "late":
    case "overtime": {
      const f: Record<string, unknown> = { ...base, date: { $gte: from, $lte: to } };
      if (type === "late") f.late = true;
      if (type === "overtime") f.overtimeMinutes = { $gt: 0 };
      const rows = await withLiveFigures(await Attendance.find(f).sort({ date: 1 }).lean());
      return {
        title: `${REPORT_TYPES[type]} · ${range}`,
        columns: [
          { key: "date", label: "Date", width: 11 }, { key: "code", label: "Emp ID", width: 10 }, { key: "name", label: "Name", width: 22 },
          { key: "dept", label: "Department", width: 16 }, { key: "status", label: "Status", width: 11 }, { key: "in", label: "In", width: 9 },
          { key: "out", label: "Out", width: 9 }, { key: "worked", label: "Worked", width: 8 }, { key: "breaks", label: "Break", width: 7 },
          { key: "late", label: "Late (min)", width: 9 }, { key: "ot", label: "OT", width: 7 }, { key: "zone", label: "Check-in zone", width: 16 },
          { key: "flags", label: "Flags", width: 18 },
        ],
        rows: rows.map((a) => ({
          date: a.date, code: who(a.employeeId).code, name: who(a.employeeId).name, dept: who(a.employeeId).dept, status: a.status.replace("_", " "),
          in: fmtTime(a.checkIn?.at, tz), out: fmtTime(a.checkOut?.at, tz), worked: hhmm(a.workedMinutes), breaks: hhmm(a.breakMinutes),
          late: a.lateMinutes || "", ot: a.overtimeMinutes ? hhmm(a.overtimeMinutes) : "", zone: a.checkIn?.zoneName ?? "",
          flags: [...(a.flags ?? []), a.manual ? "manual" : ""].filter(Boolean).join(", "),
        })),
      };
    }
    case "summary": {
      const agg = await Attendance.aggregate([
        { $match: { ...base, date: { $gte: from, $lte: to } } },
        {
          $group: {
            _id: "$employeeId",
            present: { $sum: { $cond: [{ $in: ["$status", ["present", "late"]] }, 1, 0] } },
            late: { $sum: { $cond: ["$late", 1, 0] } },
            half: { $sum: { $cond: [{ $eq: ["$status", "half_day"] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ["$status", "absent"] }, 1, 0] } },
            leave: { $sum: { $cond: [{ $eq: ["$status", "on_leave"] }, 1, 0] } },
            incomplete: { $sum: { $cond: [{ $eq: ["$status", "incomplete"] }, 1, 0] } },
            worked: { $sum: "$workedMinutes" },
            ot: { $sum: "$overtimeMinutes" },
          },
        },
      ]);
      const by = new Map(agg.map((a) => [String(a._id), a]));
      return {
        title: `${REPORT_TYPES.summary} · ${range}`,
        columns: [
          { key: "code", label: "Emp ID", width: 10 }, { key: "name", label: "Name", width: 24 }, { key: "dept", label: "Department", width: 16 },
          { key: "present", label: "Present", width: 8 }, { key: "late", label: "Late", width: 6 }, { key: "half", label: "Half day", width: 8 },
          { key: "absent", label: "Absent", width: 7 }, { key: "leave", label: "Leave", width: 6 }, { key: "incomplete", label: "Incomplete", width: 10 },
          { key: "worked", label: "Worked (h:m)", width: 12 }, { key: "ot", label: "OT (h:m)", width: 9 },
        ],
        rows: emps.map((e) => {
          const a = by.get(String(e._id));
          return {
            code: e.code, name: e.name, dept: who(e._id).dept, present: a?.present ?? 0, late: a?.late ?? 0, half: a?.half ?? 0, absent: a?.absent ?? 0,
            leave: a?.leave ?? 0, incomplete: a?.incomplete ?? 0, worked: hhmm(a?.worked ?? 0), ot: hhmm(a?.ot ?? 0),
          };
        }),
      };
    }
    case "breaks": {
      const rows = await BreakRecord.find({ ...base, startAt: { $gte: instantAt(tz, from, "00:00"), $lt: instantAt(tz, addDays(to, 1), "00:00") } }).sort({ startAt: 1 }).lean();
      return {
        title: `${REPORT_TYPES.breaks} · ${range}`,
        columns: [
          { key: "date", label: "Date", width: 11 }, { key: "code", label: "Emp ID", width: 10 }, { key: "name", label: "Name", width: 22 },
          { key: "type", label: "Type", width: 10 }, { key: "start", label: "Start", width: 9 }, { key: "end", label: "End", width: 9 }, { key: "minutes", label: "Minutes", width: 8 },
        ],
        rows: rows.map((b) => ({
          date: dateIn(tz, b.startAt), code: who(b.employeeId).code, name: who(b.employeeId).name, type: b.type,
          start: fmtTime(b.startAt, tz), end: b.endAt ? fmtTime(b.endAt, tz) : "open", minutes: b.minutes,
        })),
      };
    }
    case "zones": {
      const rows = await GeofenceEvent.find({ ...base, at: { $gte: instantAt(tz, from, "00:00"), $lt: instantAt(tz, addDays(to, 1), "00:00") } })
        .sort({ at: 1 })
        .populate("zoneId", "name")
        .lean();
      return {
        title: `${REPORT_TYPES.zones} · ${range}`,
        columns: [
          { key: "date", label: "Date", width: 11 }, { key: "time", label: "Time", width: 9 }, { key: "code", label: "Emp ID", width: 10 },
          { key: "name", label: "Name", width: 22 }, { key: "zone", label: "Zone", width: 20 }, { key: "event", label: "Event", width: 7 },
          { key: "inside", label: "Time inside (min)", width: 14 }, { key: "accuracy", label: "Accuracy (m)", width: 11 }, { key: "source", label: "Decided by", width: 11 },
        ],
        rows: rows.map((g) => ({
          date: dateIn(tz, g.at), time: fmtTime(g.at, tz), code: who(g.employeeId).code, name: who(g.employeeId).name,
          zone: (g.zoneId as unknown as { name: string })?.name ?? "", event: g.type, inside: g.durationMinutes ?? "",
          accuracy: g.accuracy != null ? Math.round(g.accuracy) : "", source: g.source,
        })),
      };
    }
    case "distance": {
      if (dateRange(from, to).length > 31) throw badRequest("Distance reports cover at most 31 days.");
      const atts = await Attendance.find({ ...base, date: { $gte: from, $lte: to }, trackingSessionId: { $ne: null } }, { employeeId: 1, date: 1, trackingSessionId: 1, workedMinutes: 1 }).lean();
      // A day can have several tracking sessions: checking in again after a check-out starts a new one,
      // and the attendance only remembers the latest. Count them all.
      const sessions = atts.length ? await TrackingSession.find({ attendanceId: { $in: atts.map((a) => a._id) } }, { attendanceId: 1 }).lean() : [];
      const out: Table["rows"] = [];
      for (const a of atts) {
        const ids = sessions.filter((s) => String(s.attendanceId) === String(a._id)).map((s) => String(s._id));
        if (!ids.includes(String(a.trackingSessionId))) ids.push(String(a.trackingSessionId));
        const pts = await LocationRecord.find({ sessionId: { $in: ids }, $or: [{ accuracy: null }, { accuracy: { $lte: 100 } }] }, { loc: 1, deviceTime: 1, sessionId: 1, isMock: 1 }).sort({ deviceTime: 1 }).lean();
        // Mock (fake GPS) points and the off-duty stretch between sessions are not travel.
        const km = trackDistance(pts.map((p) => ({ lat: p.loc!.coordinates[1], lng: p.loc!.coordinates[0], t: p.deviceTime.getTime(), sessionId: p.sessionId, isMock: p.isMock }))) / 1000;
        out.push({ date: a.date, code: who(a.employeeId).code, name: who(a.employeeId).name, km: Math.round(km * 100) / 100, points: pts.filter((p) => !p.isMock).length, worked: hhmm(a.workedMinutes) });
      }
      out.sort((x, y) => String(x.date).localeCompare(String(y.date)));
      return {
        title: `${REPORT_TYPES.distance} · ${range}`,
        columns: [
          { key: "date", label: "Date", width: 11 }, { key: "code", label: "Emp ID", width: 10 }, { key: "name", label: "Name", width: 22 },
          { key: "km", label: "Distance (km)", width: 12 }, { key: "points", label: "GPS points", width: 10 }, { key: "worked", label: "Worked", width: 8 },
        ],
        rows: out,
      };
    }
    case "leaves": {
      const rows = await LeaveRequest.find({ ...base, from: { $lte: to }, to: { $gte: from } }).sort({ from: 1 }).populate("reviewedBy", "name").lean();
      return {
        title: `${REPORT_TYPES.leaves} · ${range}`,
        columns: [
          { key: "code", label: "Emp ID", width: 10 }, { key: "name", label: "Name", width: 22 }, { key: "type", label: "Type", width: 8 },
          { key: "from", label: "From", width: 11 }, { key: "to", label: "To", width: 11 }, { key: "days", label: "Days", width: 6 },
          { key: "status", label: "Status", width: 10 }, { key: "by", label: "Decided by", width: 16 }, { key: "reason", label: "Reason", width: 30 },
        ],
        rows: rows.map((l) => ({
          code: who(l.employeeId).code, name: who(l.employeeId).name, type: l.type, from: l.from, to: l.to, days: l.days, status: l.status,
          by: (l.reviewedBy as unknown as { name: string })?.name ?? "", reason: l.reason,
        })),
      };
    }
  }
}

function csvCell(v: unknown) {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // no formula injection in spreadsheets
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function send(res: Response, t: Table, format: string, filename: string, companyName: string) {
  if (format === "json") return res.json(t);
  if (format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}.csv"`);
    return res.send("﻿" + [t.columns.map((c) => csvCell(c.label)).join(","), ...t.rows.map((r) => t.columns.map((c) => csvCell(r[c.key])).join(","))].join("\n"));
  }
  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "ChefoTrack";
    const ws = wb.addWorksheet("Report", { views: [{ state: "frozen", ySplit: 3 }] });
    ws.addRow([`${companyName} — ${t.title}`]).font = { bold: true, size: 13 };
    ws.addRow([`Generated ${new Date().toISOString()}`]).font = { color: { argb: "FF6B778C" }, size: 9 };
    const head = ws.addRow(t.columns.map((c) => c.label));
    head.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8F0FB" } };
      cell.border = { bottom: { style: "thin", color: { argb: "FFB8C7DE" } } };
    });
    for (const r of t.rows) ws.addRow(t.columns.map((c) => r[c.key] ?? ""));
    t.columns.forEach((c, i) => (ws.getColumn(i + 1).width = (c.width ?? 12) + 2));
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}.xlsx"`);
    await wb.xlsx.write(res);
    return res.end();
  }
  // pdf
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 30, bufferPages: true });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}.pdf"`);
  doc.pipe(res);
  doc.fillColor("#1f5faf").fontSize(15).text("ChefoTrack", { continued: true }).fillColor("#0f1b33").text(`  ${companyName}`);
  doc.fontSize(11).fillColor("#0f1b33").text(t.title);
  doc.fontSize(8).fillColor("#6b778c").text(`Generated ${new Date().toUTCString()}`).moveDown(0.6);
  const totalW = t.columns.reduce((s, c) => s + (c.width ?? 12), 0);
  const usable = doc.page.width - 60;
  const widths = t.columns.map((c) => ((c.width ?? 12) / totalW) * usable);
  const drawRow = (vals: string[], bold: boolean) => {
    const y = doc.y;
    let x = 30;
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(7.5).fillColor("#0f1b33");
    const h = Math.max(...vals.map((v, i) => doc.heightOfString(v, { width: widths[i] - 4 }))) + 4;
    if (y + h > doc.page.height - 30) {
      doc.addPage();
      return drawRow(vals, bold);
    }
    if (bold) doc.rect(30, y - 1, usable, h).fill("#e8f0fb").fillColor("#0f1b33");
    vals.forEach((v, i) => {
      doc.text(v, x + 2, y + 1, { width: widths[i] - 4 });
      x += widths[i];
    });
    doc.y = y + h;
    doc.moveTo(30, doc.y).lineTo(30 + usable, doc.y).strokeColor("#e3e8f2").lineWidth(0.5).stroke();
  };
  drawRow(t.columns.map((c) => c.label), true);
  for (const r of t.rows) drawRow(t.columns.map((c) => String(r[c.key] ?? "")), false);
  if (!t.rows.length) doc.moveDown().fontSize(9).fillColor("#6b778c").text("No records in this range.");
  // Page numbers and the linked "Made with ChefoTrack" credit at the foot of every page.
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const y = doc.page.height - 20;
    madeWithChefoTrack(doc, 30, y, { width: usable });
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.font("Helvetica").fontSize(6.5).fillColor("#94A3B8").text(`Page ${i - range.start + 1} of ${range.count}`, 30, y, { width: usable, align: "right", lineBreak: false });
    doc.page.margins.bottom = bottom;
  }
  doc.end();
}

r.get("/", ah(async (_req, res) => res.json({ types: Object.entries(REPORT_TYPES).map(([key, label]) => ({ key, label })) })));

r.get(
  "/:type",
  validate(query, "query"),
  ah(async (req, res) => {
    const type = req.params.type as ReportType;
    if (!(type in REPORT_TYPES)) throw badRequest(`Unknown report. Choose one of: ${Object.keys(REPORT_TYPES).join(", ")}.`);
    const companyId = cid(req);
    const q = req.query as unknown as z.infer<typeof query>;
    if (q.format !== "json") {
      if (!req.auth!.permissions.has("reports.export")) throw forbidden("Missing permission: reports.export.", "MISSING_PERMISSION");
    }
    const { tz } = await loadSettings(companyId);
    const t = await build(type, companyId, req.auth!.employeeScope, q, tz);
    const company = await Company.findById(companyId, { name: 1 }).lean();
    if (q.format !== "json") await audit(req, { action: "report.export", entity: "Report", entityId: type, meta: { ...q } });
    await send(res, t, q.format, `chefotrack-${type}-${q.from ?? ""}-${q.to ?? dateIn(tz)}`.replace(/-+$/, ""), company?.name ?? "");
  }),
);

export default r;
