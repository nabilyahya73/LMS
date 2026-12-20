import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="bg-dark text-white py-5 mt-auto border-top border-secondary border-opacity-25">
      <div className="container">
        <div className="row g-4 justify-content-between">
          {/* Brand & Bio */}
          <div className="col-lg-4 col-md-6">
            <h5 className="fw-bold mb-3 text-primary">EduVortex LMS</h5>
            <p className="text-white-50 small lh-base">
              Empowering the next generation of engineers with comprehensive,
              human-centric educational pathways, interactive tooling, and
              real-time progress tracking.
            </p>
          </div>

          {/* Quick Links */}
          <div className="col-lg-2 col-md-3 col-6">
            <h6 className="fw-bold mb-3 text-white">Quick Links</h6>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li>
                <Link
                  to="/"
                  className="text-white-50 text-decoration-none hover-text-white transition"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/courses"
                  className="text-white-50 text-decoration-none hover-text-white transition"
                >
                  Courses
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-white-50 text-decoration-none hover-text-white transition"
                >
                  Student Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <hr className="border-secondary opacity-25 my-4" />

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center text-white-50 small gap-2">
          <div>
            &copy; {new Date().getFullYear()} EduVortex LMS. All rights
            reserved.
          </div>
          <div>Built with precision & passion for learning.</div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
