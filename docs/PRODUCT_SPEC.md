# Postora — Product Specification

## 1. Vision & Overview

**Postora** is a professional Telegram-first content creation, formatting, and reconstruction platform. It equips content creators, channel administrators, and community managers with high-efficiency publishing tools directly within Telegram, accompanied by a web-based operational administration console.

---

## 2. Target Personas

1. **Telegram Channel Administrators**: Manage high-volume news, educational, or entertainment channels; need consistent typography, rapid forwarded-message cleaning, and inline call-to-action buttons.
2. **Community Managers & Marketers**: Require branded banners, structured tabular summaries, and scheduling-ready templates.
3. **Platform Administrators**: Supervise system utilization, manage plan pricing and user subscriptions, and maintain global formatting blueprints.

---

## 3. Core Functional Capabilities

### 3.1 Forwarded Message Cleaning & Reconstruction

- Strip forwarded headers, sender attribution tags, and sponsor watermarks from user-forwarded content.
- Clean markdown and HTML formatting while preserving links, media attachments, and text entity styling.
- Respect Telegram's `has_protected_content` restriction by refusing to process copyrighted or forward-locked media.

### 3.2 Advanced Post Formatting & Table Generation

- Structured text formatting conforming to Telegram HTML and MarkdownV2 specifications.
- Monospace and unicode text-table generators formatted for optimal rendering on mobile screens.
- Vector/raster graphical tables generated via SVG and Sharp for complex data visualizations.

### 3.3 Reusable Post Templates & Inline Keyboard Builder

- System-wide blueprints for standard post types (e.g., Breaking News, Product Release, Daily Digest).
- User-customized templates with dynamic variable interpolation (`{{title}}`, `{{author}}`, `{{date}}`).
- Visual and command-based inline keyboard builders supporting URLs, callback queries, and web apps.

### 3.4 Graphic Post Generation

- On-the-fly rendering of social media quote cards and banner images using Sharp and SVG templates.
- Full typography support for Persian RTL (Vazirmatn) and English LTR (Inter).

### 3.5 Subscriptions & Monetization

- **Free Tier**: Daily quota of cleaned messages, standard templates, standard typography.
- **Premium Tier**: Unlimited message reconstruction, custom graphical post generation, watermark removal, priority processing.
- Payment gateway integration supporting localized (e.g., ZarinPal) and international/crypto methods (e.g., Telegram Stars, TON).

### 3.6 Web Administration Console

- Minimalist, responsive management interface built with Next.js App Router and Tailwind CSS.
- First-class bilingual Persian RTL and English LTR support.
- User status controls, subscription overrides, global template editor, and immutable audit logs.

### 3.7 AI-Powered Content Transformation (Future Phase)

- Summarization, tone adjustments (formal, casual, promotional), and Persian/English auto-translation.
