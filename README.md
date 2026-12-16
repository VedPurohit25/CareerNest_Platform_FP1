# CareerNest — Job Portal & Application Management Platform

## Project Introduction

**CareerNest** (`CareerNest_Platform_FP1`) is a full-stack job portal and application management web application designed to connect job seekers and employers through a responsive single-page interface and a RESTful backend service.

The platform pairs a **React + Vite** frontend hosted on **Netlify** with a **Java Spring Boot** backend running on an **AWS EC2 (Ubuntu)** instance behind an **Nginx** reverse proxy, using **MongoDB Atlas** for persistent cloud data storage and **GitHub Actions** for CI/CD automation.

---

## Project Summary

CareerNest provides end-to-end workflows for user onboarding, authentication, role-based access, job discovery, profile management, and application tracking:

* **Authentication & Security:** Email/OTP and credential-based authentication backed by Spring Security and JWT access/refresh token flows, with role-based authorization for **Job Seekers** and **Employers**.
* **Job & Application Workflows:** Endpoints and UI views supporting job listings, candidate/employer profiles, job applications, user settings, and support queries.
* **Cloud & Reverse-Proxy Architecture:** Frontend deployed as a static SPA on Netlify with routing/proxy rules (`_redirects`), and backend managed as a `systemd` service (`careernest-backend`) on EC2 behind Nginx.
* **API Documentation:** OpenAPI / Swagger endpoints exposed by the backend for inspecting and testing API contracts.

---

## What Work Was Done in This Project

Key engineering, integration, and deployment milestones completed across the platform include:

* **Full-Stack Backend & Frontend Implementation:** Built the React + Vite frontend and Spring Boot REST API (`com.careernestVRP.backend`) covering authentication (`AuthController`), jobs (`JobController`), applications (`ApplicationController`), job seeker/employer profiles (`ProfileController`, `EmployerProfileController`), user settings (`UserSettingsController`), and support queries (`SupportQueryController`), persisted in MongoDB Atlas.
* **CI/CD Pipelines:** Configured GitHub Actions workflows (`backend-ci.yml` and `frontend-ci.yml`) alongside Git version control (`VedPurohit25/CareerNest_Platform_FP1`).
* **AWS EC2, `systemd`, and Nginx Deployment:** Provisioned and configured the Spring Boot backend on an AWS EC2 Ubuntu instance as a `systemd` service (`careernest-backend`), verified health/API docs endpoints, and placed Nginx in front of the application server.
* **Netlify Frontend Routing:** Configured Netlify deployment with `frontend/public/_redirects` so SPA client routes resolve to `index.html` and `/api/*` requests route properly without broken deep links.
* **Wildcard CORS Fix for Netlify & Deploy Previews:** Resolved cross-origin preflight (`OPTIONS` / `403`) issues caused by dynamic Netlify deploy-preview subdomains (`https://*.netlify.app`). Because Spring's `allowedOrigins` does not match wildcard origin patterns the way `allowedOriginPatterns` does, `CorsConfig` was updated to separate exact origins (`setAllowedOrigins`) from wildcard patterns (`setAllowedOriginPatterns`), normalize trailing slashes, allow required headers/methods with credentials, rebuild the Maven JAR (`./mvnw clean package -DskipTests`), and restart `careernest-backend`.
* **Repository Synchronization:** Reconciled local EC2 changes with `origin/main` via `git pull --rebase` and pushed verified updates to GitHub.

---


## Project Structure

``` text 
CareerNest_Platform_FP1/
├── .github/
│   └── workflows/               # GitHub Actions CI/CD (backend-ci.yml, frontend-ci.yml)
├── backend/
│   └── backend/
│       ├── mvnw / mvnw.cmd
│       ├── pom.xml
│       └── src/
│           └── main/
│               ├── java/com/careernestVRP/backend/
│               │   ├── controller/     # Auth, Job, Application, Profile, Settings, Support controllers
│               │   ├── security/       # Spring Security, JWT, and CorsConfig
│               │   └── ...             # Services, repositories, models, DTOs, config
│               └── resources/
│                   └── application.yaml
├── frontend/
│   ├── public/
│   │   └── _redirects            # Netlify SPA fallback and /api/* routing rules
│   ├── src/                      # React components, pages, services, routing
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
---
``` 
## Deployment Links
Frontend (Netlify): https://careernest-platform-fp1.netlify.app

Backend API (AWS EC2 via Nginx): http://13.235.94.74/api (replace 13.235.94.74 with <EC2_PUBLIC_IP> if your instance IP changes)

GitHub Repository: https://github.com/VedPurohit25/CareerNest_Platform_FP1

## API Documentation, Architecture & Diagram

Architecture Overview
1. Client Layer (Browser + Netlify): Users access the React + Vite SPA over HTTPS on https://careernest-platform-fp1.netlify.app. Netlify serves static assets, handles SPA route fallbacks via _redirects, and forwards /api/* traffic to the backend.

2. Edge / Reverse Proxy Layer (Nginx on EC2): Listens on port 80 (or configured TLS/HTTP ports) on the EC2 Ubuntu instance and reverse-proxies requests to the Spring Boot application running on localhost:8080.

