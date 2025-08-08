import React from "react";

const Footer = () => {
  return (
    <footer className="footer p-10 bg-base-200 text-base-content mt-10">
      <nav>
        <h6 className="footer-title">Company</h6>
        <a className="link link-hover">About Us</a>
        <a className="link link-hover">Careers</a>
        <a className="link link-hover">Contact</a>
      </nav>
      <nav>
        <h6 className="footer-title">Legal</h6>
        <a className="link link-hover">Privacy Policy</a>
        <a className="link link-hover">Terms of Use</a>
        <a className="link link-hover">Trademark</a>
      </nav>
      <nav>
        <h6 className="footer-title">Support</h6>
        <a className="link link-hover">Help Center</a>
        <a className="link link-hover">Report Issue</a>
        <a className="link link-hover">FAQ</a>
      </nav>
      <div>
        <h6 className="footer-title">© 2025 PrepMate</h6>
        <p className="text-sm">Empowering your preparation journey.<br /> All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
