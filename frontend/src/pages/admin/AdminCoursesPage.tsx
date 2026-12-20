import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import axios from "axios";

interface Course {
  id: string;
  category_id: string;
  discount_id?: string | null;
  title: string;
  slug: string;
  description?: string | null;
  thumbnail_url?: string | null;
  price: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | "UNPUBLISHED";
  discount_code?: string | null;
  discount_type?: string | null;
  discount_value?: number | null;
  created_at?: string;
  updated_at?: string;
}

interface Category {
  id: string;
  name: string;
  description?: string | null;
}

interface Discount {
  id: string;
  code: string;
  discount_type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
}

interface Skill {
  id: string;
  name: string;
}

interface CourseSkillAssignment {
  course_id: string;
  skill_id: string;
  position?: number;
  skill_name?: string;
  course_title?: string;
}

interface InstructorAssignment {
  course_id: string;
  instructor_id: string;
  assigned_at?: string;
  course_title?: string;
  instructor_name?: string;
}

interface AvailableInstructor {
  id: string;
  user_id: string;
  full_name?: string;
  email?: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

const extractArray = <T,>(responseData: unknown, key: string): T[] => {
  if (!responseData || typeof responseData !== "object") return [];

  if (Array.isArray(responseData)) return responseData as T[];

  const record = responseData as Record<string, unknown>;
  const data = record.data;

  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === "object") {
    const nested = (data as Record<string, unknown>)[key];
    if (Array.isArray(nested)) return nested as T[];
  }

  const direct = record[key];
  if (Array.isArray(direct)) return direct as T[];

  return [];
};

const extractErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string } | undefined)
      ?.message;
    if (msg) return msg;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

