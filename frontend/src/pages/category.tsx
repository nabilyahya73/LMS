import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { CategoryCard } from "../components/CategoryCard";

interface Category {
  id: string | number;
  name: string;
  description?: string;
  image_url?: string;
  course_count?: number;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

export function CategoriesPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch categories from backend API
  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE_URL}/api/categories`);
        if (isMounted) {
          setCategories(response.data.data || response.data || []);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to load categories:", err);
          setError(
            "Unable to load course categories at the moment. Please try again later.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter categories by search query
  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Clean single-page application navigation to filtered courses page
  const handleSelectCategory = (id: string | number) => {
    navigate(`/courses?category=${id}`);
  };

  return (
    <div className="container py-5">
      {/* Page Header & Search Bar */}
      <div className="row mb-5 align-items-center">
        <div className="col-12 col-md-7 mb-3 mb-md-0">
          <h1 className="fw-bold text-dark mb-2">Course Categories</h1>
          <p className="text-muted mb-0">
            Browse our comprehensive catalog categorized by professional
            disciplines and skills.
          </p>
        </div>
        <div className="col-12 col-md-5">
          <div className="input-group shadow-sm">
            <span className="input-group-text bg-white border-end-0 text-muted">
              <i className="bi bi-search"></i>
            </span>
            <input
              type="text"
              className="form-control border-start-0 ps-0 shadow-none"
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-muted mt-3">Loading categories...</p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div
          className="alert alert-danger shadow-sm border-0 p-4 rounded-3 text-center"
          role="alert"
        >
          <i className="bi bi-exclamation-triangle-fill fs-3 mb-2 d-block"></i>
          {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredCategories.length === 0 && (
        <div className="text-center py-5 bg-white rounded-3 shadow-sm p-5">
          <i className="bi bi-folder2-open text-muted display-4 mb-3 d-block"></i>
          <h4 className="fw-bold text-dark">No categories found</h4>
          <p className="text-muted">
            We couldn't find any categories matching your search criteria.
          </p>
          <button
            className="btn btn-outline-primary mt-2"
            onClick={() => setSearchQuery("")}
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Categories Grid */}
      {!loading && !error && filteredCategories.length > 0 && (
        <div className="row g-4">
          {filteredCategories.map((cat) => (
            <CategoryCard
              key={cat.id}
              id={cat.id}
              name={cat.name}
              description={cat.description}
              imageUrl={cat.image_url}
              courseCount={cat.course_count || 0}
              onSelect={handleSelectCategory}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default CategoriesPage;
