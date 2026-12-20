import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

interface PackageCourseItem {
  course_id: string;
  title: string;
  slug?: string;
  price?: number | string;
  position: number;
}

interface CoursePackage {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail_url: string | null;
  price: number | string;
  discount_id?: string | null;
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
  created_at?: string;
  courses?: PackageCourseItem[];
}

type PriceFilter = "ALL" | "FREE" | "UNDER_50" | "50_TO_150" | "OVER_150";
type CourseCountFilter = "ALL" | "2_PLUS" | "3_PLUS";
type SortOption =
  | "FEATURED"
  | "SAVINGS_DESC"
  | "PRICE_ASC"
  | "PRICE_DESC"
  | "COURSES_DESC";

const API_BASE_URL = (
  import.meta.env.VITE_SERVER_URL || "http://localhost:3000"
).replace(/\/+$/, "");

function getBundleMetrics(pkg: CoursePackage) {
  const orderedCourses = [...(pkg.courses ?? [])].sort(
    (a, b) => a.position - b.position,
  );
  const bundlePrice = Math.max(0, Number(pkg.price || 0));
  const individualTotal = orderedCourses.reduce(
    (sum, c) => sum + Math.max(0, Number(c.price || 0)),
    0,
  );
  const savingsAmount =
    individualTotal > bundlePrice ? individualTotal - bundlePrice : 0;
  const savingsPercent =
    individualTotal > 0 && savingsAmount > 0
      ? Math.round((savingsAmount / individualTotal) * 100)
      : 0;

  return {
    orderedCourses,
    bundlePrice,
    individualTotal,
    savingsAmount,
    savingsPercent,
  };
}