3. Application Layer (Spring Boot on EC2): Managed by systemd (careernest-backend), enforcing Spring Security filters, JWT validation, and wildcard-aware CORS rules (CorsConfig), while routing requests to REST controllers.

4. Data Layer (MongoDB Atlas): Stores users, profiles, jobs, applications, settings, and support records in a managed MongoDB cluster.
---
``` text
   +-----------------------------------------------------------------------+
|                         Client Browser                                |
+-----------------------------------------------------------------------+
             |                                             ^
             | HTTPS (SPA & /api/*)                          | JSON / HTTP
             v                                             |
+---------------------------------+      +--------------------------------+
|     Netlify (React + Vite)      | ---> |   Nginx Reverse Proxy (EC2)    |
|  careernest-platform-fp1.       |      |   Port 80 -> localhost:8080    |
|  netlify.app (+ _redirects)     |      +--------------------------------+
+---------------------------------+                    |
                                                       | HTTP
                                                       v
                                     +-----------------------------------+
                                     |  Spring Boot Backend (systemd)    |
                                     |  careernest-backend.service       |
                                     |  Security + JWT + CorsConfig      |
                                     +-----------------------------------+
                                                       |
                                                       | TLS / MongoDB URI
                                                       v
                                     +-----------------------------------+
                                     |         MongoDB Atlas             |
                                     |  (Users, Jobs, Applications, etc) |
                                     +-----------------------------------+
``` 
## API Documentation Links
1. OpenAPI JSON Specification: http://13.235.94.74/v3/api-docs (or http://13.235.94.74/api/v3/api-docs depending on  Nginx/context-path mapping)

2. Swagger UI (if enabled in your build): http://13.235.94.74/swagger-ui.html or http://13.235.94.74/swagger-ui/index.html
## System Design Overview
* **Stateless Token-Based Authentication:** Uses JSON Web Tokens (JWT) so API requests carry bearer credentials rather than relying on server-side HTTP session state, simplifying horizontal scaling and cross-origin requests.

* **Decoupled Frontend & Backend:** Separating the static React/Vite SPA on Netlify from the stateful/compute API tier on EC2 allows independent builds, caching, and deployments.

* **Reverse Proxy Isolation:** Nginx sits in front of the JVM process on EC2 to handle external HTTP traffic, buffering, and forwarding to the internal Spring Boot port (8080), while systemd monitors process lifecycle and automatic restarts.

* **Externalized Configuration:** Environment-specific values (such as MongoDB Atlas connection URI, JWT secrets, OTP/SMS/mail keys, and APP_CORS_ALLOWED_ORIGINS) are injected via environment variables/configuration rather than hardcoded into source files.

## System Design Patterns Used
* **Layered (N-Tier) Architecture:** Separates web/controller entry points (controller), business logic (service), data access (repository), and persistence models (model/entity & DTOs).

* **Filter Chain & Security Interceptor Pattern:** Spring Security's filter chain intercepts incoming requests for CORS handling and JWT authentication/authorization before reaching protected controller endpoints.

* **Repository Pattern:** Spring Data repositories abstract MongoDB Atlas CRUD and query operations behind clean interfaces.

* **DTO (Data Transfer Object) Pattern:** Separates external API request/response payloads from internal domain/database documents to control exposed fields and validation.

* **Reverse Proxy & API Gateway-Style Routing:** Nginx (and Netlify _redirects for frontend /api/* paths) centralizes entry routing and hides internal application ports.

## Testing the API in Postman
1. Import OpenAPI Spec or Create a Collection
Option A (Import OpenAPI): Open Postman → Import → paste http://13.235.94.74/v3/api-docs (or download the JSON first and import the file) to auto-generate requests.

Option B (Manual Collection): Create a new Postman collection named CareerNest API and define collection variables:

baseUrl: http://13.235.94.74 (or http://localhost:8080 when testing locally)

token: (leave blank initially; populate after login)

2. Test CORS Preflight (OPTIONS)
Create an OPTIONS request to {{baseUrl}}/api/auth/send-email-otp.

Add headers:

Origin: https://careernest-platform-fp1.netlify.app (or a deploy-preview URL like https://6b215cc73b7e2d0740a06773--careernest-platform-fp1.netlify.app)

Access-Control-Request-Method: POST

Access-Control-Request-Headers: Content-Type,Authorization

Send the request and verify a 200 status with Access-Control-Allow-Origin and Access-Control-Allow-Credentials: true in the response headers.

3. Test Authentication & Protected Endpoints
Register / Send OTP / Login: Send a POST request to {{baseUrl}}/api/auth/... (check your AuthController mappings in Swagger/OpenAPI for exact paths and JSON body fields).

Save JWT Token: Copy the access token from the login response and set it as the token variable in your Postman collection.

Authorize Subsequent Requests: On protected requests (such as profile, job creation/management, or applications), set Authorization → Type: Bearer Token and enter {{token}}.

Verify Error Handling: Test an unauthorized request without {{token}} to confirm protected routes reject unauthenticated access (401/403) as expected.

## Local Development Setup
* **Backend (Spring Boot)**
Bash
cd backend/backend
./mvnw spring-boot:run
* **Frontend (React + Vite)**
Bash
cd frontend
npm install
npm run dev
