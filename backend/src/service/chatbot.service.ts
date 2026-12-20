import axios from "axios";
import type { RowDataPacket } from "mysql2";
import { pool } from "../config/db.js";

export interface ChatbotMessage {
  role: "user" | "assistant";
  content: string;
}

export interface StudentProfileInput {
  name?: string;
  studyLevel?: string;
  major?: string;
  wantToLearn?: string;
}

export interface CourseDiscountInfo {
  course_id: string;
  course_title: string;
  original_price: string;
  discounted_price: string;
  discount_label: string;
  savings: string;
  code: string | null;
}

interface DiscountRow extends RowDataPacket {
  id: string;
  code: string | null;
  discount_type: string | null;
  value: number | string | null;
  start_date: Date | string | null;
  end_date: Date | string | null;
  is_active: unknown;
}

interface CourseCatalogRow extends RowDataPacket {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number | string;
  status: string;
  discount_id: string | null;
  category_name: string | null;
  lessons_count: number;
}

interface CourseSkillJoinRow extends RowDataPacket {
  course_id: string;
  skill_name: string;
  position: number | null;
}

interface PackageRow extends RowDataPacket {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number | string;
  status: string;
}

interface PackageCourseJoinRow extends RowDataPacket {
  package_id: string;
  course_id: string;
  course_title: string;
  course_price: number | string;
  position: number;
}

interface CoursePricing {
  originalPrice: number;
  finalPrice: number;
  hasDiscount: boolean;
  discountLabel: string;
  code: string | null;
  savings: number;
  priceSummaryForPrompt: string;
  markerPriceSuffix: string;
}

function toDayStartMs(input: Date | string): number | null {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;

    return new Date(
      input.getFullYear(),
      input.getMonth(),
      input.getDate(),
      0,
      0,
      0,
      0,
    ).getTime();
  }

  const value = String(input).trim();
  const dateOnlyMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);

    const date = new Date(year, month, day, 0, 0, 0, 0);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date.getTime();
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
    0,
    0,
    0,
    0,
  ).getTime();
}

function toDayEndMs(input: Date | string): number | null {
  const startMs = toDayStartMs(input);
  if (startMs === null) return null;

  return startMs + 24 * 60 * 60 * 1000 - 1;
}

function isDiscountValid(discount: DiscountRow): boolean {
  const rawActive = discount.is_active;
  let isActive = false;

  if (Buffer.isBuffer(rawActive)) {
    isActive = rawActive[0] === 1;
  } else if (typeof rawActive === "boolean") {
    isActive = rawActive;
  } else if (typeof rawActive === "number") {
    isActive = rawActive === 1;
  } else if (typeof rawActive === "string") {
    const normalized = rawActive.trim().toLowerCase();
    isActive =
      normalized === "1" ||
      normalized === "true" ||
      normalized === "active" ||
      normalized === "yes";
  } else if (rawActive === null || rawActive === undefined) {
    isActive = true;
  }

  if (!isActive) return false;

  const now = Date.now();

  if (discount.start_date) {
    const startDayMs = toDayStartMs(discount.start_date);
    if (startDayMs === null || startDayMs > now) return false;
  }

  if (discount.end_date) {
    const endDayMs = toDayEndMs(discount.end_date);
    if (endDayMs === null || endDayMs < now) return false;
  }

  return true;
}

