import "dotenv/config";

import express, { type Request, type Response } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import requestLogger from "./middleware/requestLogger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import userRoutes from "./routes/user.route.js";
import courseRoutes from "./routes/course.route.js";
import categoryRoutes from "./routes/category.route.js";
import lessonRoutes from "./routes/lesson.route.js";
import instuctorRoutes from "./routes/instructor.route.js";
import courseInstructorRoutes from "./routes/courseInstructor.route.js";
import announcementRoutes from "./routes/announcement.route.js";
import feedbackRoutes from "./routes/feedback.route.js";
import discountRoutes from "./routes/discount.route.js";
import financialAidRoutes from "./routes/financialAid.route.js";
import enrollmentRoutes from "./routes/enrollment.routes.js";
import lessonProgressRoutes from "./routes/lessonProgress.routes.js";
import enrollmentRequestRoutes from "./routes/enrollmentRequest.routes.js";
import chatbotRoutes from "./routes/advisor.routes.js";
import packageCourseRoutes from "./routes/packageCourse.routes.js";
import packageRoutes from "./routes/package.routes.js";
import skillRoutes from "./routes/skill.routes.js";
import courseSkillRoutes from "./routes/courseSkill.routes.js";
import interviewRoutes from "./routes/interview.routes.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

// 1. Security middleware
app.use(helmet());

// 2. CORS middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

// 3. Parse JSON request bodies
app.use(express.json());

// 4. Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// 5. Parse incoming cookies & log requests
app.use(cookieParser());
app.use(requestLogger);

// 6. Routes
app.use("/api/users", userRoutes);
app.use("/api/discounts", discountRoutes);
app.use("/api/instructors", instuctorRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/course-instructors", courseInstructorRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/course-skills", courseSkillRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/financial-aid", financialAidRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/lesson-progress", lessonProgressRoutes);
app.use("/api/enrollment-requests", enrollmentRequestRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/package-courses", packageCourseRoutes);
app.use("/api/interview", interviewRoutes);

// 7. 404 middleware
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
    path: req.originalUrl,
  });
});

// 8. Global error-handling middleware
app.use(errorHandler);

// 9. Start server with port listening
app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
//make ci pipeline run on master branch