// Splits accidental multi-skill strings into clean individual chips while keeping normal labels intact
const splitSkillLabels = (rawLabel: string): string[] => {
  const cleaned = rawLabel.trim();
  if (!cleaned) return [];

  if (cleaned.includes(",") || cleaned.includes("\n")) {
    return cleaned
      .split(/[,\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  // Handle concatenated skill strings if backend returned joined skill names
  const knownMultiSkillPattern =
    /(?=Network Routing & Switching|Subnetting & IP Addressing|VLAN Configuration|Network Troubleshooting|BGP & WAN Architecture|Access Control Lists|VPN & Network Security|TCP\/IP & OSI Model|IPv4 Addressing & Subnetting|Ethernet & Cabling Standards|Basic Switch & Router Concepts|Spanning Tree Protocol|Inter-VLAN Routing|Static & Dynamic Routing|DHCP & NAT Configuration)/g;

  const parts = cleaned
    .split(knownMultiSkillPattern)
    .map((s) => s.trim())
    .filter(Boolean);

  return parts.length > 1 ? parts : [cleaned];
};

export function AdminCoursesPage() {
  // Data
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [courseSkills, setCourseSkills] = useState<CourseSkillAssignment[]>([]);
  const [allInstructors, setAllInstructors] = useState<AvailableInstructor[]>(
    [],
  );
  const [assignments, setAssignments] = useState<InstructorAssignment[]>([]);

  // Page states
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create / Edit Course modal states
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Skills viewer/manager modal state
  const [skillsModalCourse, setSkillsModalCourse] = useState<Course | null>(
    null,
  );
  const [selectedSkillId, setSelectedSkillId] = useState<string>("");
  const [newSkillName, setNewSkillName] = useState<string>("");
  const [skillBusy, setSkillBusy] = useState<boolean>(false);

  // Form fields
  const [title, setTitle] = useState<string>("");
  const [slug, setSlug] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [discountId, setDiscountId] = useState<string>("");
  const [price, setPrice] = useState<number | string>(0);
  const [status, setStatus] = useState<
    "DRAFT" | "PUBLISHED" | "ARCHIVED" | "UNPUBLISHED"
  >("DRAFT");
  const [description, setDescription] = useState<string>("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  // Instructor assignment
  const [selectedInstructorId, setSelectedInstructorId] = useState<string>("");

  const showToast = (msg: string) => {
    setSuccessMessage(msg);
    window.setTimeout(() => setSuccessMessage(null), 3500);
  };

  // Generate slug from title
  const handleTitleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTitle(value);

    if (!isEditing) {
      setSlug(
        value
          .toLowerCase()
          .trim()
          .replace(/[^\w\s-]/g, "")
          .replace(/[\s_-]+/g, "-")
          .replace(/^-+|-+$/g, ""),
      );
    }
  };

  // Fetch all required data
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [
          coursesRes,
          categoriesRes,
          discountsRes,
          skillsRes,
          courseSkillsRes,
          instructorsRes,
          assignmentsRes,
        ] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/courses`, { withCredentials: true }),
          axios.get(`${API_BASE_URL}/api/categories`, {
            withCredentials: true,
          }),
          axios.get(`${API_BASE_URL}/api/discounts`, { withCredentials: true }),
          axios
            .get(`${API_BASE_URL}/api/skills`, { withCredentials: true })
            .catch(() => ({ data: [] })),
          axios
            .get(`${API_BASE_URL}/api/course-skills`, { withCredentials: true })
            .catch(() => ({ data: [] })),
          axios
            .get(`${API_BASE_URL}/api/instructors`, { withCredentials: true })
            .catch(() => ({ data: [] })),
          axios
            .get(`${API_BASE_URL}/api/course-instructors`, {
              withCredentials: true,
            })
            .catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        setCourses(extractArray<Course>(coursesRes.data, "courses"));
        setCategories(extractArray<Category>(categoriesRes.data, "categories"));
        setDiscounts(extractArray<Discount>(discountsRes.data, "discounts"));
        setAllSkills(extractArray<Skill>(skillsRes.data, "skills"));
        setCourseSkills(
          extractArray<CourseSkillAssignment>(
            courseSkillsRes.data,
            "courseSkills",
          ),
        );
        setAllInstructors(
          extractArray<AvailableInstructor>(instructorsRes.data, "instructors"),
        );
        setAssignments(
          extractArray<InstructorAssignment>(
            assignmentsRes.data,
            "assignments",
          ),
        );
      } catch (err: unknown) {
        console.error("Failed to fetch initial data:", err);
        if (isMounted) {
          setError(
            "Unable to load courses, categories, discounts, skills, or instructor records.",
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refresh data after mutations
  const refetchData = async () => {
    try {
      const [
        coursesRes,
        categoriesRes,
        discountsRes,
        skillsRes,
        courseSkillsRes,
        assignmentsRes,
      ] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/courses`, { withCredentials: true }),
        axios.get(`${API_BASE_URL}/api/categories`, { withCredentials: true }),
        axios.get(`${API_BASE_URL}/api/discounts`, { withCredentials: true }),
        axios
          .get(`${API_BASE_URL}/api/skills`, { withCredentials: true })
          .catch(() => ({ data: [] })),
        axios
          .get(`${API_BASE_URL}/api/course-skills`, { withCredentials: true })
          .catch(() => ({ data: [] })),
        axios
          .get(`${API_BASE_URL}/api/course-instructors`, {
            withCredentials: true,
          })
          .catch(() => ({ data: [] })),
      ]);

      setCourses(extractArray<Course>(coursesRes.data, "courses"));
      setCategories(extractArray<Category>(categoriesRes.data, "categories"));
      setDiscounts(extractArray<Discount>(discountsRes.data, "discounts"));
      setAllSkills(extractArray<Skill>(skillsRes.data, "skills"));
      setCourseSkills(
        extractArray<CourseSkillAssignment>(
          courseSkillsRes.data,
          "courseSkills",
        ),
      );
      setAssignments(
        extractArray<InstructorAssignment>(assignmentsRes.data, "assignments"),
      );
      setError(null);
    } catch (err: unknown) {
      console.error("Failed to refresh data:", err);
      setError("Unable to refresh records.");
    }
  };

  // Open skills modal for a specific course
  const handleOpenSkillsModal = (course: Course) => {
    setSkillsModalCourse(course);
    setSelectedSkillId("");
    setNewSkillName("");
    setError(null);
  };

  const handleCloseSkillsModal = () => {
    setSkillsModalCourse(null);
    setSelectedSkillId("");
    setNewSkillName("");
  };

  // Assign an existing skill to the open course in the skills modal
  const handleAssignSkill = async () => {
    if (!skillsModalCourse || !selectedSkillId) return;

    try {
      setSkillBusy(true);
      setError(null);

      await axios.post(
        `${API_BASE_URL}/api/course-skills`,
        {
          course_id: skillsModalCourse.id,
          skill_id: selectedSkillId,
        },
        { withCredentials: true },
      );

      setSelectedSkillId("");
      await refetchData();
      showToast("Skill added to course.");
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to add skill to course."));
    } finally {
      setSkillBusy(false);
    }
  };

  // Create a new skill in /api/skills and attach it to the open course
  const handleCreateAndAssignSkill = async () => {
    if (!skillsModalCourse) return;
    const trimmedName = newSkillName.trim();
    if (!trimmedName) return;

    try {
      setSkillBusy(true);
      setError(null);

      const res = await axios.post(
        `${API_BASE_URL}/api/skills`,
        { name: trimmedName },
        { withCredentials: true },
      );

      const resObj = res.data as Record<string, unknown>;
      const createdSkill = (resObj.data ?? resObj) as Partial<Skill>;

      const skillsRes = await axios.get(`${API_BASE_URL}/api/skills`, {
        withCredentials: true,
      });
      const updatedSkills = extractArray<Skill>(skillsRes.data, "skills");
      setAllSkills(updatedSkills);

      const targetSkillId =
        createdSkill.id ||
        updatedSkills.find(
          (s) => s.name.toLowerCase() === trimmedName.toLowerCase(),
        )?.id;

      if (targetSkillId) {
        await axios.post(
          `${API_BASE_URL}/api/course-skills`,
          {
            course_id: skillsModalCourse.id,
            skill_id: targetSkillId,
          },
          { withCredentials: true },
        );
      }

      setNewSkillName("");
      await refetchData();
      showToast("New skill created and added to course.");
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to create and add skill."));
    } finally {
      setSkillBusy(false);
    }
  };

  // Remove skill from course
  const handleRemoveCourseSkill = async (courseId: string, skillId: string) => {
    try {
      setSkillBusy(true);
      setError(null);

      await axios.delete(
        `${API_BASE_URL}/api/course-skills/${courseId}/${skillId}`,
        { withCredentials: true },
      );

      await refetchData();
      showToast("Skill removed from course.");
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to remove skill from course."));
    } finally {
      setSkillBusy(false);
    }
  };

  // Open create modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setCurrentId(null);
    setTitle("");
    setSlug("");
    setCategoryId("");
    setDiscountId("");
    setPrice(0);
    setStatus("DRAFT");
    setDescription("");
    setThumbnailFile(null);
    setThumbnailPreview(null);
    setSelectedInstructorId("");
    setShowModal(true);
  };

  // Open edit modal
  const handleOpenEdit = (course: Course) => {
    setIsEditing(true);
    setCurrentId(course.id);
    setTitle(course.title);
    setSlug(course.slug);
    setCategoryId(course.category_id ?? "");
    setDiscountId(course.discount_id ?? "");
    setPrice(course.price);
    setStatus(course.status);
    setDescription(course.description ?? "");
    setThumbnailFile(null);
    setThumbnailPreview(course.thumbnail_url ?? null);
    setSelectedInstructorId("");
    setShowModal(true);
  };

  // Handle thumbnail selection
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  // Assign instructor
  const handleAssignInstructor = async () => {
    if (!currentId || !selectedInstructorId) return;

    try {
      await axios.post(
        `${API_BASE_URL}/api/course-instructors`,
        {
          course_id: currentId,
          instructor_id: selectedInstructorId,
        },
        { withCredentials: true },
      );

      setSelectedInstructorId("");
      await refetchData();
      showToast("Instructor assigned successfully.");
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to assign instructor."));
    }
  };

  // Remove instructor
  const handleRemoveInstructor = async (
    courseId: string,
    instructorId: string,
  ) => {
    if (!window.confirm("Remove this instructor from the course?")) return;

    try {
      await axios.delete(
        `${API_BASE_URL}/api/course-instructors/${courseId}/${instructorId}`,
        { withCredentials: true },
      );

      await refetchData();
      showToast("Instructor unassigned successfully.");
    } catch (err: unknown) {
      setError(
        extractErrorMessage(err, "Failed to remove instructor assignment."),
      );
    }
  };

  // Create or update course
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!title.trim() || !slug.trim() || !categoryId.trim()) {
      setError("Please fill in Title, Slug, and Category.");
      return;
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Please enter a valid course price.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("slug", slug.trim());
      formData.append("category_id", categoryId);
      formData.append("price", String(numericPrice));
      formData.append("status", status);
      formData.append("description", description.trim());
      formData.append("discount_id", discountId || "");

      if (thumbnailFile) {
        formData.append("thumbnail", thumbnailFile);
      }

      if (isEditing && currentId) {
        await axios.patch(
          `${API_BASE_URL}/api/courses/${currentId}`,
          formData,
          { withCredentials: true },
        );

        showToast("Course updated successfully.");
      } else {
        const response = await axios.post(
          `${API_BASE_URL}/api/courses`,
          formData,
          { withCredentials: true },
        );

        const responseData = response.data as Record<string, unknown>;
        const innerData = responseData.data as
          | Record<string, unknown>
          | undefined;

        const newCourseId =
          (innerData?.id as string | undefined) ||
          (responseData.id as string | undefined);

        if (newCourseId && selectedInstructorId) {
          await axios.post(
            `${API_BASE_URL}/api/course-instructors`,
            {
              course_id: newCourseId,
              instructor_id: selectedInstructorId,
            },
            { withCredentials: true },
          );
        }

        showToast("Course created successfully.");
      }

      setShowModal(false);
      await refetchData();
    } catch (err: unknown) {
      console.error("Failed to save course:", err);
      setError(extractErrorMessage(err, "Failed to save course record."));
    } finally {
      setSubmitting(false);
    }
  };

  // Delete course
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this course?")) {
      return;
    }

    try {
      setError(null);
      setSuccessMessage(null);

      await axios.delete(`${API_BASE_URL}/api/courses/${id}`, {
        withCredentials: true,
      });

      showToast("Course deleted successfully.");
      await refetchData();
    } catch (err: unknown) {
      console.error("Failed to delete course:", err);
      setError(extractErrorMessage(err, "Failed to delete course."));
    }
  };

  const skillNameById = new Map<string, string>(
    allSkills.map((s) => [s.id, s.name]),
  );

  const modalCourseSkills = skillsModalCourse
    ? courseSkills
        .filter((cs) => cs.course_id === skillsModalCourse.id)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    : [];

  const modalSkillChips = modalCourseSkills.flatMap((cs) => {
    const rawName =
      cs.skill_name || skillNameById.get(cs.skill_id) || cs.skill_id;
    return splitSkillLabels(rawName).map((label, idx) => ({
      key: `${cs.skill_id}-${idx}`,
      skillId: cs.skill_id,
      label,
    }));
  });

  const assignedSkillIdsForModal = new Set(
    modalCourseSkills.map((cs) => cs.skill_id),
  );

  const availableSkillsForModal = allSkills.filter(
    (s) => !assignedSkillIdsForModal.has(s.id),
  );

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Courses Management</h2>
          <p className="text-muted mb-0">
            Manage course catalog, pricing, thumbnails, discounts, skills, and
            instructors.
          </p>
        </div>

        <button
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenCreate}
        >
          <i className="bi bi-journal-plus"></i>
          <span>Add New Course</span>
        </button>
      </div>

      {/* Success Alert */}
      {successMessage && (
        <div className="alert alert-success border-0 shadow-sm rounded-3 p-3 mb-4">
          <i className="bi bi-check-circle-fill me-2"></i>
          {successMessage}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div
          className="alert alert-danger border-0 shadow-sm rounded-3 p-3 mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {/* Courses Table */}
      <div className="card border-0 shadow-sm rounded-3 p-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Course Title</th>
                  <th>Skills</th>
                  <th>Price</th>
                  <th>Discount</th>
                  <th>Instructors</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {courses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5 text-muted">
                      No courses found in the system.
                    </td>
                  </tr>
                ) : (
                  courses.map((course) => {
                    const courseInstructors = assignments.filter(
                      (assignment) => assignment.course_id === course.id,
                    );
                    const skillCount = courseSkills
                      .filter((cs) => cs.course_id === course.id)
                      .reduce((sum, cs) => {
                        const rawName =
                          cs.skill_name ||
                          skillNameById.get(cs.skill_id) ||
                          cs.skill_id;
                        return sum + splitSkillLabels(rawName).length;
                      }, 0);

                    return (
                      <tr key={course.id}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            {course.thumbnail_url ? (
                              <img
                                src={course.thumbnail_url}
                                alt={course.title}
                                className="rounded object-fit-cover shadow-sm"
                                style={{ width: "48px", height: "48px" }}
                              />
                            ) : (
                              <div
                                className="bg-light rounded d-flex align-items-center justify-content-center text-muted border"
                                style={{ width: "48px", height: "48px" }}
                              >
                                <i className="bi bi-image"></i>
                              </div>
                            )}

                            <div>
                              <div className="fw-bold text-dark">
                                {course.title}
                              </div>
                              <small className="text-muted font-monospace">
                                /{course.slug}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                            onClick={() => handleOpenSkillsModal(course)}
                          >
                            <i className="bi bi-award"></i>
                            <span>Skills ({skillCount})</span>
                          </button>
                        </td>

                        <td>
                          <span className="fw-semibold text-dark">
                            ${Number(course.price).toFixed(2)}
                          </span>
                        </td>

                        <td>
                          {course.discount_code ? (
                            <span className="badge bg-warning-subtle text-warning border border-warning-subtle">
                              {course.discount_code}
                            </span>
                          ) : (
                            <span className="text-muted small">
                              No discount
                            </span>
                          )}
                        </td>

                        <td>
                          {courseInstructors.length > 0 ? (
                            <div className="d-flex flex-wrap gap-1">
                              {courseInstructors.map((assignment) => (
                                <span
                                  key={assignment.instructor_id}
                                  className="badge bg-info-subtle text-info border border-info-subtle"
                                >
                                  {assignment.instructor_name || "Instructor"}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted small">
                              No instructors
                            </span>
                          )}
                        </td>

                        <td>
                          <span
                            className={`badge ${
                              course.status === "PUBLISHED"
                                ? "bg-success-subtle text-success border border-success-subtle"
                                : course.status === "DRAFT"
                                  ? "bg-secondary-subtle text-secondary border border-secondary-subtle"
                                  : "bg-dark-subtle text-dark border border-dark-subtle"
                            }`}
                          >
                            {course.status}
                          </span>
                        </td>

                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-secondary me-2"
                            title="Edit Course"
                            onClick={() => handleOpenEdit(course)}
                          >
                            <i className="bi bi-pencil-fill"></i>
                          </button>

                          <button
                            className="btn btn-sm btn-outline-danger"
                            title="Delete Course"
                            onClick={() => handleDelete(course.id)}
                          >
                            <i className="bi bi-trash-fill"></i>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Responsive Course Skills Modal */}
      {skillsModalCourse && (
        <div
          className="modal show fade d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(0,0,0,0.5)",
            overflowY: "auto",
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable mx-2 mx-sm-auto my-2 my-sm-4">
            <div className="modal-content border-0 shadow-lg rounded-3 overflow-hidden">
              <div className="modal-header bg-light px-3 px-sm-4 py-3">
                <div className="min-w-0">
                  <h5 className="modal-title fw-bold text-dark fs-6 mb-0">
                    Course Skills
                  </h5>
                  <small className="text-muted text-truncate d-block">
                    {skillsModalCourse.title}
                  </small>
                </div>

                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={handleCloseSkillsModal}
                  disabled={skillBusy}
                ></button>
              </div>

              <div className="modal-body p-3 p-sm-4">
                {/* Current Skills List */}
                <div className="mb-4">
                  <label className="form-label fw-semibold text-dark small mb-2">
                    Assigned Skills ({modalSkillChips.length})
                  </label>

                  {modalSkillChips.length > 0 ? (
                    <div
                      className="d-flex flex-wrap gap-2 p-2 p-sm-3 rounded-3 bg-light border"
                      style={{ maxHeight: "220px", overflowY: "auto" }}
                    >
                      {modalSkillChips.map((chip) => (
                        <span
                          key={chip.key}
                          className="badge bg-primary-subtle text-primary border border-primary-subtle d-inline-flex align-items-center gap-2 py-2 px-3 text-wrap text-start"
                          style={{
                            maxWidth: "100%",
                            lineHeight: 1.35,
                            fontSize: "0.8rem",
                          }}
                        >
                          <span className="text-break">{chip.label}</span>
                          <button
                            type="button"
                            className="btn-close flex-shrink-0"
                            style={{ fontSize: "0.65rem" }}
                            onClick={() =>
                              handleRemoveCourseSkill(
                                skillsModalCourse.id,
                                chip.skillId,
                              )
                            }
                            disabled={skillBusy}
                            aria-label={`Remove ${chip.label}`}
                          ></button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-muted small fst-italic p-3 rounded-3 bg-light border">
                      No skills assigned to this course yet.
                    </div>
                  )}
                </div>

                {/* Add Existing Skill */}
                <div className="mb-3 pt-3 border-top">
                  <label className="form-label fw-semibold text-dark small">
                    Add Existing Skill
                  </label>
                  <div className="d-flex flex-column flex-sm-row gap-2">
                    <select
                      className="form-select form-select-sm"
                      value={selectedSkillId}
                      onChange={(e) => setSelectedSkillId(e.target.value)}
                      disabled={skillBusy}
                    >
                      <option value="">Select a skill...</option>
                      {availableSkillsForModal.map((skill) => (
                        <option key={skill.id} value={skill.id}>
                          {skill.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="btn btn-sm btn-primary flex-shrink-0 px-3"
                      onClick={handleAssignSkill}
                      disabled={!selectedSkillId || skillBusy}
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Create New Skill & Assign */}
                <div>
                  <label className="form-label fw-semibold text-dark small">
                    Create New Skill & Add
                  </label>
                  <div className="d-flex flex-column flex-sm-row gap-2">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. VLAN Configuration"
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleCreateAndAssignSkill();
                        }
                      }}
                      disabled={skillBusy}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary flex-shrink-0 px-3"
                      onClick={handleCreateAndAssignSkill}
                      disabled={!newSkillName.trim() || skillBusy}
                    >
                      Create & Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="modal-footer bg-light px-3 px-sm-4 py-2">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary px-4"
                  onClick={handleCloseSkillsModal}
                  disabled={skillBusy}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Course Modal */}
      {showModal && (
        <div
          className="modal show fade d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(0,0,0,0.5)",
            overflowY: "auto",
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable my-2 my-sm-4">
            <div
              className="modal-content border-0 shadow-lg rounded-3 d-flex flex-column"
              style={{ maxHeight: "calc(100vh - 2rem)" }}
            >
              {/* Modal Header */}
              <div className="modal-header bg-light px-3 px-sm-4 py-3 flex-shrink-0">
                <h5 className="modal-title fw-bold text-dark fs-6">
                  {isEditing
                    ? "Edit Course & Instructors"
                    : "Create New Course"}
                </h5>

                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                ></button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="d-flex flex-column flex-grow-1 overflow-hidden"
              >
                {/* Modal Body */}
                <div
                  className="modal-body p-3 p-sm-4 overflow-y-auto"
                  style={{
                    WebkitOverflowScrolling: "touch",
                    touchAction: "pan-y",
                  }}
                >
                  <div className="row g-3">
                    {/* Course Title */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Course Title
                      </label>

                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Advanced TypeScript Development"
                        value={title}
                        onChange={handleTitleChange}
                        required
                        disabled={submitting}
                      />
                    </div>

                    {/* Slug */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        URL Slug
                      </label>

                      <input
                        type="text"
                        className="form-control font-monospace"
                        placeholder="e.g. advanced-typescript"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    {/* Category Dropdown */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Category
                      </label>

                      <select
                        className="form-select"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        required
                        disabled={submitting}
                      >
                        <option value="">Select a category</option>

                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>

                      {categories.length === 0 && (
                        <small className="text-danger">
                          No categories available. Create a category first.
                        </small>
                      )}
                    </div>

                    {/* Price */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Price ($)
                      </label>

                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-control"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    {/* Discount Dropdown */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Discount Coupon (Optional)
                      </label>

                      <select
                        className="form-select"
                        value={discountId}
                        onChange={(e) => setDiscountId(e.target.value)}
                        disabled={submitting}
                      >
                        <option value="">No Discount</option>

                        {discounts.map((discount) => (
                          <option key={discount.id} value={discount.id}>
                            {discount.code} (
                            {discount.discount_type === "PERCENTAGE"
                              ? `${discount.value}%`
                              : `$${discount.value}`}
                            )
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Status */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Course Status
                      </label>

                      <select
                        className="form-select"
                        value={status}
                        onChange={(e) =>
                          setStatus(
                            e.target.value as
                              | "DRAFT"
                              | "PUBLISHED"
                              | "ARCHIVED"
                              | "UNPUBLISHED",
                          )
                        }
                        disabled={submitting}
                      >
                        <option value="DRAFT">Draft</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="UNPUBLISHED">Unpublished</option>
                        <option value="ARCHIVED">Archived</option>
                      </select>
                    </div>

                    {/* Description */}
                    <div className="col-12">
                      <label className="form-label fw-semibold text-dark small">
                        Description
                      </label>

                      <textarea
                        className="form-control"
                        rows={3}
                        placeholder="Enter course description..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        disabled={submitting}
                      ></textarea>
                    </div>

                    {/* Thumbnail */}
                    <div className="col-12">
                      <label className="form-label fw-semibold text-dark small">
                        Thumbnail Image
                      </label>

                      <input
                        type="file"
                        className="form-control"
                        accept="image/*"
                        onChange={handleFileChange}
                        disabled={submitting}
                      />

                      {thumbnailPreview && (
                        <div className="mt-2">
                          <img
                            src={thumbnailPreview}
                            alt="Course thumbnail preview"
                            className="rounded shadow-sm border object-fit-cover"
                            style={{
                              width: "100px",
                              height: "100px",
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Instructor Management */}
                    {isEditing && currentId && (
                      <div className="col-12 mt-4 pt-3 border-top">
                        <label className="form-label fw-semibold text-dark small mb-2">
                          Manage Instructors for this Course
                        </label>

                        <div className="d-flex gap-2 mb-3">
                          <select
                            className="form-select form-select-sm"
                            value={selectedInstructorId}
                            onChange={(e) =>
                              setSelectedInstructorId(e.target.value)
                            }
                            disabled={submitting}
                          >
                            <option value="">
                              Select instructor to assign...
                            </option>

                            {allInstructors.map((instructor) => (
                              <option key={instructor.id} value={instructor.id}>
                                {instructor.full_name ||
                                  instructor.email ||
                                  instructor.id}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={handleAssignInstructor}
                            disabled={!selectedInstructorId || submitting}
                          >
                            Assign
                          </button>
                        </div>

                        {/* Assigned Instructors */}
                        <div className="d-flex flex-wrap gap-2">
                          {assignments
                            .filter(
                              (assignment) =>
                                assignment.course_id === currentId,
                            )
                            .map((assignment) => (
                              <span
                                key={assignment.instructor_id}
                                className="badge bg-light text-dark border d-flex align-items-center gap-2 py-2 px-3"
                              >
                                <span>
                                  {assignment.instructor_name || "Instructor"}
                                </span>

                                <button
                                  type="button"
                                  className="btn-close"
                                  style={{ fontSize: "0.65rem" }}
                                  onClick={() =>
                                    handleRemoveInstructor(
                                      currentId,
                                      assignment.instructor_id,
                                    )
                                  }
                                  title="Remove instructor"
                                  disabled={submitting}
                                ></button>
                              </span>
                            ))}

                          {assignments.filter(
                            (assignment) => assignment.course_id === currentId,
                          ).length === 0 && (
                            <small className="text-muted fst-italic">
                              No instructors assigned yet.
                            </small>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="modal-footer bg-light px-3 px-sm-4 py-2 py-sm-3 flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary px-3 px-sm-4"
                    onClick={() => setShowModal(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-sm btn-primary px-3 px-sm-4"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Saving..."
                      : isEditing
                        ? "Update Course"
                        : "Create Course"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCoursesPage;