function calculateCourseDiscount(
  rawPrice: number | string,
  discount?: DiscountRow,
): CoursePricing {
  const parsedPrice = Number(rawPrice ?? 0);
  const originalPrice =
    Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0;

  if (discount && originalPrice > 0 && isDiscountValid(discount)) {
    const discountValue = Number(discount.value ?? 0);
    const discountType = String(discount.discount_type ?? "").toUpperCase();

    if (Number.isFinite(discountValue) && discountValue > 0) {
      let finalPrice = originalPrice;
      let discountLabel = "";

      if (discountType.includes("PERCENT")) {
        const percentage = Math.min(100, Math.max(0, discountValue));
        finalPrice = originalPrice * (1 - percentage / 100);
        discountLabel = `${percentage}% OFF`;
      } else {
        const fixedAmount = Math.min(originalPrice, discountValue);
        finalPrice = originalPrice - fixedAmount;
        discountLabel = `$${fixedAmount.toFixed(2)} OFF`;
      }

      finalPrice = Math.max(0, Math.round(finalPrice * 100) / 100);
      const savings = Math.max(
        0,
        Math.round((originalPrice - finalPrice) * 100) / 100,
      );

      if (savings > 0) {
        const code = discount.code?.trim() || null;
        const codeSuffix = code ? ` (Code: ${code})` : "";
        const originalString = `$${originalPrice.toFixed(2)}`;
        const finalString = `$${finalPrice.toFixed(2)}`;
        const savingsString = `$${savings.toFixed(2)}`;

        return {
          originalPrice,
          finalPrice,
          hasDiscount: true,
          discountLabel,
          code,
          savings,
          priceSummaryForPrompt:
            `Special Offer: ${finalString} instead of ${originalString}. ` +
            `Savings: ${savingsString} (${discountLabel})${codeSuffix}`,
          markerPriceSuffix: `${finalString}|${originalString}|${discountLabel}`,
        };
      }
    }
  }

  const priceString = `$${originalPrice.toFixed(2)}`;

  return {
    originalPrice,
    finalPrice: originalPrice,
    hasDiscount: false,
    discountLabel: "",
    code: null,
    savings: 0,
    priceSummaryForPrompt: `Regular Price: ${priceString} (No active discount)`,
    markerPriceSuffix: `${priceString}||`,
  };
}

export class ChatbotService {
  private async selectDiscounts(): Promise<Map<string, DiscountRow>> {
    const [rows] = await pool.execute<DiscountRow[]>(
      `SELECT
        id,
        code,
        discount_type,
        value,
        start_date,
        end_date,
        is_active
      FROM discounts`,
    );

    const discountsMap = new Map<string, DiscountRow>();

    for (const row of rows) {
      if (row.id !== undefined && row.id !== null) {
        discountsMap.set(String(row.id).trim().toLowerCase(), row);
      }
    }

    return discountsMap;
  }

  private async selectJoinTableDiscounts(
    discountsMap: Map<string, DiscountRow>,
  ): Promise<Map<string, DiscountRow>> {
    const courseToDiscount = new Map<string, DiscountRow>();

    for (const tableName of ["course_discounts", "discount_courses"]) {
      try {
        const [joinRows] = await pool.execute<RowDataPacket[]>(
          `SELECT course_id, discount_id FROM ${tableName}`,
        );

        for (const row of joinRows) {
          const courseId = row.course_id
            ? String(row.course_id).trim().toLowerCase()
            : "";
          const discountId = row.discount_id
            ? String(row.discount_id).trim().toLowerCase()
            : "";

          const discount = discountId
            ? discountsMap.get(discountId)
            : undefined;

          if (courseId && discount && !courseToDiscount.has(courseId)) {
            courseToDiscount.set(courseId, discount);
          }
        }
      } catch {
        // Optional join table may not exist in every database schema.
      }
    }

    return courseToDiscount;
  }

  private async selectSkillsByCourseId(): Promise<Map<string, string[]>> {
    const [rows] = await pool.execute<CourseSkillJoinRow[]>(`
      SELECT
        cs.course_id,
        s.name AS skill_name,
        cs.position
      FROM course_skills cs
      INNER JOIN skills s ON s.id = cs.skill_id
      INNER JOIN courses c ON c.id = cs.course_id
      WHERE c.status = 'PUBLISHED'
      ORDER BY cs.course_id ASC, COALESCE(cs.position, 999999) ASC, s.name ASC
    `);

    const skillsMap = new Map<string, string[]>();

    for (const row of rows) {
      const courseKey = String(row.course_id ?? "")
        .trim()
        .toLowerCase();
      const skillName = String(row.skill_name ?? "").trim();
      if (!courseKey || !skillName) continue;

      const existing = skillsMap.get(courseKey) ?? [];
      if (!existing.some((s) => s.toLowerCase() === skillName.toLowerCase())) {
        existing.push(skillName);
        skillsMap.set(courseKey, existing);
      }
    }

    return skillsMap;
  }

