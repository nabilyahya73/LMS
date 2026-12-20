import React from "react";

interface CategoryCardProps {
  id: string | number;
  name: string;
  description?: string;
  imageUrl?: string;
  courseCount?: number;
  onSelect?: (id: string | number) => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  id,
  name,
  description,
  imageUrl,
  courseCount = 0,
  onSelect,
}) => {
  return (
    <div className="col-12 col-sm-6 col-lg-4">
      <div
        className="card border-0 shadow-sm rounded-3 h-100 bg-white position-relative overflow-hidden transition-all hover-shadow"
        style={{ cursor: onSelect ? "pointer" : "default" }}
        onClick={() => onSelect && onSelect(id)}
      >
        {/* Category Thumbnail / Image Header */}
        <div className="bg-light position-relative" style={{ height: "140px" }}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="w-100 h-100 object-fit-cover"
            />
          ) : (
            <div className="w-100 h-100 d-flex align-items-center justify-content-center bg-primary-subtle text-primary">
              <i className="bi bi-tags-fill fs-1"></i>
            </div>
          )}
          <span className="position-absolute top-0 end-0 m-3 badge bg-white text-dark shadow-sm px-2 py-1">
            {courseCount} {courseCount === 1 ? "Course" : "Courses"}
          </span>
        </div>

        {/* Card Body */}
        <div className="card-body p-4 d-flex flex-column justify-content-between">
          <div>
            <h5 className="fw-bold text-dark mb-2">{name}</h5>
            <p className="text-muted small mb-3 text-truncate-2">
              {description ||
                "Explore specialized courses and structured learning paths in this category."}
            </p>
          </div>

          <div className="d-flex align-items-center text-primary fw-semibold small mt-2">
            <span>Explore Category</span>
            <i className="bi bi-arrow-right ms-2"></i>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryCard;
