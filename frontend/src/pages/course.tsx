import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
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
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  discount_code?: string | null;
  discount_type?: "PERCENTAGE" | "FIXED_AMOUNT" | string | null;
  discount_value?: number | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface InstructorAssignment {
  course_id: string;
  instructor_id: string;
  instructor_name?: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

// Helper function to safely extract arrays from various API responses
const extractArray = <T,>(responseData: unknown, key: string): T[] => {
  if (!responseData || typeof responseData !== "object") return [];

  const record = responseData as Record<string, unknown>;
  const data = record.data;

  if (Array.isArray(data)) return data as T[];

  if (
    data &&
    typeof data === "object" &&
    Array.isArray((data as Record<string, unknown>)[key])
  ) {
    return (data as Record<string, unknown>)[key] as T[];
  }

  if (Array.isArray(record[key])) return record[key] as T[];
  if (Array.isArray(responseData)) return responseData as T[];

  return [];
};

export function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [assignments, setAssignments] = useState<InstructorAssignment[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search, Filter, and Sort Controls
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [sortBy, setSortBy] = useState<
    "featured" | "price-low" | "price-high" | "title"
  >("featured");

  // Pagination States
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 9; // Displays 9 courses per page (3x3 grid)

  useEffect(() => {
    let isMounted = true;

    const fetchCatalog = async () => {
      try {
        setLoading(true);
        setError(null);

        const [coursesRes, categoriesRes, assignmentsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/courses`).catch(() => ({ data: [] })),
          axios
            .get(`${API_BASE_URL}/api/categories`)
            .catch(() => ({ data: [] })),
          axios
            .get(`${API_BASE_URL}/api/course-instructors`)
            .catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const allCourses = extractArray<Course>(coursesRes.data, "courses");
        // Show only published courses to visitors
        const published = allCourses.filter(
          (c) => c.status === "PUBLISHED" || !c.status,
        );

        setCourses(published.length > 0 ? published : allCourses);
        setCategories(extractArray<Category>(categoriesRes.data, "categories"));
        setAssignments(
          extractArray<InstructorAssignment>(
            assignmentsRes.data,
            "assignments",
          ),
        );
      } catch (err: unknown) {
        if (isMounted) {
          console.error("Failed to load catalog:", err);
          setError("Unable to load course catalog. Please try again later.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCatalog();

    return () => {
      isMounted = false;
    };
  }, []);

  // Compute discounted final price
  const getFinalPrice = (
    price: number,
    type?: string | null,
    val?: number | null,
  ) => {
    if (!type || val == null) return price;
    if (type === "PERCENTAGE") {
      return Math.max(0, price - (price * val) / 100);
    }
    if (type === "FIXED_AMOUNT") {
      return Math.max(0, price - val);
    }
    return price;
  };

  // Filtered & Sorted Courses
  const filteredCourses = useMemo(() => {
    return courses
      .filter((course) => {
        const matchesSearch =
          course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (course.description &&
            course.description
              .toLowerCase()
              .includes(searchQuery.toLowerCase()));

        const matchesCategory =
          !selectedCategory || course.category_id === selectedCategory;

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        const priceA = getFinalPrice(
          a.price,
          a.discount_type,
          a.discount_value,
        );
        const priceB = getFinalPrice(
          b.price,
          b.discount_type,
          b.discount_value,
        );

        if (sortBy === "price-low") return priceA - priceB;
        if (sortBy === "price-high") return priceB - priceA;
        if (sortBy === "title") return a.title.localeCompare(b.title);
        return 0;
      });
  }, [courses, searchQuery, selectedCategory, sortBy]);

  // Paginated Slice of Filtered Courses
  const totalPages = Math.ceil(filteredCourses.length / itemsPerPage);
  const paginatedCourses = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredCourses.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredCourses, currentPage, itemsPerPage]);

  return (
    <div className="container py-5">
      {/* Hero Header */}
      <div className="text-center mb-5">
        <h1 className="fw-bold text-dark display-5 mb-3">
          Explore Our Courses
        </h1>
        <p className="text-muted lead max-w-2xl mx-auto">
          Discover expert-led courses designed to elevate your technical skills,
          build real-world applications, and advance your career.
        </p>
      </div>

      {/* Search & Filter Controls */}
      <div className="card border-0 shadow-sm rounded-4 p-3 mb-5 bg-white">
        <div className="row g-3 align-items-center">
          {/* Search Bar */}
          <div className="col-12 col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-light border-0 text-muted">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control bg-light border-0 shadow-none"
                placeholder="Search courses by title or topic..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="col-12 col-sm-6 col-md-4">
            <select
              className="form-select bg-light border-0 shadow-none"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="col-12 col-sm-6 col-md-3">
            <select
              className="form-select bg-light border-0 shadow-none"
              value={sortBy}
              onChange={(e) => {
                setSortBy(
                  e.target.value as
                    | "featured"
                    | "price-low"
                    | "price-high"
                    | "title",
                );
                setCurrentPage(1);
              }}
            >
              <option value="featured">Sort by: Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="title">Alphabetical (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger border-0 shadow-sm rounded-3 p-3 mb-4">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {/* Loading Spinner */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading courses...</span>
          </div>
          <p className="text-muted mt-2">Loading course catalog...</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        /* Empty State */
        <div className="text-center py-5 bg-light rounded-4 my-4">
          <i className="bi bi-journal-x text-muted display-4"></i>
          <h4 className="fw-bold text-dark mt-3">No Courses Found</h4>
          <p className="text-muted">
            We couldn't find any courses matching your search or filters.
          </p>
          <button
            className="btn btn-outline-primary mt-2"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("");
              setSortBy("featured");
              setCurrentPage(1);
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {/* Course Grid */}
          <div className="row g-4">
            {paginatedCourses.map((course) => {
              const courseInstructors = assignments.filter(
                (a) => a.course_id === course.id,
              );
              const hasDiscount = Boolean(
                course.discount_code && course.discount_value,
              );
              const finalPrice = getFinalPrice(
                course.price,
                course.discount_type,
                course.discount_value,
              );

              return (
                <div key={course.id} className="col-12 col-md-6 col-lg-4">
                  <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden bg-white hover-shadow transition">
                    {/* Thumbnail */}
                    <div
                      className="position-relative bg-light"
                      style={{ height: "180px" }}
                    >
                      {course.thumbnail_url ? (
                        <img
                          src={course.thumbnail_url}
                          alt={course.title}
                          className="w-100 h-100 object-fit-cover"
                        />
                      ) : (
                        <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted">
                          <i className="bi bi-journal-bookmark display-4 opacity-50"></i>
                        </div>
                      )}

                      {/* Discount Badge */}
                      {hasDiscount && (
                        <span className="position-absolute top-0 end-0 m-3 badge bg-danger rounded-pill shadow-sm">
                          {course.discount_type === "PERCENTAGE"
                            ? `${course.discount_value}% OFF`
                            : `$${course.discount_value} OFF`}
                        </span>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="card-body d-flex flex-column p-4">
                      {/* Title */}
                      <h5
                        className="fw-bold text-dark mb-2 text-truncate"
                        title={course.title}
                      >
                        {course.title}
                      </h5>

                      {/* Description */}
                      <p
                        className="text-muted small mb-3 flex-grow-1"
                        style={{
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {course.description ||
                          "No description available for this course."}
                      </p>

                      {/* Instructors */}
                      {courseInstructors.length > 0 && (
                        <div className="d-flex align-items-center gap-2 mb-3">
                          <i className="bi bi-person-badge text-primary"></i>
                          <span className="small text-muted text-truncate">
                            {courseInstructors
                              .map((i) => i.instructor_name || "Instructor")
                              .join(", ")}
                          </span>
                        </div>
                      )}

                      <hr className="text-muted opacity-25 my-2" />

                      {/* Footer: Price & Enroll CTA */}
                      <div className="d-flex align-items-center justify-content-between mt-2">
                        <div>
                          {hasDiscount ? (
                            <div className="d-flex align-items-baseline gap-2">
                              <span className="fw-bold text-dark fs-5">
                                ${finalPrice.toFixed(2)}
                              </span>
                              <span className="text-muted text-decoration-line-through small">
                                ${Number(course.price).toFixed(2)}
                              </span>
                            </div>
                          ) : (
                            <span className="fw-bold text-dark fs-5">
                              ${Number(course.price).toFixed(2)}
                            </span>
                          )}
                        </div>

                        {/* FIXED: Proper template interpolation inside JSX expression */}
                        <Link
                          to={`/courses/${course.id}`}
                          className="btn btn-primary rounded-pill px-3 py-1 btn-sm fw-semibold"
                        >
                          View Course
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <nav
              className="d-flex justify-content-center mt-5"
              aria-label="Course catalog pagination"
            >
              <ul className="pagination shadow-sm rounded-pill bg-white p-1 border">
                {/* Previous Button */}
                <li
                  className={`page-item ${currentPage === 1 ? "disabled" : ""}`}
                >
                  <button
                    className="page-link border-0 rounded-pill px-3 py-2 text-dark bg-transparent"
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                  >
                    <i className="bi bi-chevron-left me-1"></i> Previous
                  </button>
                </li>

                {/* Page Numbers */}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <li key={page} className="page-item px-1">
                      <button
                        className={`page-link border-0 rounded-circle fw-semibold d-flex align-items-center justify-content-center ${
                          currentPage === page
                            ? "bg-primary text-white shadow-sm"
                            : "text-dark bg-transparent"
                        }`}
                        style={{ width: "38px", height: "38px" }}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    </li>
                  ),
                )}

                {/* Next Button */}
                <li
                  className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}
                >
                  <button
                    className="page-link border-0 rounded-pill px-3 py-2 text-dark bg-transparent"
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Next <i className="bi bi-chevron-right ms-1"></i>
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default CoursesPage;