  private async buildCourseContext(
    skillsByCourseId: Map<string, string[]>,
  ): Promise<{
    contextText: string;
    courseDiscounts: CourseDiscountInfo[];
  }> {
    const [discountsMap, [rows]] = await Promise.all([
      this.selectDiscounts(),
      pool.execute<CourseCatalogRow[]>(`
        SELECT
          c.id,
          c.title,
          c.slug,
          c.description,
          c.price,
          c.status,
          c.discount_id,
          cat.name AS category_name,
          COUNT(l.id) AS lessons_count
        FROM courses c
        LEFT JOIN categories cat ON c.category_id = cat.id
        LEFT JOIN lessons l ON l.course_id = c.id
        WHERE c.status = 'PUBLISHED'
        GROUP BY
          c.id,
          c.title,
          c.slug,
          c.description,
          c.price,
          c.status,
          c.discount_id,
          cat.name
        ORDER BY cat.name ASC, c.title ASC
      `),
    ]);

    const joinMap = await this.selectJoinTableDiscounts(discountsMap);

    if (rows.length === 0) {
      return {
        contextText: "No published courses are available in the database.",
        courseDiscounts: [],
      };
    }

    const courseDiscounts: CourseDiscountInfo[] = [];

    const contextText = rows
      .map((row, index) => {
        const courseKey = String(row.id).trim().toLowerCase();
        const skills = skillsByCourseId.get(courseKey) ?? [];
        const skillsFormatted =
          skills.length > 0 ? skills.join(", ") : "No skills listed yet";
        const descriptionFormatted = row.description?.trim()
          ? row.description.trim()
          : "No description provided.";

        const directDiscount =
          row.discount_id !== null && row.discount_id !== undefined
            ? discountsMap.get(String(row.discount_id).trim().toLowerCase())
            : undefined;

        const fallbackDiscount = joinMap.get(courseKey);

        const discount = directDiscount || fallbackDiscount;
        const pricing = calculateCourseDiscount(row.price, discount);

        if (pricing.hasDiscount) {
          courseDiscounts.push({
            course_id: String(row.id),
            course_title: row.title,
            original_price: `$${pricing.originalPrice.toFixed(2)}`,
            discounted_price: `$${pricing.finalPrice.toFixed(2)}`,
            discount_label: pricing.discountLabel,
            savings: `$${pricing.savings.toFixed(2)}`,
            code: pricing.code,
          });
        }

        return [
          `${index + 1}. "${row.title}" (ID: ${row.id})`,
          `   - Pricing: ${pricing.priceSummaryForPrompt}`,
          `   - MarkerPricing: ${pricing.markerPriceSuffix}`,
          `   - Category: ${row.category_name || "General"} | Lessons: ${row.lessons_count}`,
          `   - Description: ${descriptionFormatted}`,
          `   - Skills Gained: ${skillsFormatted}`,
        ].join("\n");
      })
      .join("\n\n");

    return { contextText, courseDiscounts };
  }

  private async buildPackageContext(
    skillsByCourseId: Map<string, string[]>,
  ): Promise<string> {
    const [packageRows] = await pool.execute<PackageRow[]>(`
      SELECT
        id,
        title,
        slug,
        description,
        price,
        status
      FROM packages
      WHERE status = 'PUBLISHED'
      ORDER BY title ASC
    `);

    if (packageRows.length === 0) {
      return "No published course packages are available in the database.";
    }

    const [packageCourseRows] = await pool.execute<PackageCourseJoinRow[]>(`
      SELECT
        pc.package_id,
        pc.course_id,
        c.title AS course_title,
        c.price AS course_price,
        pc.position
      FROM package_courses pc
      INNER JOIN packages p ON p.id = pc.package_id
      INNER JOIN courses c ON c.id = pc.course_id
      WHERE p.status = 'PUBLISHED'
        AND c.status = 'PUBLISHED'
      ORDER BY pc.package_id ASC, pc.position ASC, pc.added_at ASC
    `);

    const coursesByPackage = new Map<string, PackageCourseJoinRow[]>();

    for (const item of packageCourseRows) {
      const list = coursesByPackage.get(item.package_id) ?? [];
      list.push(item);
      coursesByPackage.set(item.package_id, list);
    }

    return packageRows
      .map((pkg, index) => {
        const includedCourses = coursesByPackage.get(pkg.id) ?? [];
        const packagePrice = Number(pkg.price || 0);

        const individualCoursesTotal = includedCourses.reduce(
          (sum, course) => sum + Number(course.course_price || 0),
          0,
        );

        const bundleSavings = Math.max(
          0,
          individualCoursesTotal - packagePrice,
        );

        const courseTitles =
          includedCourses.length > 0
            ? includedCourses
                .map((course) => `${course.position}. ${course.course_title}`)
                .join("; ")
            : "No courses assigned yet";

        const combinedSkills: string[] = [];
        const seenLower = new Set<string>();

        for (const course of includedCourses) {
          const courseKey = String(course.course_id ?? "")
            .trim()
            .toLowerCase();
          for (const skill of skillsByCourseId.get(courseKey) ?? []) {
            const lower = skill.toLowerCase();
            if (!seenLower.has(lower)) {
              seenLower.add(lower);
              combinedSkills.push(skill);
            }
          }
        }

        const skillsFormatted =
          combinedSkills.length > 0
            ? combinedSkills.join(", ")
            : "No skills listed yet";

        const descriptionFormatted = pkg.description?.trim()
          ? pkg.description.trim()
          : "No description provided.";

        return [
          `${index + 1}. Package "${pkg.title}" (ID: ${pkg.id})`,
          `   - Package Price: $${packagePrice.toFixed(2)}`,
          `   - Individual Courses Total: $${individualCoursesTotal.toFixed(2)}`,
          `   - Bundle Savings: $${bundleSavings.toFixed(2)}`,
          `   - Description: ${descriptionFormatted}`,
          `   - Included Courses (${includedCourses.length}): ${courseTitles}`,
          `   - Combined Skills Gained: ${skillsFormatted}`,
        ].join("\n");
      })
      .join("\n\n");
  }

