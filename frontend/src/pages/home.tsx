import { motion } from "framer-motion";
import { Link } from "react-router-dom";

export function Home() {
  return (
    <div className="overflow-hidden bg-white">
      {/* --- 1. IMMERSIVE 3D-LAYERED HERO SECTION WITH 3D TECH ANIMATIONS --- */}
      <header
        className="position-relative bg-dark text-white overflow-hidden py-5 py-lg-7"
        style={{ minHeight: "90vh", display: "flex", alignItems: "center" }}
      >
        {/* Dynamic Background Image with Depth Overlay */}
        <div
          className="position-absolute top-0 start-0 w-100 h-100"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1920&auto=format&fit=crop')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "brightness(0.3) saturate(1.2)",
            transform: "scale(1.05)",
          }}
        ></div>

        {/* Ambient Glowing 3D Orbs / Gradients */}
        <div
          className="position-absolute rounded-circle opacity-25 filter-blur"
          style={{
            width: "500px",
            height: "500px",
            background: "radial-gradient(circle, #0d6efd 0%, transparent 70%)",
            top: "-100px",
            left: "-100px",
            pointerEvents: "none",
          }}
        ></div>
        <div
          className="position-absolute rounded-circle opacity-15 filter-blur"
          style={{
            width: "400px",
            height: "400px",
            background: "radial-gradient(circle, #198754 0%, transparent 70%)",
            bottom: "-50px",
            right: "-50px",
            pointerEvents: "none",
          }}
        ></div>

        <div className="container position-relative z-2 py-5">
          <div className="row align-items-center g-5">
            {/* Left Column: Typography & CTAs */}
            <motion.div
              className="col-lg-7 text-center text-lg-start"
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <div className="d-inline-flex align-items-center gap-2 bg-white bg-opacity-10 border border-white border-opacity-15 px-3 py-2 rounded-pill mb-4 backdrop-blur">
                <span className="badge bg-primary rounded-pill px-2 py-1">
                  New
                </span>
                <span className="text-light small fw-medium">
                  Computer Science & 3D Engineering 2026
                </span>
              </div>

              <h1 className="fw-extrabold display-4 display-md-3 mb-4 lh-tight tracking-tight">
                Master Computer Science{" "}
                <span className="text-primary">Through Code</span> & 3D Logic
              </h1>

              <p
                className="lead text-light opacity-75 mb-5 mx-auto mx-lg-0"
                style={{ maxWidth: "600px" }}
              >
                Explore production-grade algorithms, data structures, and
                interactive software systems engineered for modern developers.
              </p>

              <div className="d-flex flex-column flex-sm-row justify-content-center justify-content-lg-start gap-3">
                <Link
                  to="/courses"
                  className="btn btn-primary btn-lg px-4 py-3 shadow-lg fw-semibold rounded-pill d-inline-flex align-items-center justify-content-center gap-2"
                >
                  <span>Explore Catalog</span>
                  <i className="bi bi-arrow-right"></i>
                </Link>
                <Link
                  to="/signin"
                  className="btn btn-outline-light btn-lg px-4 py-3 fw-semibold rounded-pill"
                >
                  Student Portal
                </Link>
              </div>
            </motion.div>

            {/* Right Column: Animated 3D Computer Science & Logo Orbit Sphere */}
            <div className="col-lg-5 d-none d-lg-flex justify-content-center align-items-center">
              <div
                className="position-relative d-flex justify-content-center align-items-center"
                style={{
                  width: "420px",
                  height: "420px",
                  perspective: "1000px",
                }}
              >
                {/* Outer Rotating Cyber Ring 1 */}
                <motion.div
                  className="position-absolute rounded-circle border border-primary border-opacity-25"
                  style={{ width: "380px", height: "380px" }}
                  animate={{ rotate: 360 }}
                  transition={{
                    repeat: Infinity,
                    duration: 25,
                    ease: "linear",
                  }}
                ></motion.div>

                {/* Outer Rotating Cyber Ring 2 (Counter) */}
                <motion.div
                  className="position-absolute rounded-circle border border-success border-opacity-25 dashed-border"
                  style={{ width: "300px", height: "300px" }}
                  animate={{ rotate: -360 }}
                  transition={{
                    repeat: Infinity,
                    duration: 20,
                    ease: "linear",
                  }}
                ></motion.div>

                {/* Central Core CS 3D Emblem / Chip */}
                <motion.div
                  className="position-relative z-3 bg-gradient bg-dark border border-primary border-opacity-50 text-white rounded-4 shadow-lg p-4 d-flex flex-column align-items-center justify-content-center text-center"
                  style={{ width: "160px", height: "160px" }}
                  animate={{
                    y: [-10, 10, -10],
                    rotateX: [5, -5, 5],
                    rotateY: [-5, 5, -5],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 6,
                    ease: "easeInOut",
                  }}
                >
                  <div className="bg-primary bg-opacity-25 text-primary rounded-circle p-3 mb-2 shadow-sm">
                    <i className="bi bi-cpu fs-2"></i>
                  </div>
                  <h6 className="fw-bold mb-0 text-white fs-6 tracking-wide">
                    CS CORE
                  </h6>
                  <span
                    className="text-success small fw-semibold"
                    style={{ fontSize: "11px" }}
                  >
                    SYSTEM ACTIVE
                  </span>
                </motion.div>

                {/* Orbiting Tech Icon 1: React / JavaScript */}
                <motion.div
                  className="position-absolute p-3 rounded-circle bg-dark border border-white border-opacity-25 shadow-lg text-info d-flex align-items-center justify-content-center"
                  style={{ width: "65px", height: "65px" }}
                  animate={{
                    x: [140, 0, -140, 0, 140],
                    y: [0, 140, 0, -140, 0],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 12,
                    ease: "linear",
                  }}
                >
                  <i className="bi bi-code-slash fs-4"></i>
                </motion.div>

                {/* Orbiting Tech Icon 2: Database / SQL */}
                <motion.div
                  className="position-absolute p-3 rounded-circle bg-dark border border-white border-opacity-25 shadow-lg text-warning d-flex align-items-center justify-content-center"
                  style={{ width: "65px", height: "65px" }}
                  animate={{
                    x: [0, -140, 0, 140, 0],
                    y: [140, 0, -140, 0, 140],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 12,
                    ease: "linear",
                  }}
                >
                  <i className="bi bi-server fs-4"></i>
                </motion.div>

                {/* Orbiting Tech Icon 3: Algorithms & Logic */}
                <motion.div
                  className="position-absolute p-3 rounded-circle bg-dark border border-white border-opacity-25 shadow-lg text-success d-flex align-items-center justify-content-center"
                  style={{ width: "65px", height: "65px" }}
                  animate={{
                    x: [-140, 0, 140, 0, -140],
                    y: [0, -140, 0, 140, 0],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 12,
                    ease: "linear",
                  }}
                >
                  <i className="bi bi-diagram-3 fs-4"></i>
                </motion.div>

                {/* Orbiting Tech Icon 4: Security & Cloud */}
                <motion.div
                  className="position-absolute p-3 rounded-circle bg-dark border border-white border-opacity-25 shadow-lg text-danger d-flex align-items-center justify-content-center"
                  style={{ width: "65px", height: "65px" }}
                  animate={{
                    x: [0, 140, 0, -140, 0],
                    y: [-140, 0, 140, 0, -140],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 12,
                    ease: "linear",
                  }}
                >
                  <i className="bi bi-shield-lock fs-4"></i>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* --- 2. 3D ELEVATED METRICS COUNTER BAR --- */}
      <section className="position-relative z-3" style={{ marginTop: "-40px" }}>
        <div className="container">
          <motion.div
            className="card border-0 shadow-lg rounded-4 p-4 bg-white mx-auto"
            style={{ maxWidth: "1000px" }}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="row text-center g-4 align-items-center">
              <div className="col-md-4">
                <h2 className="display-5 fw-extrabold text-primary mb-1">
                  15k+
                </h2>
                <p className="text-muted fw-semibold text-uppercase tracking-wider small mb-0">
                  Global Active Students
                </p>
              </div>
              <div className="col-md-4 border-start-md border-end-md">
                <h2 className="display-5 fw-extrabold text-success mb-1">
                  45+
                </h2>
                <p className="text-muted fw-semibold text-uppercase tracking-wider small mb-0">
                  Production Courses
                </p>
              </div>
              <div className="col-md-4">
                <h2 className="display-5 fw-extrabold text-warning mb-1">
                  98%
                </h2>
                <p className="text-muted fw-semibold text-uppercase tracking-wider small mb-0">
                  Completion Success
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* --- 3. 3D INTERACTIVE PILLARS / FEATURES --- */}
      <section className="py-6 bg-light">
        <div className="container py-4">
          <div className="text-center mb-5 pb-lg-2">
            <span className="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill fw-semibold mb-3">
              Platform Architecture
            </span>
            <h2 className="fw-bold display-6 text-dark mb-3">
              Engineered for Maximum Retention
            </h2>
            <p
              className="text-muted lead mx-auto"
              style={{ maxWidth: "650px" }}
            >
              Experience state-of-the-art educational tech wrapped in a
              seamless, professional interface.
            </p>
          </div>

          <div className="row g-4">
            {[
              {
                icon: "bi-journal-code",
                title: "Curated Course Catalogs",
                desc: "Explore structured paths from advanced web engineering to high-performance database optimization.",
                color: "primary",
              },
              {
                icon: "bi-activity",
                title: "Granular Progress Tracking",
                desc: "Monitor exact lesson checkpoints and live completion states directly from your student dashboard.",
                color: "success",
              },
              {
                icon: "bi-shield-check",
                title: "Expert Mentorship",
                desc: "Learn directly from industry leaders with live coding reviews, structured workshops, and community channels.",
                color: "warning",
              },
            ].map((pillar, idx) => (
              <motion.div
                key={pillar.title}
                className="col-lg-4 col-md-6"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
              >
                <motion.div
                  className="card h-100 border-0 shadow-sm rounded-4 p-4 bg-white position-relative overflow-hidden"
                  whileHover={{ y: -8, transition: { duration: 0.2 } }}
                >
                  {/* Top Glowing Accent Line */}
                  <div
                    className={`position-absolute top-0 start-0 w-100 bg-${pillar.color}`}
                    style={{ height: "4px" }}
                  ></div>

                  <div className="d-flex justify-content-between align-items-center mb-4 mt-2">
                    <div
                      className={`bg-${pillar.color} bg-opacity-10 text-${pillar.color} rounded-circle p-3 d-flex align-items-center justify-content-center`}
                      style={{ width: "60px", height: "60px" }}
                    >
                      <i className={`bi ${pillar.icon} fs-4`}></i>
                    </div>
                    <span className="text-muted small fw-bold">0{idx + 1}</span>
                  </div>
                  <h4 className="fw-bold text-dark mb-3">{pillar.title}</h4>
                  <p className="text-muted small lh-base mb-0">{pillar.desc}</p>
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* --- 4. IMMERSIVE DARK CTA BANNER --- */}
      <section className="py-6 bg-dark text-white text-center position-relative overflow-hidden">
        <div
          className="position-absolute top-0 start-0 w-100 h-100"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=1920&auto=format&fit=crop')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.15,
          }}
        ></div>
        <div className="container py-5 position-relative z-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mx-auto"
            style={{ maxWidth: "800px" }}
          >
            <h2 className="fw-bold display-5 mb-4">
              Ready to Accelerate Your Career?
            </h2>
            <p className="text-light lead opacity-75 mb-5">
              Join thousands of global students mastering professional
              engineering frameworks on EduVortex LMS today.
            </p>
            <div className="d-flex justify-content-center gap-3">
              <Link
                to="/courses"
                className="btn btn-primary btn-lg px-5 py-3 shadow-lg fw-semibold rounded-pill"
              >
                Browse Courses Now <i className="bi bi-arrow-right ms-2"></i>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

export default Home;