export function PackagesPage() {
  const [packages, setPackages] = useState<CoursePackage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("ALL");
  const [countFilter, setCountFilter] = useState<CourseCountFilter>("ALL");
  const [onlyDiscounted, setOnlyDiscounted] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>("FEATURED");

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackages() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`${API_BASE_URL}/api/packages`, {
          credentials: "include",
          signal: controller.signal,
        });
        const json = await res.json();

        if (!res.ok) {
          throw new Error(json?.message || "Failed to load course packages.");
        }

        const rawList: CoursePackage[] =
          json?.data?.packages ??
          json?.packages ??
          (Array.isArray(json?.data) ? json.data : []);

        const publishedOnly = (Array.isArray(rawList) ? rawList : []).filter(
          (item) => item.status === "PUBLISHED",
        );

        setPackages(publishedOnly);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Unable to load packages right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadPackages();
    return () => controller.abort();
  }, []);

  const catalogStats = useMemo(() => {
    let totalBundledCourses = 0;
    let maxSavingsPercent = 0;

    for (const pkg of packages) {
      const m = getBundleMetrics(pkg);
      totalBundledCourses += m.orderedCourses.length;
      if (m.savingsPercent > maxSavingsPercent) {
        maxSavingsPercent = m.savingsPercent;
      }
    }

    return {
      packageCount: packages.length,
      totalBundledCourses,
      maxSavingsPercent,
    };
  }, [packages]);

  const filteredAndSortedPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = packages.filter((pkg) => {
      const { orderedCourses, bundlePrice, savingsAmount } =
        getBundleMetrics(pkg);

      const matchesQuery =
        !q ||
        pkg.title.toLowerCase().includes(q) ||
        pkg.description.toLowerCase().includes(q) ||
        orderedCourses.some((c) => c.title.toLowerCase().includes(q));

      if (!matchesQuery) return false;

      if (priceFilter === "FREE" && bundlePrice > 0) return false;
      if (
        priceFilter === "UNDER_50" &&
        (bundlePrice <= 0 || bundlePrice >= 50)
      ) {
        return false;
      }
      if (
        priceFilter === "50_TO_150" &&
        (bundlePrice < 50 || bundlePrice > 150)
      ) {
        return false;
      }
      if (priceFilter === "OVER_150" && bundlePrice <= 150) return false;

      if (countFilter === "2_PLUS" && orderedCourses.length < 2) return false;
      if (countFilter === "3_PLUS" && orderedCourses.length < 3) return false;

      if (onlyDiscounted && savingsAmount <= 0) return false;

      return true;
    });

    return [...filtered].sort((a, b) => {
      const mA = getBundleMetrics(a);
      const mB = getBundleMetrics(b);

      switch (sortBy) {
        case "SAVINGS_DESC":
          return mB.savingsAmount - mA.savingsAmount;
        case "PRICE_ASC":
          return mA.bundlePrice - mB.bundlePrice;
        case "PRICE_DESC":
          return mB.bundlePrice - mA.bundlePrice;
        case "COURSES_DESC":
          return mB.orderedCourses.length - mA.orderedCourses.length;
        case "FEATURED":
        default:
          return 0;
      }
    });
  }, [packages, searchQuery, priceFilter, countFilter, onlyDiscounted, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    priceFilter !== "ALL" ||
    countFilter !== "ALL" ||
    onlyDiscounted ||
    sortBy !== "FEATURED";

  const clearAllFilters = () => {
    setSearchQuery("");
    setPriceFilter("ALL");
    setCountFilter("ALL");
    setOnlyDiscounted(false);
    setSortBy("FEATURED");
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      {/* Hero Section */}
      <section className="bg-white border-bottom py-5">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-2 fw-semibold mb-3">
                <i className="bi bi-boxes me-1.5"></i>
                Curated Learning Tracks & Bundles
              </span>
              <h1 className="display-6 fw-bold text-dark mb-3">
                Master Complete Career Tracks with Course Packages
              </h1>
              <p
                className="lead text-secondary fs-6 mb-0"
                style={{ maxWidth: "650px" }}
              >
                Enroll in structured multi-course bundles designed to take you
                from fundamentals to production-ready expertise—at a fraction of
                individual course pricing.
              </p>
            </div>

            <div className="col-lg-4">
              <div className="card border-0 bg-primary bg-opacity-10 rounded-4 p-3 p-md-4">
                <div className="row text-center g-2">
                  <div className="col-4 border-end border-primary border-opacity-25">
                    <div className="h4 fw-bold text-primary mb-0">
                      {catalogStats.packageCount}
                    </div>
                    <div className="small text-secondary">Bundles</div>
                  </div>
                  <div className="col-4 border-end border-primary border-opacity-25">
                    <div className="h4 fw-bold text-primary mb-0">
                      {catalogStats.totalBundledCourses}
                    </div>
                    <div className="small text-secondary">Courses</div>
                  </div>
                  <div className="col-4">
                    <div className="h4 fw-bold text-success mb-0">
                      {catalogStats.maxSavingsPercent > 0
                        ? `${catalogStats.maxSavingsPercent}%`
                        : "Best"}
                    </div>
                    <div className="small text-secondary">
                      {catalogStats.maxSavingsPercent > 0
                        ? "Max Save"
                        : "Value"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="container mt-4">
        {/* Search & Filter Bar */}
        <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 mb-4 bg-white">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-lg-4">
              <div className="input-group">
                <span className="input-group-text bg-light border-0 text-secondary rounded-start-pill ps-3">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search packages or included courses..."
                  className="form-control bg-light border-0 shadow-none py-2 rounded-end-pill small"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="btn btn-link text-secondary text-decoration-none btn-sm"
                    title="Clear search"
                  >
                    <i className="bi bi-x-circle-fill"></i>
                  </button>
                )}
              </div>
            </div>

            <div className="col-6 col-md-4 col-lg-2">
              <select
                aria-label="Filter by price"
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
                className="form-select form-select-sm bg-light border-0 rounded-pill py-2 px-3 fw-medium text-dark"
              >
                <option value="ALL">All Prices</option>
                <option value="FREE">Free Bundles</option>
                <option value="UNDER_50">Under $50</option>
                <option value="50_TO_150">$50 – $150</option>
                <option value="OVER_150">$150+</option>
              </select>
            </div>

            <div className="col-6 col-md-4 col-lg-2">
              <select
                aria-label="Filter by course count"
                value={countFilter}
                onChange={(e) =>
                  setCountFilter(e.target.value as CourseCountFilter)
                }
                className="form-select form-select-sm bg-light border-0 rounded-pill py-2 px-3 fw-medium text-dark"
              >
                <option value="ALL">Any Length</option>
                <option value="2_PLUS">2+ Courses</option>
                <option value="3_PLUS">3+ Courses</option>
              </select>
            </div>

            <div className="col-12 col-md-4 col-lg-2">
              <select
                aria-label="Sort packages"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="form-select form-select-sm bg-light border-0 rounded-pill py-2 px-3 fw-medium text-dark"
              >
                <option value="FEATURED">Sort: Featured</option>
                <option value="SAVINGS_DESC">Highest Savings</option>
                <option value="PRICE_ASC">Price: Low to High</option>
                <option value="PRICE_DESC">Price: High to Low</option>
                <option value="COURSES_DESC">Most Courses</option>
              </select>
            </div>

            <div className="col-12 col-lg-2 d-flex align-items-center justify-content-lg-end">
              <div className="form-check form-switch mb-0">
                <input
                  id="savingsOnlySwitch"
                  type="checkbox"
                  checked={onlyDiscounted}
                  onChange={(e) => setOnlyDiscounted(e.target.checked)}
                  className="form-check-input"
                  style={{ cursor: "pointer" }}
                />
                <label
                  htmlFor="savingsOnlySwitch"
                  className="form-check-label small fw-semibold text-dark"
                  style={{ cursor: "pointer" }}
                >
                  Deals Only
                </label>
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-3 border-top">
            <span className="small text-secondary">
              Showing{" "}
              <strong className="text-dark">
                {filteredAndSortedPackages.length}
              </strong>{" "}
              of <strong className="text-dark">{packages.length}</strong>{" "}
              available packages
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn btn-outline-secondary btn-sm rounded-pill px-3 py-1"
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i>
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Loading / Error / Empty / Grid */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary mb-3" role="status" />
            <p className="text-secondary small mb-0">
              Loading curated course packages...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="alert alert-danger rounded-4 border-0 shadow-sm p-4 text-center">
            <i className="bi bi-exclamation-triangle-fill fs-4 d-block mb-2"></i>
            <div className="fw-semibold mb-1">Could not load packages</div>
            <div className="small">{errorMsg}</div>
          </div>
        ) : filteredAndSortedPackages.length === 0 ? (
          <div className="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
            <div
              className="bg-primary bg-opacity-10 text-primary rounded-circle d-inline-flex align-items-center justify-content-center mx-auto mb-3"
              style={{ width: "56px", height: "56px" }}
            >
              <i className="bi bi-search fs-4"></i>
            </div>
            <h5 className="fw-bold text-dark mb-1">No matching packages</h5>
            <p className="text-secondary small mb-3">
              Try adjusting your search keywords, price range, or filter
              settings.
            </p>
            {hasActiveFilters && (
              <div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="btn btn-primary rounded-pill px-4 btn-sm fw-semibold"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="row g-4">
            {filteredAndSortedPackages.map((pkg) => {
              const {
                orderedCourses,
                bundlePrice,
                individualTotal,
                savingsAmount,
                savingsPercent,
              } = getBundleMetrics(pkg);

              return (
                <div key={pkg.id} className="col-12 col-md-6 col-xl-4">
                  <div className="card h-100 border-0 shadow-sm rounded-4 overflow-hidden bg-white d-flex flex-column">
                    {/* Thumbnail Header */}
                    <Link
                      to={`/packages/${pkg.id}`}
                      className="text-decoration-none d-block position-relative bg-primary bg-opacity-10"
                      style={{ height: "175px" }}
                    >
                      {pkg.thumbnail_url ? (
                        <img
                          src={pkg.thumbnail_url}
                          alt={pkg.title}
                          className="w-100 h-100 object-fit-cover"
                        />
                      ) : (
                        <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-primary">
                          <i className="bi bi-collection-play-fill display-5 mb-1"></i>
                          <span className="small fw-semibold">
                            Learning Track Bundle
                          </span>
                        </div>
                      )}

                      <div className="position-absolute top-0 start-0 p-3 d-flex flex-wrap gap-1.5">
                        <span className="badge bg-dark bg-opacity-75 text-white rounded-pill px-2.5 py-1.5">
                          <i className="bi bi-journal-bookmark-fill me-1"></i>
                          {orderedCourses.length}{" "}
                          {orderedCourses.length === 1 ? "Course" : "Courses"}
                        </span>

                        {savingsPercent > 0 && (
                          <span className="badge bg-success text-white rounded-pill px-2.5 py-1.5 shadow-sm">
                            Save {savingsPercent}%
                          </span>
                        )}
                      </div>
                    </Link>

                    {/* Card Body */}
                    <div className="card-body p-4 d-flex flex-column flex-grow-1">
                      <h2 className="h5 fw-bold mb-2">
                        <Link
                          to={`/packages/${pkg.id}`}
                          className="text-dark text-decoration-none"
                        >
                          {pkg.title}
                        </Link>
                      </h2>
                      <p
                        className="text-secondary small mb-3"
                        style={{
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {pkg.description}
                      </p>

                      {/* Included Courses Roadmap Preview */}
                      <div className="bg-light rounded-3 p-3 mb-3 flex-grow-1">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <span className="small fw-bold text-dark">
                            Included Curriculum
                          </span>
                          {orderedCourses.length > 3 && (
                            <Link
                              to={`/packages/${pkg.id}`}
                              className="text-primary text-decoration-none small fw-semibold"
                            >
                              View all ({orderedCourses.length})
                            </Link>
                          )}
                        </div>

                        {orderedCourses.length === 0 ? (
                          <p className="text-muted fst-italic small mb-0">
                            Curriculum details coming soon.
                          </p>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            {orderedCourses.slice(0, 3).map((course, idx) => (
                              <div
                                key={course.course_id}
                                className="d-flex align-items-center justify-content-between gap-2 bg-white rounded-2 px-2.5 py-1.5 border border-light"
                              >
                                <div className="d-flex align-items-center gap-2 min-w-0">
                                  <span
                                    className="badge bg-primary bg-opacity-10 text-primary rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                                    style={{ width: "22px", height: "22px" }}
                                  >
                                    {idx + 1}
                                  </span>
                                  <Link
                                    to={`/courses/${course.course_id}`}
                                    className="text-dark text-decoration-none small fw-medium text-truncate"
                                    title={course.title}
                                  >
                                    {course.title}
                                  </Link>
                                </div>
                                {course.price !== undefined && (
                                  <span className="text-muted small flex-shrink-0">
                                    ${Number(course.price).toFixed(2)}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Pricing & CTA Footer */}
                      <div className="pt-2 border-top d-flex align-items-center justify-content-between gap-2">
                        <div>
                          <div className="d-flex align-items-baseline gap-2">
                            <span className="h4 fw-bold text-primary mb-0">
                              {bundlePrice === 0
                                ? "Free"
                                : `$${bundlePrice.toFixed(2)}`}
                            </span>
                            {savingsAmount > 0 && (
                              <span className="text-muted text-decoration-line-through small">
                                ${individualTotal.toFixed(2)}
                              </span>
                            )}
                          </div>
                          {savingsAmount > 0 ? (
                            <div className="text-success small fw-semibold">
                              You save ${savingsAmount.toFixed(2)}
                            </div>
                          ) : (
                            <div className="text-muted small">
                              Full bundle access
                            </div>
                          )}
                        </div>

                        <Link
                          to={`/packages/${pkg.id}`}
                          className="btn btn-primary btn-sm rounded-pill px-3.5 py-2 fw-semibold shadow-xs d-inline-flex align-items-center gap-1.5"
                        >
                          <span>View Package</span>
                          <i className="bi bi-arrow-right"></i>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default PackagesPage;
