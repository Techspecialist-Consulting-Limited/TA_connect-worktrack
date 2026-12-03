import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["staff", "executive", "supervisor"]);
export const workStatus = pgEnum("work_status", ["in_progress", "completed", "blocked"]);
export const workLocation = pgEnum("work_location", ["office", "field", "remote", "other"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

const bytes = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

export const departments = pgTable("departments", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
});

/** A person who can sign in. Accounts are seeded: there is no registration or invitation. */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    /** Raised when the password changes, which ends every other session. */
    passwordVersion: integer("password_version").notNull().default(1),
    role: userRole("role").notNull(),
    fullName: text("full_name").notNull(),
    staffCode: text("staff_code").notNull().unique(),
    jobTitle: text("job_title").notNull(),
    departmentId: uuid("department_id").references(() => departments.id),
    /** Small photograph stored as a data URL. */
    avatarUrl: text("avatar_url"),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("users_email_key").on(sql`lower(${t.email})`),
    check("users_name_not_blank", sql`length(btrim(full_name)) > 0`),
  ]
);

export const programmes = pgTable(
  "programmes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    name: text("name").notNull().unique(),
    shortName: text("short_name").notNull(),
    /** 'operations' is work that belongs to no programme. */
    kind: text("kind").$type<"programme" | "operations">().notNull().default("programme"),
    parentId: uuid("parent_id").references((): AnyPgColumn => programmes.id),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  () => [check("programmes_kind_check", sql`kind IN ('programme', 'operations')`)]
);

/** Programmes shown on a person's profile. It does not limit what they may log. */
export const userProgrammes = pgTable(
  "user_programmes",
  {
    userId: uuid("user_id").notNull().references(() => users.id),
    programmeId: uuid("programme_id").notNull().references(() => programmes.id),
  },
  (t) => [primaryKey({ name: "user_programmes_pkey", columns: [t.userId, t.programmeId] })]
);

/** One activity on one date. Time is held in whole minutes. */
export const workLogs = pgTable(
  "work_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    programmeId: uuid("programme_id").notNull().references(() => programmes.id),
    /** Calendar date in Africa/Lagos. */
    workDate: date("work_date", { mode: "string" }).notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    status: workStatus("status").notNull(),
    location: workLocation("location"),
    outcome: text("outcome"),
    blocker: text("blocker"),
    /** Raised on each change, so two edits cannot silently overwrite one another. */
    version: integer("version").notNull().default(1),
    /** A removed record is kept for the audit trail and counted nowhere. */
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("work_logs_user_date_idx").on(t.userId, t.workDate),
    index("work_logs_programme_date_idx").on(t.programmeId, t.workDate),
    index("work_logs_date_idx").on(t.workDate),
    check("work_logs_duration_check", sql`duration_minutes BETWEEN 1 AND 1440`),
    check("work_logs_title_not_blank", sql`length(btrim(title)) > 0`),
    check("work_logs_description_not_blank", sql`length(btrim(description)) > 0`),
    check("work_logs_blocker_required", sql`status <> 'blocked' OR length(btrim(coalesce(blocker, ''))) > 0`),
  ]
);

/** A file is first uploaded on its own, then linked to a record when the record is saved. */
export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    workLogId: uuid("work_log_id").references(() => workLogs.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("attachments_log_idx").on(t.workLogId),
    index("attachments_pending_idx").on(t.userId, t.createdAt).where(sql`work_log_id IS NULL`),
    check("attachments_size_check", sql`size_bytes BETWEEN 1 AND 10485760`),
  ]
);

/** File contents, apart from their details so that lists never load them. */
export const attachmentContents = pgTable("attachment_contents", {
  attachmentId: uuid("attachment_id").primaryKey().references(() => attachments.id, { onDelete: "cascade" }),
  content: bytes("content").notNull(),
});

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id"),
    oldValues: jsonb("old_values"),
    newValues: jsonb("new_values"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_events_entity_idx").on(t.entityType, t.entityId)]
);

/**
 * A stretch of leave: whole scheduled working days from start to end, inclusive. It is not a
 * work record and holds no hours of its own; the schedule says what each day covers. Cancelled
 * leave is kept for the audit trail. Overlapping live periods are refused by the database.
 */
export const leavePeriods = pgTable(
  "leave_periods",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    version: integer("version").notNull().default(1),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("leave_periods_user_idx").on(t.userId, t.startDate), check("leave_periods_dates_check", sql`end_date >= start_date`)]
);

/** Backend configuration, such as the working schedule. There is no screen for it. */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
