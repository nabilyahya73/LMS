import { useState, useEffect, type FormEvent } from "react";
import axios from "axios";

interface Category {
  id: string | number;
  name: string;
  description?: string;
  image_url?: string;
  course_count?: number;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal & Form States
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentId, setCurrentId] = useState<string | number | null>(null);

  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Fetch all categories
  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE_URL}/api/categories`, {
          withCredentials: true,
        });
        if (isMounted) {
          setCategories(response.data.data || response.data || []);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to fetch categories:", err);
          setError("Unable to load categories from the server.");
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

  // Refetch helper for manual triggers
  const refetchCategories = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/categories`, {
        withCredentials: true,
      });
      setCategories(response.data.data || response.data || []);
      setError(null);
    } catch (err) {
      console.error("Failed to refresh categories:", err);
    }
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setCurrentId(null);
    setName("");
    setDescription("");
    setImageFile(null);
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (category: Category) => {
    setIsEditing(true);
    setCurrentId(category.id);
    setName(category.name);
    setDescription(category.description || "");
    setImageFile(null);
    setShowModal(true);
  };

  // Handle Form Submit (Create or Update)
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      if (imageFile) {
        formData.append("image", imageFile);
      }

      if (isEditing && currentId) {
        // PATCH update category
        await axios.patch(
          `${API_BASE_URL}/api/categories/${currentId}`,
          formData,
          {
            withCredentials: true,
            headers: { "Content-Type": "multipart/form-data" },
          },
        );
      } else {
        // POST create category
        await axios.post(`${API_BASE_URL}/api/categories`, formData, {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      setShowModal(false);
      await refetchCategories();
    } catch (err: unknown) {
      console.error("Failed to save category:", err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      alert(message || "Failed to save category. Please check your inputs.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete Category
  const handleDelete = async (id: string | number) => {
    if (!window.confirm("Are you sure you want to delete this category?"))
      return;

    try {
      await axios.delete(`${API_BASE_URL}/api/categories/${id}`, {
        withCredentials: true,
      });
      setCategories((prev) => prev.filter((cat) => cat.id !== id));
    } catch (err: unknown) {
      console.error("Failed to delete category:", err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      alert(message || "Failed to delete category.");
    }
  };

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Categories Management</h2>
          <p className="text-muted mb-0">
            Create, edit, and organize course categories.
          </p>
        </div>
        <button
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenCreate}
        >
          <i className="bi bi-plus-lg"></i>
          <span>Add New Category</span>
        </button>
      </div>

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

      {/* Categories Table Card */}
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
                  <th scope="col" style={{ width: "80px" }}>
                    Image
                  </th>
                  <th scope="col">Category Name</th>
                  <th scope="col">Description</th>
                  <th scope="col">Courses</th>
                  <th scope="col" className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {categories.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-5 text-muted">
                      No categories found. Click "Add New Category" to get
                      started.
                    </td>
                  </tr>
                ) : (
                  categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        {cat.image_url ? (
                          <img
                            src={cat.image_url}
                            alt={cat.name}
                            className="rounded object-fit-cover"
                            style={{ width: "50px", height: "50px" }}
                          />
                        ) : (
                          <div
                            className="bg-primary-subtle text-primary rounded d-flex align-items-center justify-content-center"
                            style={{ width: "50px", height: "50px" }}
                          >
                            <i className="bi bi-tags-fill"></i>
                          </div>
                        )}
                      </td>
                      <td className="fw-semibold text-dark">{cat.name}</td>
                      <td
                        className="text-muted text-truncate"
                        style={{ maxWidth: "250px" }}
                      >
                        {cat.description || "No description provided."}
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">
                          {cat.course_count || 0} Courses
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-secondary me-2"
                          onClick={() => handleOpenEdit(cat)}
                        >
                          <i className="bi bi-pencil-fill"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(cat.id)}
                        >
                          <i className="bi bi-trash-fill"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="modal show fade d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-3">
              <div className="modal-header bg-light">
                <h5 className="modal-title fw-bold text-dark">
                  {isEditing ? "Edit Category" : "Create New Category"}
                </h5>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Category Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., Artificial Intelligence"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Description
                    </label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Brief overview of this category..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    ></textarea>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Category Image
                    </label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setImageFile(e.target.files[0]);
                        }
                      }}
                    />
                    <div className="form-text">
                      Upload a thumbnail image (PNG, JPG).
                    </div>
                  </div>
                </div>
                <div className="modal-footer bg-light">
                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary px-4"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Saving..."
                      : isEditing
                        ? "Update Category"
                        : "Create Category"}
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

export default AdminCategoriesPage;