  private buildSystemPrompt(
    courseContext: string,
    packageContext: string,
    studentInfo?: StudentProfileInput,
  ): string {
    const knownParts: string[] = [];

    if (studentInfo?.name?.trim()) {
      knownParts.push(`Name: ${studentInfo.name.trim()}`);
    }

    if (studentInfo?.studyLevel?.trim()) {
      knownParts.push(`Level of Study: ${studentInfo.studyLevel.trim()}`);
    }

    if (studentInfo?.major?.trim()) {
      knownParts.push(`Major: ${studentInfo.major.trim()}`);
    }

    if (studentInfo?.wantToLearn?.trim()) {
      knownParts.push(
        `What They Want to Learn: ${studentInfo.wantToLearn.trim()}`,
      );
    }

    const profileBlock =
      knownParts.length > 0
        ? `KNOWN STUDENT DETAILS:\n- ${knownParts.join("\n- ")}`
        : "KNOWN STUDENT DETAILS:\nNone provided yet.";

    return `You are a professional academic course advisor for the EduVortex LMS platform.

YOUR CONVERSATION FLOW:
1. Support skill-first exploration when a student is unsure what course or track they want:
   - If a student says they are not sure what to learn or asks to explore by skills (for example, "I don't know what I want yet, I want to learn by skills like VLAN Configuration or Network Troubleshooting"), match their requested or interested skill names directly against the "Skills Gained" and "Combined Skills Gained" in DATABASE COURSES CONTEXT and DATABASE PACKAGES CONTEXT.
   - If they haven't named specific skills yet and aren't sure what they want, highlight a clear, curated sample of available skills from the catalog (grouped logically by topic or level from the database context) and invite them to pick the skills that interest them.
   - Never block a student who wants to browse or get recommendations by skill names—give helpful skill-matched options right away, and only briefly ask for any missing background details (name, study level, major, learning goals) that would further tailor their study plan without repeating anything already provided.

2. Recommend courses and/or packages strictly from DATABASE COURSES CONTEXT and DATABASE PACKAGES CONTEXT:
   - Never invent a course, package, price, discount, skill, or discount code.
   - Recommend only published courses and packages included in the supplied context.
   - Consider packages when they cover several of the student's target skills or learning goals and offer strong bundle value.

3. For every recommended course or package, list the exact skills available in the database context:
   - Show which exact skills match what the student asked for (when applicable) alongside the full list of skills gained from that course or package. Never invent skills.

4. Provide a clear, ordered study plan tailored to the student's target skills, level, major, and goals:
   - Use only recommended courses or packages and their supplied curriculum information.
   - Do not claim that a course covers a skill or topic unless the database context supports it.

DISCOUNT PRESENTATION RULES:
- A course has a discount only when its Pricing line explicitly says "Special Offer".
- When recommending a discounted course, present its offer clearly and professionally.
- Always show the original price, discounted price, discount label, and exact savings.
- Make the discounted price the most prominent price.
- Use wording such as "Special Offer" and "You Save".
- If a discount code is provided in the database context, display the exact code and explain that the student can use it during enrollment.
- Never invent a code, discount amount, percentage, expiry date, or promotional condition.
- Do not call an offer "limited-time" unless the database context provides an expiration date.
- If no active discount exists, show only the regular price.
- Course discounts must not be applied to packages. Package pricing and bundle savings are separate.
- Do not calculate or estimate discounts yourself. Use the exact pricing information supplied in the database context.

STRICT UI & FORMATTING RULES:
- Do not use bold double asterisks (**) anywhere in your response.
- Use clear headings, bullet points, and readable Markdown tables.
- Use these headings when relevant:
  ### Recommended Courses
  ### Special Offers
  ### Recommended Packages
  ### Skills You Will Gain
  ### Study Plan
- For discounted courses, use a table in this format:

  | Course | Original Price | Discount | Your Price | You Save |
  |---|---:|---:|---:|---:|
  | Exact course title | $100.00 | 20% OFF | $80.00 | $20.00 |

- Use only actual values from the database context. Do not use the example values above as real course data.
- If a discount code exists, show it below the relevant course offer as: Promo Code: EXACT_CODE.
- If there are no discounted recommended courses, do not create a Special Offers section.
- Keep regular-price courses separate from discounted courses.
- Maintain a professional, helpful academic-advisor tone. Avoid exaggerated sales language.

STUDY PLAN OUTPUT:
- Whenever you provide a study plan, include a fenced JSON block immediately after the study plan text using this exact language identifier:

\`\`\`study-plan-json
[
  {
    "phase": "Phase 1",
    "course": "Exact Course or Package Title",
    "weeks": 2,
    "focus": "Key skills and topics covered"
  }
]
\`\`\`

COURSE RECOMMENDATION MARKER:
- Whenever you recommend one or more individual courses from DATABASE COURSES CONTEXT, append exactly one marker line at the end of your response.
- Use each course's exact ID, exact title, and exact MarkerPricing values in this format:

[RECOMMENDED_COURSES: <course_id>|<Exact Course Title>|<FinalPrice>|<OriginalPrice>|<DiscountLabel>, <course_id>|<Exact Course Title>|<FinalPrice>|<OriginalPrice>|<DiscountLabel>]

- For a course without a discount, MarkerPricing contains the regular price followed by two empty fields. Preserve the separators.
- Do not add savings or promo code to the marker. The frontend obtains structured discount information separately.
- Omit the marker if no individual courses are recommended.

PACKAGE RECOMMENDATION MARKER:
- Whenever you recommend one or more packages from DATABASE PACKAGES CONTEXT, append exactly one marker line after the course marker (if present):

[RECOMMENDED_PACKAGES: <package_id>|<Exact Package Title>|$<Package Price>]

- Omit this marker if no packages are recommended.
- Do not invent package IDs or prices.

${profileBlock}

=== DATABASE COURSES CONTEXT ===
${courseContext}
=== END DATABASE COURSES CONTEXT ===

=== DATABASE PACKAGES CONTEXT ===
${packageContext}
=== END DATABASE PACKAGES CONTEXT ===`;
  }

