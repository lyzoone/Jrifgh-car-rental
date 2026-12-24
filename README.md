JRIFGH — Morocco Car Rental Platform

Drive Morocco with Confidence.

JRIFGH is a car rental platform designed to help customers discover vehicles and manage rental reservations in Morocco.

The project combines full-stack application development with AWS cloud infrastructure, CI/CD automation, and security-focused architecture.

⸻

Project Overview

JRIFGH is designed for tourists visiting Morocco, Moroccan residents, Moroccans living abroad, and business travelers.

Main Features

* Browse the available vehicle fleet.
* Search using pickup and return locations.
* Select rental dates and times.
* Create and manage reservations.
* Customer authentication and accounts.
* Administrative dashboard.
* Multilingual website experience.

⸻

Technology Stack

Area	Technologies
Frontend	Next.js, React, TypeScript
Styling	Tailwind CSS
Backend	Python, FastAPI
Database	PostgreSQL
Containers	Docker
Cloud Infrastructure	Amazon Web Services (AWS)
CI/CD	GitHub Actions
Version Control	Git and GitHub

⸻

AWS Cloud Architecture

The production infrastructure uses AWS services to host the frontend, backend API, database, and deployment pipeline.

Architecture Diagram

flowchart TB
    User[Website Visitors]
    subgraph Frontend
        Amplify[AWS Amplify<br/>Next.js Frontend]
    end
    subgraph AWS["AWS Production Infrastructure"]
        ALB[Application Load Balancer<br/>HTTPS]
        ECS[ECS Fargate<br/>FastAPI Backend]
        RDS[(Amazon RDS<br/>PostgreSQL)]
        S3[Amazon S3<br/>Vehicle Images]
        SM[AWS Secrets Manager]
        ECR[Amazon ECR<br/>Backend Container Image]
    end
    subgraph CICD["CI/CD"]
        GitHub[GitHub Repository]
        Actions[GitHub Actions]
        OIDC[GitHub OIDC / AWS STS]
    end
    User --> Amplify
    User --> ALB
    ALB --> ECS
    ECS --> RDS
    ECS --> S3
    SM --> ECS
    GitHub --> Actions
    Actions --> OIDC
    OIDC --> ECR
    Actions --> ECS
    ECR --> ECS

AWS Services

AWS Service	Purpose
AWS Amplify	Hosts the frontend application.
Amazon ECS Fargate	Runs the backend API in containers.
Amazon ECR	Stores backend Docker images.
Amazon RDS	Hosts the PostgreSQL database.
Application Load Balancer	Routes HTTPS API traffic to the backend.
AWS Secrets Manager	Stores sensitive application configuration.
AWS IAM	Controls access between AWS services and deployment workflows.
Amazon S3	Supports vehicle image storage.

⸻

Security Architecture

Security is an important part of the JRIFGH project.

Implemented security mechanisms include:

* GitHub Actions authentication with AWS through OpenID Connect (OIDC).
* Temporary AWS credentials through AWS STS.
* IAM roles and permission policies for controlled access.
* AWS Secrets Manager for sensitive configuration.
* Private Amazon RDS database deployment.
* HTTPS access through the application load balancer.
* Backend authentication and authorization controls.
* Security headers and request protection mechanisms.

The security documentation explains the architecture and the controls in greater detail.

### Automated DevSecOps Security Scanning

JRIFGH integrates four automated tools into GitHub Actions:

| Tool | Purpose | Workflow |
|---|---|---|
| **npm audit** | Checks frontend npm dependencies for known vulnerabilities. | `.github/workflows/frontend-build-check.yml` |
| **pip-audit** | Checks Python backend dependencies for known vulnerabilities. | `.github/workflows/validate-vehicle-save.yml` |
| **CodeQL** | Performs static code analysis to identify potential security vulnerabilities. | `.github/workflows/codeql-analysis.yml` |
| **Trivy** | Scans the backend Docker image for operating-system and library vulnerabilities. HIGH and CRITICAL findings fail the workflow. | `.github/workflows/push-backend-to-ecr.yml` |

These checks complement the AWS and application security controls described above. Their implementation and pipeline integration are documented in [CI/CD Security](docs/CI-CD-SECURITY.md) and [Security Architecture](docs/SECURITY-ARCHITECTURE.md).

⸻

Security Documentation

The following documents describe the project’s security design and implementation.

Document	Description
Security Architecture	Overall AWS security architecture and services.
IAM and OIDC	IAM roles, policies, permissions, and GitHub OIDC authentication.
Network Security	AWS network architecture and database isolation.
Secrets Management	Protection and retrieval of application secrets.
CI/CD Security	GitHub Actions deployment pipeline and security controls.
Security Policy	Responsible vulnerability reporting instructions.
AWS Pause and Restart Guide	Checklist for safely pausing AWS hosting and rebuilding the environment later.

⸻

CI/CD and Deployment

GitHub Actions automates important development and deployment tasks.

The backend deployment workflow:

1. Authenticates with AWS using GitHub OIDC.
2. Builds the backend Docker image.
3. Pushes the image to Amazon ECR.
4. Runs database migrations.
5. Updates the Amazon ECS service.
6. Checks deployment health.

⸻

Project Status

The production cloud infrastructure and application deployment have been established.

The public website is currently in Coming Soon mode while the project continues through its final preparation and portfolio documentation.

⸻

Project Goals

JRIFGH is both a real-world car rental platform and a practical cloud engineering project.

Its goals include:

* Building a reliable full-stack application.
* Deploying production infrastructure on AWS.
* Applying cloud security and IAM best practices.
* Implementing secure CI/CD automation.
* Developing practical Cloud Security and DevSecOps skills.

⸻

Repository: lyzoone/Jrifgh-car-rental