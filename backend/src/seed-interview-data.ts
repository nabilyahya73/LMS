import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import mysql, { type RowDataPacket } from "mysql2/promise";

interface CompanyRound {
  name: string;
  minutes: number | null;
  format: string | null;
}

interface CompanyJsonItem {
  company: string;
  slug: string;
  url: string;
  questions: number;
  last_reported: string | null;
  loop_summary: string | null;
  rounds: CompanyRound[];
}

interface CompaniesDataset {
  updated: string;
  source: string;
  companies: CompanyJsonItem[];
}

interface QuestionCsvRecord {
  company: string;
  companySlug: string;
  question: string;
  url: string;
  type: string;
  round: string;
  frequency: string | null;
  lastAsked: string | null;
}

interface IdRow extends RowDataPacket {
  id: string;
}

function getProjectRootDir(): string {
  try {
    const currentFile = fileURLToPath(import.meta.url);
    const currentDir = path.dirname(currentFile);
    const baseName = path.basename(currentDir);
    if (baseName === "src" || baseName === "dist" || baseName === "build") {
      return path.dirname(currentDir);
    }
    return currentDir;
  } catch {
    return process.cwd();
  }
}

function loadEnvIfPresent(projectRoot: string): void {
  const envCandidates = [
    path.join(projectRoot, ".env"),
    path.join(process.cwd(), ".env"),
  ];

  for (const envPath of envCandidates) {
    if (!fs.existsSync(envPath)) continue;

    const content = fs.readFileSync(envPath, "utf-8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;

      const eqIndex = line.indexOf("=");
      if (eqIndex === -1) continue;

      const key = line.slice(0, eqIndex).trim();
      let value = line.slice(eqIndex + 1).trim();

      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (key && !(key in process.env)) {
        process.env[key] = value;
      }
    }
    break;
  }
}

function resolveDatasetPath(filename: string, projectRoot: string): string {
  const candidates = [
    path.join(projectRoot, filename),
    path.join(process.cwd(), filename),
    path.join(projectRoot, "src", filename),
    path.join(projectRoot, "src", "data", filename),
    path.join(process.cwd(), "src", "data", filename),
    path.join(projectRoot, "data", filename),
    path.join(process.cwd(), "data", filename),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `Could not find "${filename}". Place it in the project root or src/ folder.`,
  );
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line.charAt(i);
    if (ch === '"') {
      if (inQuotes && line.charAt(i + 1) === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  fields.push(current.trim());
  return fields;
}

function readCompanies(projectRoot: string): CompanyJsonItem[] {
  const filePath = resolveDatasetPath("companies.json", projectRoot);
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as CompaniesDataset;

  if (!Array.isArray(parsed.companies)) {
    throw new Error(
      'Invalid "companies.json" format: expected "companies" array.',
    );
  }

  return parsed.companies;
}

function readQuestions(projectRoot: string): QuestionCsvRecord[] {
  const filePath = resolveDatasetPath("questions.csv", projectRoot);
  const raw = fs.readFileSync(filePath, "utf-8");
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line): line is string => line.length > 0);

  if (lines.length <= 1) return [];

  const records: QuestionCsvRecord[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    const cols = parseCsvLine(line);
    const company = (cols[0] ?? "").trim();
    const companySlug = (cols[1] ?? "").trim();
    const question = (cols[2] ?? "").trim();
    const url = (cols[3] ?? "").trim();
    const type = (cols[4] ?? "").trim();
    const round = (cols[5] ?? "").trim();
    const frequency = cols[6] ? cols[6].trim() : null;
    const lastAsked = cols[7] ? cols[7].trim() : null;

    if (!company || !question) continue;

    records.push({
      company,
      companySlug,
      question,
      url,
      type,
      round,
      frequency,
      lastAsked,
    });
  }

  return records;
}

function computeQuestionHash(q: QuestionCsvRecord): string {
  return crypto
    .createHash("sha256")
    .update(`${q.companySlug}|${q.type}|${q.round}|${q.question}`)
    .digest("hex");
}

function normalizeDateOrNull(value: string | null): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? null;
}