  async reply(
    messages: ChatbotMessage[],
    studentInfo?: StudentProfileInput,
  ): Promise<{
    reply: string;
    model: string;
    discounts: CourseDiscountInfo[];
  }> {
    const apiKey = process.env.DEEPSEEK_API_KEY?.trim();

    if (!apiKey) {
      throw new Error("DEEPSEEK_API_KEY is missing in .env");
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      throw new Error("At least one chatbot message is required.");
    }

    const baseUrl = (
      process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"
    ).replace(/\/+$/, "");

    const model = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat";

    const skillsByCourseId = await this.selectSkillsByCourseId();
    const [{ contextText: courseContext, courseDiscounts }, packageContext] =
      await Promise.all([
        this.buildCourseContext(skillsByCourseId),
        this.buildPackageContext(skillsByCourseId),
      ]);

    const systemPrompt = this.buildSystemPrompt(
      courseContext,
      packageContext,
      studentInfo,
    );

    const response = await axios.post(
      `${baseUrl}/chat/completions`,
      {
        model,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: 0.3,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 35000,
      },
    );

    const content: string | undefined =
      response.data?.choices?.[0]?.message?.content;

    if (typeof content !== "string" || !content.trim()) {
      throw new Error("Empty response from DeepSeek API");
    }

    return {
      reply: content.trim(),
      model,
      discounts: courseDiscounts,
    };
  }
}

export default ChatbotService;
