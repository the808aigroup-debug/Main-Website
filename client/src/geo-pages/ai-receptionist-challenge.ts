import type { GeoPageData } from "./index";

export const pageData: GeoPageData = {
  slug: "ai-receptionist-challenge",
  route: "/ai-receptionist-challenge",
  title: "Free 5-Day AI Receptionist Challenge | 808 AI Group Hawaii",
  metaDescription:
    "Join the free 5-Day AI Receptionist Challenge and build your 24/7 AI phone agent in just 45-60 minutes a day. Designed for Hawaii business owners using GoHighLevel.",
  css: `
    /* === 5-Day Challenge Page Styles === */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --dark-primary: #0A1F2D;
      --dark-green: #123455;
      --dark-green-nav: rgba(10, 31, 45, 0.97);
      --cream: #F7F5F0;
      --gold: #16B3A6; --aqua: #16B3A6; --aqua-2: #7FE3D8; --gold-on-light: #0A5C68;
      --gold-hover: #5ED6C9;
      --white: #ffffff;
      --white-80: rgba(255,255,255,0.8);
      --white-60: rgba(255,255,255,0.6);
      --white-50: rgba(255,255,255,0.72);
      --white-06: rgba(255,255,255,0.06);
      --dark-text: #0A1F2D;
      --font-serif: 'Anton', Impact, sans-serif;
      --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    html { scroll-behavior: smooth; }
    .geo-page-container {
      font-family: var(--font-sans);
      background-color: var(--dark-primary);
      color: var(--white);
      line-height: 1.7;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }
    .geo-page-container .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
    .geo-page-container img { max-width: 100%; height: auto; }
    .geo-page-container .section-label {
      font-family: var(--font-sans); font-size: 11px; font-weight: 400;
      letter-spacing: 3px; text-transform: uppercase; color: var(--gold);
      display: block; margin-bottom: 16px;
    }
    .geo-page-container .gold-line {
      width: 48px; height: 2px; background-color: var(--gold);
      border: none; margin: 0 auto 32px auto;
    }
    .geo-page-container .section-heading {
      font-family: var(--font-serif); font-size: 48px; font-weight: 800;
      line-height: 1.15; color: var(--white); margin-bottom: 24px;
    }
    .geo-page-container .section-heading em { font-style: italic; color: var(--gold); }
    /* Buttons */
    .geo-page-container .btn-gold {
      display: inline-block; background-color: var(--aqua); color: var(--dark-primary);
      font-family: var(--font-sans); font-size: 12px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase; text-decoration: none;
      padding: 14px 32px; border: 2px solid var(--gold); cursor: pointer;
      transition: background-color 0.3s ease, color 0.3s ease, transform 0.2s ease;
    }
    .geo-page-container .btn-gold:hover { background-color: var(--gold-hover); border-color: var(--gold-hover); transform: translateY(-2px); }
    .geo-page-container .btn-outline {
      display: inline-block; background-color: transparent; color: var(--white);
      font-family: var(--font-sans); font-size: 12px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase; text-decoration: none;
      padding: 14px 32px; border: 2px solid rgba(255,255,255,0.3); cursor: pointer;
      transition: border-color 0.3s ease, color 0.3s ease, transform 0.2s ease;
    }
    .geo-page-container .btn-outline:hover { border-color: var(--gold); color: var(--gold); transform: translateY(-2px); }
    .geo-page-container .btn-outline-gold {
      display: inline-block; background-color: transparent; color: var(--gold);
      font-family: var(--font-sans); font-size: 12px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase; text-decoration: none;
      padding: 14px 32px; border: 2px solid var(--gold); cursor: pointer;
      transition: background-color 0.3s ease, color 0.3s ease, transform 0.2s ease;
    }
    .geo-page-container .btn-outline-gold:hover { background-color: var(--aqua); color: var(--dark-primary); transform: translateY(-2px); }
    /* Nav */
    .geo-page-container .site-header {
      position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
      background-color: var(--dark-green-nav); backdrop-filter: blur(10px);
      padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,0.06);
    }
    .geo-page-container .nav-inner { display: flex; justify-content: space-between; align-items: center; }
    .geo-page-container .logo-group { display: flex; align-items: center; gap: 10px; text-decoration: none; color: var(--white); }
    .geo-page-container .logo-box { background-color: var(--aqua); color: var(--dark-primary); font-family: var(--font-serif); font-weight: 800; font-size: 14px; padding: 6px 8px; line-height: 1; }
    .geo-page-container .logo-text { display: flex; flex-direction: column; line-height: 1.2; }
    .geo-page-container .logo-text strong { font-family: var(--font-sans); font-size: 14px; font-weight: 700; letter-spacing: 0.5px; }
    .geo-page-container .logo-text small { font-family: var(--font-sans); font-size: 8px; font-weight: 400; letter-spacing: 1.5px; text-transform: uppercase; color: var(--white-50); }
    .geo-page-container .nav-links { display: flex; align-items: center; gap: 28px; }
    .geo-page-container .nav-links a { font-family: var(--font-sans); font-size: 11.5px; font-weight: 700; letter-spacing: 1.28px; text-transform: uppercase; color: var(--white); text-decoration: none; transition: color 0.3s ease; }
    .geo-page-container .nav-links a:hover { color: var(--gold); }
    .geo-page-container .nav-links a.active { color: var(--gold); }
    .geo-page-container .nav-buttons { display: flex; align-items: center; gap: 12px; }
    .geo-page-container .nav-toggle { display: none; background: none; border: none; cursor: pointer; padding: 8px; }
    .geo-page-container .nav-toggle span { display: block; width: 24px; height: 2px; background-color: var(--white); margin: 5px 0; transition: 0.3s; }
    /* Breadcrumb */
    .geo-page-container .breadcrumb { padding: 100px 0 0 0; font-family: var(--font-sans); font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--white-50); }
    .geo-page-container .breadcrumb a { color: var(--white-50); text-decoration: none; transition: color 0.3s; }
    .geo-page-container .breadcrumb a:hover { color: var(--gold); }
    .geo-page-container .breadcrumb span { margin: 0 8px; }
    .geo-page-container .breadcrumb .current { color: var(--gold); }
    /* Hero */
    .geo-page-container .hero {
      position: relative; padding: 140px 0 100px 0;
      background: linear-gradient(to bottom, rgba(10, 31, 45,0.94) 0%, rgba(10, 31, 45,0.90) 100%), #123455;
      background-size: cover; background-position: center; overflow: hidden;
    }
    .geo-page-container .hero::before {
      content: ""; position: absolute; top: 0; left: 0; right: 0; bottom: 0;
      background: radial-gradient(ellipse at 20% 50%, rgba(22, 179, 166,0.05) 0%, transparent 60%), radial-gradient(ellipse at 80% 30%, rgba(18, 52, 85,0.3) 0%, transparent 50%);
      pointer-events: none;
    }
    .geo-page-container .hero-content { position: relative; z-index: 1; text-align: center; max-width: 900px; margin: 0 auto; }
    .geo-page-container .hero-badge {
      display: inline-block; background: rgba(22, 179, 166,0.12); border: 1px solid rgba(22, 179, 166,0.35);
      color: var(--gold); font-family: var(--font-sans); font-size: 11px; font-weight: 700;
      letter-spacing: 2.5px; text-transform: uppercase; padding: 8px 20px; margin-bottom: 28px;
    }
    .geo-page-container .hero h1 { font-family: var(--font-serif); font-size: 64px; font-weight: 800; line-height: 1.12; color: var(--white); margin-bottom: 24px; }
    .geo-page-container .hero h1 em { font-style: italic; color: var(--gold); }
    .geo-page-container .hero-subtitle { font-family: var(--font-sans); font-size: 20px; font-weight: 300; color: var(--white-80); margin-bottom: 16px; }
    .geo-page-container .hero-body { font-family: var(--font-sans); font-size: 17px; font-weight: 300; line-height: 1.8; color: var(--white-80); max-width: 720px; margin: 0 auto 40px auto; }
    .geo-page-container .hero-meta { display: flex; justify-content: center; gap: 32px; flex-wrap: wrap; margin-bottom: 40px; }
    .geo-page-container .hero-meta-item { display: flex; align-items: center; gap: 8px; font-family: var(--font-sans); font-size: 13px; font-weight: 700; letter-spacing: 0.5px; color: var(--white-80); }
    .geo-page-container .hero-meta-item .meta-icon { color: var(--gold); font-size: 16px; }
    .geo-page-container .hero-buttons { display: flex; justify-content: center; gap: 16px; flex-wrap: wrap; }
    /* Credential Bar */
    .geo-page-container .credential-bar { background-color: var(--dark-green); padding: 32px 0; border-top: 1px solid rgba(22, 179, 166,0.15); border-bottom: 1px solid rgba(22, 179, 166,0.15); }
    .geo-page-container .credential-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 32px; text-align: center; }
    .geo-page-container .credential-number { font-family: var(--font-serif); font-size: 40px; font-weight: 800; color: var(--gold); line-height: 1; margin-bottom: 6px; }
    .geo-page-container .credential-label { font-family: var(--font-sans); font-size: 12px; font-weight: 400; letter-spacing: 1px; text-transform: uppercase; color: var(--white-60); }
    /* Outcomes */
    .geo-page-container .outcomes-section { padding: 96px 0; background-color: var(--dark-primary); text-align: center; }
    .geo-page-container .outcomes-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 24px; margin-top: 48px; text-align: left; }
    .geo-page-container .outcome-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(22, 179, 166,0.15); padding: 32px; transition: border-color 0.3s ease, background 0.3s ease; }
    .geo-page-container .outcome-card:hover { border-color: rgba(22, 179, 166,0.4); background: rgba(22, 179, 166,0.04); }
    .geo-page-container .outcome-icon { font-size: 28px; margin-bottom: 16px; display: block; }
    .geo-page-container .outcome-title { font-family: var(--font-serif); font-size: 20px; font-weight: 700; color: var(--white); margin-bottom: 12px; }
    .geo-page-container .outcome-body { font-family: var(--font-sans); font-size: 14px; color: var(--white-60); line-height: 1.7; }
    /* Curriculum */
    .geo-page-container .curriculum-section { padding: 96px 0; background-color: var(--dark-green); text-align: center; }
    .geo-page-container .days-list { margin-top: 56px; display: flex; flex-direction: column; gap: 0; }
    .geo-page-container .day-item { display: grid; grid-template-columns: 120px 1fr; gap: 0; border: 1px solid rgba(22, 179, 166,0.15); border-bottom: none; background: rgba(255,255,255,0.02); transition: background 0.3s ease; text-align: left; }
    .geo-page-container .day-item:last-child { border-bottom: 1px solid rgba(22, 179, 166,0.15); }
    .geo-page-container .day-item:hover { background: rgba(22, 179, 166,0.04); }
    .geo-page-container .day-number-col { background: rgba(22, 179, 166,0.08); border-right: 1px solid rgba(22, 179, 166,0.15); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px 16px; text-align: center; }
    .geo-page-container .day-label { font-family: var(--font-sans); font-size: 9px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: var(--gold); margin-bottom: 6px; }
    .geo-page-container .day-num { font-family: var(--font-serif); font-size: 48px; font-weight: 800; color: var(--gold); line-height: 1; }
    .geo-page-container .day-content-col { padding: 32px 40px; }
    .geo-page-container .day-theme { font-family: var(--font-sans); font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: var(--gold); margin-bottom: 8px; }
    .geo-page-container .day-title { font-family: var(--font-serif); font-size: 26px; font-weight: 700; color: var(--white); margin-bottom: 12px; }
    .geo-page-container .day-meta { font-family: var(--font-sans); font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: var(--gold); margin-bottom: 16px; opacity: 0.7; }
    .geo-page-container .day-body { font-family: var(--font-sans); font-size: 15px; color: var(--white-80); line-height: 1.75; margin-bottom: 20px; }
    .geo-page-container .day-deliverables { margin-bottom: 20px; }
    .geo-page-container .day-deliverables-title { font-family: var(--font-sans); font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: var(--white-50); margin-bottom: 10px; }
    .geo-page-container .day-deliverables ul { list-style: none; display: flex; flex-direction: column; gap: 6px; }
    .geo-page-container .day-deliverables ul li { font-family: var(--font-sans); font-size: 14px; color: var(--white-80); padding-left: 20px; position: relative; }
    .geo-page-container .day-deliverables ul li::before { content: "✓"; position: absolute; left: 0; color: var(--gold); font-weight: 700; }
    .geo-page-container .day-homework { background: rgba(22, 179, 166,0.06); border-left: 3px solid var(--gold); padding: 14px 18px; }
    .geo-page-container .day-homework-label { font-family: var(--font-sans); font-size: 10px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: var(--gold); margin-bottom: 6px; }
    .geo-page-container .day-homework p { font-family: var(--font-sans); font-size: 14px; color: var(--white-80); line-height: 1.6; }
    /* Opt-in */
    .geo-page-container .optin-section { padding: 96px 0; background-color: var(--dark-primary); text-align: center; }
    .geo-page-container .optin-box { max-width: 640px; margin: 48px auto 0 auto; background: rgba(255,255,255,0.03); border: 1px solid rgba(22, 179, 166,0.25); padding: 48px 40px; }
    .geo-page-container .optin-form { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }
    .geo-page-container .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .geo-page-container .form-field { display: flex; flex-direction: column; gap: 6px; text-align: left; }
    .geo-page-container .form-field label { font-family: var(--font-sans); font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: var(--white-60); }
    .geo-page-container .form-field input, .geo-page-container .form-field select { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12); color: var(--white); font-family: var(--font-sans); font-size: 15px; padding: 12px 16px; outline: none; transition: border-color 0.3s ease; width: 100%; }
    .geo-page-container .form-field input::placeholder { color: var(--white-50); }
    .geo-page-container .form-field input:focus, .geo-page-container .form-field select:focus { border-color: var(--gold); }
    .geo-page-container .form-field select { appearance: none; -webkit-appearance: none; cursor: pointer; }
    .geo-page-container .form-field select option { background: #0A1F2D; color: var(--white); }
    .geo-page-container .form-disclaimer { font-family: var(--font-sans); font-size: 11px; color: var(--white-50); line-height: 1.6; margin-bottom: 24px; }
    .geo-page-container .optin-divider { display: flex; align-items: center; gap: 16px; margin: 24px 0; }
    .geo-page-container .optin-divider hr { flex: 1; border: none; border-top: 1px solid rgba(255,255,255,0.1); }
    .geo-page-container .optin-divider span { font-family: var(--font-sans); font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: var(--white-50); }
    /* Testimonials */
    .geo-page-container .testimonials { padding: 96px 0; background-color: var(--dark-green); text-align: center; }
    .geo-page-container .testimonial-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 24px; margin-top: 48px; text-align: left; }
    .geo-page-container .testimonial-card {--gold: var(--aqua); background: rgba(255,255,255,0.03); border: 1px solid rgba(22, 179, 166,0.12); padding: 32px; }
    .geo-page-container .testimonial-stars { color: var(--gold); font-size: 16px; letter-spacing: 2px; margin-bottom: 16px; }
    .geo-page-container .testimonial-quote { font-family: var(--font-serif); font-size: 17px; font-style: italic; color: var(--white-80); line-height: 1.7; margin-bottom: 20px; }
    .geo-page-container .testimonial-author { font-family: var(--font-sans); font-size: 13px; font-weight: 700; color: var(--white); letter-spacing: 0.5px; }
    .geo-page-container .testimonial-role { font-family: var(--font-sans); font-size: 12px; color: var(--gold); margin-top: 4px; }
    /* FAQ */
    .geo-page-container .faq-section { padding: 96px 0; background-color: var(--dark-primary); text-align: center; }
    .geo-page-container .faq-list { max-width: 800px; margin: 48px auto 0 auto; text-align: left; }
    .geo-page-container .faq-item { border-bottom: 1px solid rgba(255,255,255,0.08); }
    .geo-page-container .faq-question { width: 100%; background: none; border: none; color: var(--white); font-family: var(--font-sans); font-size: 16px; font-weight: 700; text-align: left; padding: 24px 0; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 16px; transition: color 0.3s ease; }
    .geo-page-container .faq-question:hover { color: var(--gold); }
    .geo-page-container .faq-question .faq-icon { color: var(--gold); font-size: 20px; flex-shrink: 0; transition: transform 0.3s ease; }
    .geo-page-container .faq-question.open .faq-icon { transform: rotate(45deg); }
    .geo-page-container .faq-answer { display: none; padding: 0 0 24px 0; font-family: var(--font-sans); font-size: 15px; color: var(--white-60); line-height: 1.8; }
    .geo-page-container .faq-answer.open { display: block; }
    /* Final CTA */
    .geo-page-container .final-cta { padding: 96px 0; background: linear-gradient(to bottom, var(--dark-green) 0%, var(--dark-primary) 100%); text-align: center; }
    .geo-page-container .final-cta-body { font-family: var(--font-sans); font-size: 18px; font-weight: 300; color: var(--white-80); max-width: 640px; margin: 0 auto 40px auto; line-height: 1.8; }
    .geo-page-container .final-cta-buttons { display: flex; justify-content: center; gap: 16px; flex-wrap: wrap; }
    .geo-page-container .final-cta-phone { margin-top: 24px; font-family: var(--font-sans); font-size: 15px; color: var(--white-60); }
    .geo-page-container .final-cta-phone a { color: var(--gold); text-decoration: none; font-weight: 700; }
    /* Footer */
    .geo-page-container .site-footer { background-color: var(--dark-primary); padding: 64px 0 40px 0; border-top: 1px solid rgba(255,255,255,0.06); }
    .geo-page-container .footer-grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 48px; }
    .geo-page-container .footer-brand .logo-group { margin-bottom: 16px; }
    .geo-page-container .footer-brand p { font-family: var(--font-sans); font-size: 14px; color: var(--white-60); line-height: 1.65; margin-bottom: 20px; }
    .geo-page-container .footer-brand-buttons { display: flex; gap: 12px; }
    .geo-page-container .footer-col-title { font-family: var(--font-sans); font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: var(--gold); margin-bottom: 20px; }
    .geo-page-container .footer-links { list-style: none; }
    .geo-page-container .footer-links li { margin-bottom: 10px; }
    .geo-page-container .footer-links a { font-family: var(--font-sans); font-size: 14px; color: var(--white-60); text-decoration: none; transition: color 0.3s; }
    .geo-page-container .footer-links a:hover { color: var(--gold); }
    .geo-page-container .footer-contact-item { font-family: var(--font-sans); font-size: 14px; color: var(--white-60); margin-bottom: 12px; display: flex; align-items: flex-start; gap: 8px; }
    .geo-page-container .footer-contact-item a { color: var(--white-60); text-decoration: none; transition: color 0.3s; }
    .geo-page-container .footer-contact-item a:hover { color: var(--gold); }
    .geo-page-container .footer-contact-item .icon { color: var(--gold); flex-shrink: 0; }
    .geo-page-container .footer-bottom { margin-top: 48px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.06); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .geo-page-container .footer-bottom p { font-family: var(--font-sans); font-size: 12px; color: var(--white-50); }
    .geo-page-container .last-updated { font-family: var(--font-sans); font-size: 12px; color: var(--white-50); }
    /* Responsive */
    @media (max-width: 1024px) {
      .geo-page-container .hero h1 { font-size: 48px; }
      .geo-page-container .section-heading { font-size: 38px; }
      .geo-page-container .credential-grid { grid-template-columns: repeat(2,1fr); gap: 32px; }
      .geo-page-container .outcomes-grid { grid-template-columns: repeat(2,1fr); }
      .geo-page-container .footer-grid { grid-template-columns: 1fr; gap: 40px; }
    }
    @media (max-width: 768px) {
      .geo-page-container .nav-links { display: none; }
      .geo-page-container .nav-toggle { display: block; }
      .geo-page-container .nav-buttons { display: none; }
      .geo-page-container .nav-links.active { display: flex; flex-direction: column; position: absolute; top: 100%; left: 0; right: 0; background-color: var(--dark-green-nav); padding: 20px 24px; gap: 16px; border-top: 1px solid rgba(255,255,255,0.06); }
      .geo-page-container .hero { padding: 120px 0 80px 0; }
      .geo-page-container .hero h1 { font-size: 36px; }
      .geo-page-container .hero-subtitle { font-size: 16px; }
      .geo-page-container .hero-body { font-size: 15px; }
      .geo-page-container .section-heading { font-size: 32px; }
      .geo-page-container .outcomes-grid { grid-template-columns: 1fr; }
      .geo-page-container .day-item { grid-template-columns: 80px 1fr; }
      .geo-page-container .day-num { font-size: 36px; }
      .geo-page-container .day-content-col { padding: 24px 20px; }
      .geo-page-container .day-title { font-size: 20px; }
      .geo-page-container .testimonial-grid { grid-template-columns: 1fr; }
      .geo-page-container .hero-buttons { flex-direction: column; align-items: center; }
      .geo-page-container .final-cta-buttons { flex-direction: column; align-items: center; }
      .geo-page-container .footer-brand-buttons { flex-direction: column; }
      .geo-page-container .form-row { grid-template-columns: 1fr; }
      .geo-page-container .hero-meta { gap: 16px; }
    }
    @media (max-width: 480px) {
      .geo-page-container .hero h1 { font-size: 30px; }
      .geo-page-container .section-heading { font-size: 28px; }
      .geo-page-container .credential-grid { grid-template-columns: 1fr 1fr; }
      .geo-page-container .optin-box { padding: 32px 20px; }
    }
  
h1,h2,h3,h4,h5,h6,.section-heading,.hero h1,.video-heading,.logo,.logo-box,.logo-text strong,.credential-number,.quote-text,.faq-item h2,.step-card h3,.process-step h3,.use-case-card h3,.day-num,.process-number,.step-number,.footer-col h4{font-family:Anton,Impact,'Arial Narrow',sans-serif !important;font-weight:400 !important;font-style:normal !important;font-synthesis:none !important;letter-spacing:.01em}h1,h2,.section-heading,.hero h1,.video-heading,.quote-text{text-transform:uppercase !important;line-height:1.05}.section-heading em,.hero h1 em,.logo em{font-style:normal !important}.hero .breadcrumbs a{opacity:1 !important}
        /* ===== HEADER SPREAD (roomier bar, larger nav) ===== */
        .site-header {
            padding: 18px 0 !important;
        }
        .site-header .container {
            max-width: none !important;
            width: 100%;
            padding-left: 32px;
            padding-right: 32px;
        }
        .site-header .nav-inner,
        .site-header .header-inner {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            width: 100%;
        }
        @media (min-width: 1321px) {
            .site-header .nav-links a[href='/free-ai-answer-snapshot'] {
                display: none !important;
            }
        }
        .site-header .logo-group,
        .site-header .logo {
            flex-shrink: 0;
            gap: 12px;
            margin-bottom: 0 !important;
        }
        .site-header .logo-box {
            font-size: 20px !important;
            padding: 10px 12px !important;
        }
        .site-header .logo-text strong {
            font-size: 22px !important;
            letter-spacing: 0.02em;
            line-height: 1.1;
        }
        .site-header .logo-text small {
            font-size: 11px !important;
            letter-spacing: 0.14em;
            color: #16B3A6 !important;
        }
        .site-header .nav-links,
        .site-header nav:not(.nav-inner) {
            display: flex;
            align-items: center;
            flex: 1 1 auto;
            justify-content: space-evenly;
            gap: 10px;
            min-width: 0;
        }
        .site-header .nav-links a,
        .site-header nav a {
            font-size: 16.5px !important;
            font-weight: 600 !important;
            letter-spacing: 0.06em !important;
        }
        .site-header .nav-buttons,
        .site-header .nav-cta {
            flex-shrink: 0;
            display: flex;
            align-items: center;
            gap: 14px;
        }
        .site-header .nav-buttons a,
        .site-header .nav-cta a,
        .site-header .btn-gold,
        .site-header .btn-outline-gold,
        .site-header .btn-outline {
            font-size: 13px !important;
            padding: 11px 18px !important;
            white-space: nowrap;
        }
        @media (max-width: 1320px) {
            .site-header .nav-links,
            .site-header nav:not(.nav-inner):not(.nav-toggle) {
                display: none;
            }
            .site-header .nav-buttons,
            .site-header .nav-cta {
                display: none !important;
            }
            .site-header .nav-toggle {
                display: block !important;
            }
            .site-header .nav-links.active,
            .site-header nav.active,
            .site-header .nav-links.open {
                display: flex !important;
                flex-direction: column;
                justify-content: flex-start;
                align-items: stretch;
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background: #0A1F2D !important;
                padding: 16px 24px 28px;
                gap: 4px;
                border-top: 1px solid rgba(255,255,255,0.06);
                z-index: 1001;
            }
            .site-header .nav-links.active a,
            .site-header nav.active a,
            .site-header .nav-links.open a {
                font-size: 18px !important;
                font-weight: 600 !important;
                padding: 14px 8px;
                letter-spacing: 0.06em !important;
            }
        }
  `,
  jsonLd: [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      "name": "Free 5-Day AI Receptionist Challenge",
      "description": "A free 5-day challenge for Hawaii business owners to build a 24/7 AI phone agent using GoHighLevel in just 45-60 minutes per day.",
      "provider": {
        "@type": "Organization",
        "name": "808 AI Group",
        "url": "https://www.the808aigroup.com",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Maui",
          "addressRegion": "HI",
          "addressCountry": "US"
        }
      },
      "courseMode": "online",
      "educationalLevel": "beginner",
      "inLanguage": "en",
      "isAccessibleForFree": true,
      "hasCourseInstance": {
        "@type": "CourseInstance",
        "courseMode": "online",
        "duration": "P5D"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What is the 5-Day AI Receptionist Challenge?",
          "acceptedAnswer": { "@type": "Answer", "text": "It is a free, guided 5-day program where Hawaii business owners build a fully functional 24/7 AI phone agent using GoHighLevel. Each day requires only 45-60 minutes of focused work, and by Day 5 your AI Receptionist is live and answering real calls." }
        },
        {
          "@type": "Question",
          "name": "Do I need technical experience to complete the challenge?",
          "acceptedAnswer": { "@type": "Answer", "text": "No technical experience is required. The challenge is designed for regular Hawaii business owners. If you can use a smartphone, you can complete this challenge." }
        },
        {
          "@type": "Question",
          "name": "What platform does the challenge use?",
          "acceptedAnswer": { "@type": "Answer", "text": "The challenge is built on GoHighLevel (GHL). You will need a GoHighLevel account. The 808 AI Group can help you get set up before Day 1 begins." }
        },
        {
          "@type": "Question",
          "name": "Is the challenge really free?",
          "acceptedAnswer": { "@type": "Answer", "text": "Yes, the challenge itself is completely free. You will need a GoHighLevel account, but the 808 AI Group challenge content, coaching, and support are provided at no charge." }
        },
        {
          "@type": "Question",
          "name": "Will my AI Receptionist actually answer calls after the 5 days?",
          "acceptedAnswer": { "@type": "Answer", "text": "Yes. By the end of Day 5 your AI Receptionist will be live on a real phone number, trained on your business, connected to your booking calendar, and actively answering calls 24/7." }
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.the808aigroup.com" },
        { "@type": "ListItem", "position": 2, "name": "Challenge", "item": "https://www.the808aigroup.com/ai-receptionist-challenge" }
      ]
    }
  ],
  bodyHtml: `
    <!-- ===== HEADER / NAV ===== -->
    <header class="site-header">
      <div class="container">
        <nav class="nav-inner">
          <a href="/" class="logo-group">
            <div class="logo-box">808</div>
            <div class="logo-text">
              <strong>808 AI Group</strong>
              <small>Hawaii's AI Agency</small>
            </div>
          </a>
          <div class="nav-links" id="navLinks">
            <a href="/ai-receptionist">Services</a>
            <a href="/#process">Process</a>
            <a href="/ai-receptionist-challenge" class="active">Challenge</a>
            <a href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW">Contact</a>
          </div>
          <div class="nav-buttons">
            <a target="_top" href="/free-ai-answer-snapshot" class="btn-gold" style="font-size:11.5px; padding:10px 22px;">Claim ChatGPT Profile</a>
            <a href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW" class="btn-outline-gold">Book a Call</a>
          </div>
          <button class="nav-toggle" id="navToggle" aria-label="Toggle navigation">
            <span></span><span></span><span></span>
          </button>
        </nav>
      </div>
    </header>

    <!-- ===== BREADCRUMB ===== -->
    <div class="breadcrumb">
      <div class="container">
        <a href="/">Home</a>
        <span>/</span>
        <span class="current">5-Day AI Receptionist Challenge</span>
      </div>
    </div>

    <!-- ===== HERO ===== -->
    <section class="hero">
      <div class="container">
        <div class="hero-content">
          <span class="hero-badge">Free 5-Day Challenge — Hawaii Business Owners</span>
          <h1>Build Your <em>24/7 AI Phone Agent</em> in Just 5 Days</h1>
          <p class="hero-subtitle">45–60 Minutes a Day. No Tech Experience Required. Your AI Receptionist Goes Live on Day 5.</p>
          <p class="hero-body">Every day your business goes unanswered is a day a competitor picks up your customer. This free challenge walks you through building a fully functional AI Receptionist on GoHighLevel — step by step — so your phone is always answered, leads are always captured, and appointments are always booked. Even at 2am on a Sunday.</p>
          <div class="hero-meta">
            <div class="hero-meta-item"><span class="meta-icon">📅</span><span>5 Days</span></div>
            <div class="hero-meta-item"><span class="meta-icon">⏱</span><span>45–60 Min / Day</span></div>
            <div class="hero-meta-item"><span class="meta-icon">🛠</span><span>Built on GoHighLevel</span></div>
            <div class="hero-meta-item"><span class="meta-icon">🆓</span><span>100% Free</span></div>
          </div>
          <div class="hero-buttons">
            <a href="#register" class="btn-gold">Claim Your Free Spot →</a>
            <a href="#curriculum" class="btn-outline">See the 5-Day Curriculum</a>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== CREDENTIAL BAR ===== -->
    <div class="credential-bar">
      <div class="container">
        <div class="credential-grid">
          <div><div class="credential-number">50+</div><div class="credential-label">Hawaii Businesses Using AI</div></div>
          <div><div class="credential-number">5</div><div class="credential-label">Days to a Live AI Agent</div></div>
          <div><div class="credential-number">24/7</div><div class="credential-label">Call Coverage After Launch</div></div>
          <div><div class="credential-number">$0</div><div class="credential-label">Cost to Join the Challenge</div></div>
        </div>
      </div>
    </div>

    <!-- ===== OUTCOMES ===== -->
    <section class="outcomes-section">
      <div class="container">
        <span class="section-label">What You'll Have After 5 Days</span>
        <hr class="gold-line">
        <h2 class="section-heading">Your Business Will Never Miss <em>Another Call</em></h2>
        <p style="font-family: var(--font-sans); font-size: 17px; color: var(--white-60); max-width: 680px; margin: 0 auto; line-height: 1.8;">By the end of Day 5, you will have built something real — not just watched videos. Here is exactly what you will walk away with:</p>
        <div class="outcomes-grid">
          <div class="outcome-card">
            <span class="outcome-icon">📞</span>
            <div class="outcome-title">A Live AI Phone Number</div>
            <p class="outcome-body">A dedicated business phone number powered by your AI Receptionist, ready to answer calls 24 hours a day, 7 days a week — including holidays, after hours, and weekends.</p>
          </div>
          <div class="outcome-card">
            <span class="outcome-icon">🤖</span>
            <div class="outcome-title">A Trained AI Agent</div>
            <p class="outcome-body">An AI that knows your services, pricing, hours, FAQs, and how to handle common objections — trained specifically on your Hawaii business, not a generic template.</p>
          </div>
          <div class="outcome-card">
            <span class="outcome-icon">📅</span>
            <div class="outcome-title">Automatic Appointment Booking</div>
            <p class="outcome-body">Your AI connects directly to your calendar and books appointments automatically during the call — no back-and-forth, no missed opportunities, no manual scheduling.</p>
          </div>
          <div class="outcome-card">
            <span class="outcome-icon">🔗</span>
            <div class="outcome-title">CRM Integration</div>
            <p class="outcome-body">Every caller is automatically added to your GoHighLevel CRM with their name, phone number, and reason for calling — building your lead list on autopilot.</p>
          </div>
          <div class="outcome-card">
            <span class="outcome-icon">📊</span>
            <div class="outcome-title">Call Monitoring Dashboard</div>
            <p class="outcome-body">A live dashboard showing every call your AI handles — transcripts, outcomes, and follow-up tasks — so you always know what is happening with your leads.</p>
          </div>
          <div class="outcome-card">
            <span class="outcome-icon">🌺</span>
            <div class="outcome-title">A Competitive Advantage in Hawaii</div>
            <p class="outcome-body">Most Hawaii businesses still miss calls and lose leads. After this challenge, you will be the business in your market that always answers — and that is a powerful edge.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== CURRICULUM ===== -->
    <section class="curriculum-section" id="curriculum">
      <div class="container">
        <span class="section-label">The 5-Day Curriculum</span>
        <hr class="gold-line">
        <h2 class="section-heading">Every Day You Build. <em>Day 5 You Launch.</em></h2>
        <p style="font-family: var(--font-sans); font-size: 17px; color: var(--white-60); max-width: 680px; margin: 0 auto; line-height: 1.8;">No fluff. No filler. Each session is structured so you leave with something working — not just notes from a webinar.</p>
        <div class="days-list">
          <!-- DAY 1 -->
          <div class="day-item">
            <div class="day-number-col"><div class="day-label">Day</div><div class="day-num">01</div></div>
            <div class="day-content-col">
              <div class="day-theme">Foundation</div>
              <div class="day-title">Understanding AI Receptionists — and Getting Your GHL Account Ready</div>
              <div class="day-meta">⏱ 45–60 Minutes</div>
              <p class="day-body">Before you build anything, you need to understand what an AI Receptionist actually does — and what it does not do. On Day 1 we cut through the hype and show you exactly how modern AI phone agents work, why they are different from old-school phone trees, and why Hawaii businesses are adopting them faster than anywhere else in the country. Then we get your GoHighLevel account set up, configure your sub-account, and provision your AI phone number. By the end of today your foundation is in place and you are ready to build.</p>
              <div class="day-deliverables">
                <div class="day-deliverables-title">What You'll Complete Today</div>
                <ul>
                  <li>Understand how AI Receptionists work (and the 3 things they do better than humans)</li>
                  <li>GoHighLevel account created and sub-account configured</li>
                  <li>AI phone number provisioned and assigned to your business</li>
                  <li>Business profile set up in GHL (name, address, hours, timezone)</li>
                </ul>
              </div>
              <div class="day-homework">
                <div class="day-homework-label">Tonight's Homework</div>
                <p>Write down the 10 most common questions your business receives by phone. These become the foundation of your AI's training on Day 3. Do not skip this — it is the single most valuable thing you can do before Day 2.</p>
              </div>
            </div>
          </div>
          <!-- DAY 2 -->
          <div class="day-item">
            <div class="day-number-col"><div class="day-label">Day</div><div class="day-num">02</div></div>
            <div class="day-content-col">
              <div class="day-theme">Build</div>
              <div class="day-title">Creating Your AI Agent, Writing Your First Script, and Configuring Call Flows</div>
              <div class="day-meta">⏱ 50–60 Minutes</div>
              <p class="day-body">Today is where your AI Receptionist comes to life. We walk you through creating your AI agent inside GoHighLevel, choosing the right voice (warm and professional — not robotic), and writing your opening greeting script. You will configure your call flow: what happens when someone calls, how the AI introduces itself, what it asks, and how it routes different types of callers. We also set up your after-hours handling so the AI knows exactly what to say when you are closed. By the end of Day 2 you can call your new number and hear your AI answer.</p>
              <div class="day-deliverables">
                <div class="day-deliverables-title">What You'll Complete Today</div>
                <ul>
                  <li>AI agent created in GHL with your business name and voice selected</li>
                  <li>Opening greeting script written and recorded</li>
                  <li>Primary call flow configured (greet → qualify → route)</li>
                  <li>After-hours message and voicemail fallback set up</li>
                  <li>First live test call completed — you hear your AI answer</li>
                </ul>
              </div>
              <div class="day-homework">
                <div class="day-homework-label">Tonight's Homework</div>
                <p>Call your AI number 5 times with different scenarios — a new customer asking about pricing, an existing customer with a complaint, someone calling after hours. Note every place the AI sounds awkward or gives a wrong answer. Bring that list to Day 3.</p>
              </div>
            </div>
          </div>
          <!-- DAY 3 -->
          <div class="day-item">
            <div class="day-number-col"><div class="day-label">Day</div><div class="day-num">03</div></div>
            <div class="day-content-col">
              <div class="day-theme">Train</div>
              <div class="day-title">Teaching Your AI Your FAQs, Services, Pricing, and How to Handle Objections</div>
              <div class="day-meta">⏱ 55–65 Minutes</div>
              <p class="day-body">A generic AI is useless. A trained AI is a revenue machine. Day 3 is the most important session of the challenge — this is where you transform your AI from a basic answering service into a knowledgeable representative of your specific business. Using the 10 questions from your Day 1 homework, we build out your AI's knowledge base: your services, pricing ranges, service areas, team size, booking process, and the objections you hear most often. We also program your AI to handle the three most common difficult caller scenarios — the price shopper, the angry customer, and the caller who just wants to talk to a human.</p>
              <div class="day-deliverables">
                <div class="day-deliverables-title">What You'll Complete Today</div>
                <ul>
                  <li>Full FAQ knowledge base loaded into your AI (minimum 10 Q&amp;A pairs)</li>
                  <li>Services and pricing information configured</li>
                  <li>Service area and hours of operation programmed</li>
                  <li>Objection handling scripts for price, urgency, and "I need to talk to a human"</li>
                  <li>AI tested against all 10 FAQ scenarios — passing rate confirmed</li>
                </ul>
              </div>
              <div class="day-homework">
                <div class="day-homework-label">Tonight's Homework</div>
                <p>Have a friend or family member call your AI number without telling them what to say. Ask them to try to confuse it, ask weird questions, and push back on pricing. Report back what broke. We will fix everything on Day 4 before connecting your calendar.</p>
              </div>
            </div>
          </div>
          <!-- DAY 4 -->
          <div class="day-item">
            <div class="day-number-col"><div class="day-label">Day</div><div class="day-num">04</div></div>
            <div class="day-content-col">
              <div class="day-theme">Connect</div>
              <div class="day-title">Integrating Your Calendar, Booking System, and CRM So the AI Books Appointments Automatically</div>
              <div class="day-meta">⏱ 55–65 Minutes</div>
              <p class="day-body">An AI that can answer questions is good. An AI that books appointments while you sleep is a business asset. Day 4 connects your AI Receptionist to your calendar and CRM so it can do the one thing that matters most: convert callers into booked appointments without any human involvement. We integrate your GHL calendar, set your availability windows, configure the booking confirmation message, and connect the lead capture flow so every caller's information lands in your CRM automatically. We also set up SMS follow-up so callers who do not book immediately receive an automatic text within 5 minutes.</p>
              <div class="day-deliverables">
                <div class="day-deliverables-title">What You'll Complete Today</div>
                <ul>
                  <li>GHL calendar connected to your AI with real availability windows</li>
                  <li>Appointment booking flow tested end-to-end (call → book → confirmation)</li>
                  <li>Lead capture configured — name, phone, and reason for call saved to CRM</li>
                  <li>5-minute SMS follow-up automation activated for missed bookings</li>
                  <li>Any issues from Day 3 homework fixed and retested</li>
                </ul>
              </div>
              <div class="day-homework">
                <div class="day-homework-label">Tonight's Homework</div>
                <p>Book a real appointment through your AI — use your own phone, call your AI number, and let it walk you through the full booking experience as if you were a new customer. Confirm the appointment shows up in your GHL calendar. If it does, you are ready for launch day.</p>
              </div>
            </div>
          </div>
          <!-- DAY 5 -->
          <div class="day-item">
            <div class="day-number-col"><div class="day-label">Day</div><div class="day-num">05</div></div>
            <div class="day-content-col">
              <div class="day-theme">Launch</div>
              <div class="day-title">Going Live, Testing Your AI, and Setting Up Monitoring So You Never Miss a Lead</div>
              <div class="day-meta">⏱ 45–55 Minutes</div>
              <p class="day-body">This is the day everything becomes real. Day 5 is your launch day. We run a final pre-launch checklist across all five systems — greeting, FAQ, booking, CRM, and follow-up — and then we flip the switch. Your AI Receptionist goes live on your real business phone number. We also set up your monitoring dashboard so you can see every call your AI handles, read transcripts, and get notified of any calls that need your personal attention. By the end of today your business is running a 24/7 AI phone agent — and you built it yourself in 5 days.</p>
              <div class="day-deliverables">
                <div class="day-deliverables-title">What You'll Complete Today</div>
                <ul>
                  <li>Full pre-launch checklist completed across all 5 systems</li>
                  <li>AI Receptionist set live on your real business phone number</li>
                  <li>Call monitoring dashboard configured and active</li>
                  <li>Alert system set up for calls that need human follow-up</li>
                  <li>Weekly performance review process established</li>
                  <li>🎉 Your AI Receptionist is live and answering real calls</li>
                </ul>
              </div>
              <div class="day-homework">
                <div class="day-homework-label">After Launch</div>
                <p>Share your AI phone number with 5 people in your network and ask them to call it. Collect their honest feedback. Most graduates are shocked by how natural it sounds. After 30 days, review your call logs and count how many leads your AI captured that you would have missed before the challenge.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== OPT-IN / REGISTRATION ===== -->
    <section class="optin-section" id="register">
      <div class="container">
        <span class="section-label">Reserve Your Spot</span>
        <hr class="gold-line">
        <h2 class="section-heading">Join the Free <em>5-Day Challenge</em></h2>
        <p style="font-family: var(--font-sans); font-size: 17px; color: var(--white-60); max-width: 600px; margin: 0 auto; line-height: 1.8;">Spots are limited to keep the challenge intimate and ensure every participant gets support. Enter your details below and book your onboarding call to get started.</p>
        <div class="optin-box">
          <form class="optin-form" id="challengeForm">
            <div class="form-row">
              <div class="form-field">
                <label for="fname">First Name *</label>
                <input type="text" id="fname" name="fname" placeholder="Kai" required>
              </div>
              <div class="form-field">
                <label for="lname">Last Name *</label>
                <input type="text" id="lname" name="lname" placeholder="Nakamura" required>
              </div>
            </div>
            <div class="form-field">
              <label for="email">Email Address *</label>
              <input type="email" id="email" name="email" placeholder="kai@yourbusiness.com" required>
            </div>
            <div class="form-field">
              <label for="phone">Phone Number *</label>
              <input type="tel" id="phone" name="phone" placeholder="(808) 555-0100" required>
            </div>
            <div class="form-field">
              <label for="business">Business Name *</label>
              <input type="text" id="business" name="business" placeholder="Your Hawaii Business" required>
            </div>
            <div class="form-field">
              <label for="industry">Business Type</label>
              <select id="industry" name="industry">
                <option value="" disabled selected>Select your industry</option>
                <option value="restaurant">Restaurant / Food &amp; Beverage</option>
                <option value="contractor">Contractor / Home Services</option>
                <option value="real-estate">Real Estate</option>
                <option value="law">Law Firm / Legal Services</option>
                <option value="medical">Medical / Dental / Health</option>
                <option value="tourism">Tourism / Activities</option>
                <option value="retail">Retail / Shop</option>
                <option value="salon">Salon / Spa / Beauty</option>
                <option value="other">Other</option>
              </select>
            </div>
            <p class="form-disclaimer">By submitting this form you agree to receive communications from 808 AI Group regarding the 5-Day AI Receptionist Challenge. We respect your privacy and will never sell your information.</p>
            <button type="submit" class="btn-gold" style="width: 100%; font-size: 13px; padding: 16px 32px;">Reserve My Free Spot →</button>
          </form>
          <div class="optin-divider"><hr><span>Or Book Directly</span><hr></div>
          <a href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW" class="btn-outline-gold" style="width: 100%; text-align: center; display: block; padding: 16px 32px;">Book a Call</a>
        </div>
      </div>
    </section>

    <!-- ===== TESTIMONIALS ===== -->
    <section class="testimonials">
      <div class="container">
        <span class="section-label">What Hawaii Business Owners Are Saying</span>
        <hr class="gold-line">
        <h2 class="section-heading">Real Results from <em>Real Hawaii Businesses</em></h2>
        <div class="testimonial-grid">
          <div class="testimonial-card">
            <div class="testimonial-stars">★★★★★</div>
            <p class="testimonial-quote">"I was skeptical that I could build this myself in 5 days. By Day 3 my AI was already answering test calls better than I expected. By Day 5 it was live and booking real appointments. I have not missed a lead since."</p>
            <div class="testimonial-author">Maria K.</div>
            <div class="testimonial-role">Restaurant Owner, Maui</div>
          </div>
          <div class="testimonial-card">
            <div class="testimonial-stars">★★★★★</div>
            <p class="testimonial-quote">"As a contractor I am always on job sites and miss calls constantly. The 5-Day Challenge gave me an AI that handles every call while I work. It booked 3 new jobs in the first week after launch."</p>
            <div class="testimonial-author">Jason T.</div>
            <div class="testimonial-role">General Contractor, Oahu</div>
          </div>
          <div class="testimonial-card">
            <div class="testimonial-stars">★★★★★</div>
            <p class="testimonial-quote">"The step-by-step format made it easy even for someone who is not technical. The 808 AI Group team was available every day to answer questions. I now have an AI Receptionist that works harder than any employee I have ever hired."</p>
            <div class="testimonial-author">Leilani H.</div>
            <div class="testimonial-role">Real Estate Agent, Big Island</div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== FAQ ===== -->
    <section class="faq-section">
      <div class="container">
        <span class="section-label">Common Questions</span>
        <hr class="gold-line">
        <h2 class="section-heading">Everything You Need to Know <em>Before You Start</em></h2>
        <div class="faq-list" id="challengeFaqList">
          <div class="faq-item">
            <button class="faq-question"><span>What is the 5-Day AI Receptionist Challenge?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">It is a free, guided 5-day program where Hawaii business owners build a fully functional 24/7 AI phone agent using GoHighLevel. Each day requires only 45-60 minutes of focused work, and by Day 5 your AI Receptionist is live and answering real calls — not just a demo.</div>
          </div>
          <div class="faq-item">
            <button class="faq-question"><span>Do I need technical experience to complete the challenge?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">No technical experience is required. The challenge is designed for regular Hawaii business owners — restaurant owners, contractors, real estate agents, attorneys, and more. If you can use a smartphone, you can complete this challenge.</div>
          </div>
          <div class="faq-item">
            <button class="faq-question"><span>What platform does the challenge use?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">The challenge is built on GoHighLevel (GHL). You will need a GoHighLevel account. If you do not have one, the 808 AI Group can help you get set up before Day 1 begins — just mention it when you book your onboarding call.</div>
          </div>
          <div class="faq-item">
            <button class="faq-question"><span>How much time does each day require?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">Each day requires 45 to 60 minutes of focused work. The sessions are structured so you make real, tangible progress every single day — not just watching videos. By the end of each session you will have a working piece of your AI Receptionist built and tested.</div>
          </div>
          <div class="faq-item">
            <button class="faq-question"><span>Will my AI Receptionist actually answer calls after the 5 days?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">Yes. Day 5 is your launch day. By the end of the challenge your AI Receptionist will be live on a real phone number, trained on your business FAQs and services, connected to your booking calendar, and actively answering calls 24/7.</div>
          </div>
          <div class="faq-item">
            <button class="faq-question"><span>Is the challenge really free?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">Yes, the challenge itself is completely free. You will need a GoHighLevel account (which has its own subscription cost), but the 808 AI Group challenge content, coaching, and support are provided at no charge.</div>
          </div>
          <div class="faq-item">
            <button class="faq-question"><span>What kind of businesses is this challenge designed for?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">The challenge is designed for any Hawaii local business that receives phone calls — restaurants, law firms, contractors, real estate agencies, medical and dental offices, salons, tour companies, retail shops, and more.</div>
          </div>
          <div class="faq-item">
            <button class="faq-question"><span>What happens after I complete the 5-Day Challenge?</span><span class="faq-icon">+</span></button>
            <div class="faq-answer">After completing the challenge you will have a live, working AI Receptionist for your business. The 808 AI Group offers ongoing support, advanced AI automation services, and done-for-you upgrades if you want to scale further — but there is absolutely no obligation.</div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== FINAL CTA ===== -->
    <section class="final-cta">
      <div class="container">
        <span class="section-label">Ready to Build?</span>
        <hr class="gold-line">
        <h2 class="section-heading">Your AI Receptionist Is <em>5 Days Away</em></h2>
        <p class="final-cta-body">Every day you wait is another day of missed calls, lost leads, and revenue going to a competitor who picks up the phone. Join the free 5-Day AI Receptionist Challenge and build your 24/7 AI phone agent this week.</p>
        <div class="final-cta-buttons">
          <a href="#register" class="btn-gold">Claim Your Free Spot →</a>
          <a href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW" class="btn-outline">Book a Call</a>
        </div>
        <p class="final-cta-phone">Questions? Call us directly: <a href="tel:+18084906238">+1 (808) 490-6238</a></p>
      </div>
    </section>

    <!-- ===== FOOTER ===== -->
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a href="/" class="logo-group">
              <div class="logo-box">808</div>
              <div class="logo-text"><strong>808 AI Group</strong><small>Hawaii's AI Agency</small></div>
            </a>
            <p>Helping 1,000 Hawaii business owners implement AI in a way that actually makes sense for their business. Based in Maui, serving all of Hawaii.</p>
            <div class="footer-brand-buttons">
              <a target="_top" href="/free-ai-answer-snapshot" class="btn-gold" style="font-size:11px; padding:11px 24px;">Claim Your ChatGPT Business Profile</a>
              <a href="https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW" class="btn-outline-gold">Book a Call</a>
            </div>
          </div>
          <div>
            <div class="footer-col-title">Our Services</div>
            <ul class="footer-links">
              <li><a href="/ai-receptionist">AI Receptionist</a></li>
              <li><a href="/funnel-website-design">Funnel &amp; Website Design</a></li>
              <li><a href="/ai-automation">AI Automation</a></li>
              <li><a href="/lead-generation">Lead Generation Systems</a></li>
              <li><a href="/geo-ai-ranking">GEO / AI Search Ranking</a></li>
              <li><a href="/seo-local-search">SEO &amp; Local Search</a></li>
              <li><a href="/ai-receptionist-challenge">Free 5-Day Challenge</a></li>
              <li><a href="/hawaii-ai-faq">FAQ</a></li>
            </ul>
          </div>
          <div>
            <div class="footer-col-title">Contact</div>
            <div class="footer-contact-item"><span class="icon">&#128205;</span><span>Maui, Hawaii</span></div>
            <div class="footer-contact-item"><span class="icon">&#128222;</span><a href="tel:+18084906238">+1 (808) 490-6238</a></div>
            <div style="margin-top: 24px;">
              <div class="footer-col-title">AI Demo</div>
              <div class="footer-contact-item"><span class="icon">&#129302;</span><a href="tel:+18084906238">+1 (808) 490-6238</a></div>
              <p style="font-size: 12px; color: var(--white-50); margin-top: 4px;">Call to hear our AI Receptionist live</p>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <p>&copy; 2026 808 AI Group. All rights reserved. | <a href="/ai-receptionist" style="color: var(--gold); text-decoration: none;">Services</a> | <a href="/ai-automation" style="color: var(--gold); text-decoration: none;">AI Automation</a> | <a target="_top" href="/free-ai-answer-snapshot" style="color: var(--gold); text-decoration: none;">Claim Your ChatGPT Business Profile</a> | <a href="/hawaii-ai-faq" style="color: var(--gold); text-decoration: none;">FAQ</a></p>
          <span class="last-updated">Last Updated: March 2026</span>
        </div>
      </div>
    </footer>

    <script>
      // FAQ accordion for challenge page
      (function() {
        var faqList = document.getElementById('challengeFaqList');
        if (!faqList) return;
        faqList.querySelectorAll('.faq-question').forEach(function(btn) {
          btn.addEventListener('click', function() {
            var answer = btn.nextElementSibling;
            var isOpen = answer.classList.contains('open');
            faqList.querySelectorAll('.faq-answer').forEach(function(a) { a.classList.remove('open'); });
            faqList.querySelectorAll('.faq-question').forEach(function(q) { q.classList.remove('open'); });
            if (!isOpen) { answer.classList.add('open'); btn.classList.add('open'); }
          });
        });
        // Form submit
        var form = document.getElementById('challengeForm');
        if (form) {
          form.addEventListener('submit', function(e) {
            e.preventDefault();
            window.location.href = "https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW";
          });
        }
      })();
    </script>
  `,
};