async function seedDatabase(): Promise<void> {
  const projectRoot = getProjectRootDir();
  loadEnvIfPresent(projectRoot);

  const dbHost = process.env.DB_HOST || "127.0.0.1";
  const dbPort = Number(process.env.DB_PORT || 3306);
  const dbUser = process.env.DB_USER || "root";
  const dbPassword = process.env.DB_PASSWORD || "";
  const dbName = process.env.DB_NAME || "lms";

  const connection = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    database: dbName,
    multipleStatements: false,
  });

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`interview_companies\` (
        \`id\` char(36) NOT NULL DEFAULT (uuid()),
        \`company\` varchar(150) NOT NULL,
        \`slug\` varchar(150) NOT NULL,
        \`url\` varchar(500) DEFAULT NULL,
        \`questions_count\` int NOT NULL DEFAULT 0,
        \`last_reported\` date DEFAULT NULL,
        \`loop_summary\` text,
        \`rounds\` json DEFAULT NULL,
        \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_interview_companies_slug\` (\`slug\`),
        KEY \`idx_interview_companies_name\` (\`company\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`interview_questions\` (
        \`id\` char(36) NOT NULL DEFAULT (uuid()),
        \`company_id\` char(36) DEFAULT NULL,
        \`company\` varchar(150) NOT NULL,
        \`company_slug\` varchar(150) NOT NULL,
        \`question\` text NOT NULL,
        \`url\` varchar(500) DEFAULT NULL,
        \`type\` varchar(100) NOT NULL,
        \`round\` varchar(100) NOT NULL,
        \`frequency\` varchar(50) DEFAULT NULL,
        \`last_asked\` date DEFAULT NULL,
        \`question_hash\` char(64) NOT NULL,
        \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_interview_questions_hash\` (\`question_hash\`),
        KEY \`idx_interview_questions_company_slug\` (\`company_slug\`),
        KEY \`idx_interview_questions_type\` (\`type\`),
        KEY \`idx_interview_questions_round\` (\`round\`),
        CONSTRAINT \`fk_interview_questions_company\`
          FOREIGN KEY (\`company_id\`) REFERENCES \`interview_companies\` (\`id\`)
          ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    const companies = readCompanies(projectRoot);
    const questions = readQuestions(projectRoot);

    await connection.beginTransaction();

    const companyIdBySlug = new Map<string, string>();

    for (const comp of companies) {
      const id = crypto.randomUUID();
      const lastReported = normalizeDateOrNull(comp.last_reported);

      await connection.execute(
        `
        INSERT INTO \`interview_companies\`
          (\`id\`, \`company\`, \`slug\`, \`url\`, \`questions_count\`, \`last_reported\`, \`loop_summary\`, \`rounds\`)
        VALUES
          (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          \`company\` = VALUES(\`company\`),
          \`url\` = VALUES(\`url\`),
          \`questions_count\` = VALUES(\`questions_count\`),
          \`last_reported\` = VALUES(\`last_reported\`),
          \`loop_summary\` = VALUES(\`loop_summary\`),
          \`rounds\` = VALUES(\`rounds\`)
        `,
        [
          id,
          comp.company,
          comp.slug,
          comp.url || null,
          Number(comp.questions) || 0,
          lastReported,
          comp.loop_summary || null,
          JSON.stringify(comp.rounds ?? []),
        ],
      );

      const [rows] = await connection.execute<IdRow[]>(
        `SELECT \`id\` FROM \`interview_companies\` WHERE \`slug\` = ? LIMIT 1`,
        [comp.slug],
      );

      const dbCompanyId = rows[0]?.id;
      if (dbCompanyId) {
        companyIdBySlug.set(comp.slug.toLowerCase(), dbCompanyId);
      }
    }

    let insertedCount = 0;

    for (const q of questions) {
      const id = crypto.randomUUID();
      const hash = computeQuestionHash(q);
      const companyId =
        companyIdBySlug.get(q.companySlug.toLowerCase()) ?? null;
      const lastAsked = normalizeDateOrNull(q.lastAsked);

      const [result] = await connection.execute<mysql.ResultSetHeader>(
        `
        INSERT IGNORE INTO \`interview_questions\`
          (\`id\`, \`company_id\`, \`company\`, \`company_slug\`, \`question\`, \`url\`, \`type\`, \`round\`, \`frequency\`, \`last_asked\`, \`question_hash\`)
        VALUES
          (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          id,
          companyId,
          q.company,
          q.companySlug,
          q.question,
          q.url || null,
          q.type,
          q.round,
          q.frequency,
          lastAsked,
          hash,
        ],
      );

      if (result.affectedRows > 0) {
        insertedCount++;
      }
    }

    await connection.commit();

    console.log(
      `Done! Synced ${companies.length} companies and inserted ${insertedCount} new questions (total parsed: ${questions.length}) into "${dbName}".`,
    );
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

seedDatabase().catch((err: unknown) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
