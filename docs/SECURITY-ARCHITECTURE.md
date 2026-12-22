JRIFGH – AWS Security Architecture

1. Project Overview

JRIFGH is a Morocco-based car rental platform built with a modern web application architecture and deployed using Amazon Web Services (AWS).

The project demonstrates practical experience with:

* AWS cloud infrastructure.
* Identity and Access Management (IAM).
* OpenID Connect (OIDC) federation.
* Secure CI/CD deployment.
* Containerized application deployment.
* Secrets management.
* Network security.
* Access control and least-privilege principles.

The objective is to build and operate a secure, reliable cloud environment while applying practical cloud security concepts.

⸻

2. AWS Architecture

The production environment uses the following AWS services:

AWS Service	Purpose
AWS Amplify	Hosts the frontend application.
Amazon ECS Fargate	Runs the FastAPI backend containers.
Amazon ECR	Stores backend Docker images.
Amazon RDS	Hosts the PostgreSQL database.
Application Load Balancer (ALB)	Routes external traffic to the backend.
AWS Secrets Manager	Stores sensitive application configuration.
AWS IAM	Controls access between users, applications, and AWS services.
Amazon S3	Stores vehicle images.

Application Domains

* Frontend: www.jrifghcar.com
* Backend API: api.jrifghcar.com

The frontend and backend are deployed separately.

⸻

3. Application Architecture

3.1 Frontend

* Built with Next.js and React.
* Hosted on AWS Amplify.
* Connected to the GitHub repository.
* Uses HTTPS through its custom domain.

3.2 Backend

* Built with Python and FastAPI.
* Containerized using Docker.
* Stored in Amazon ECR.
* Runs on Amazon ECS Fargate.
* Receives external traffic through the Application Load Balancer.

3.3 Database

* Uses PostgreSQL on Amazon RDS.
* Database is deployed in a private network environment.
* Database connection credentials are stored in AWS Secrets Manager.
* ECS retrieves the configured database secret through its task execution role and task definition.

3.4 Storage

Amazon S3 stores vehicle images used by the application.

The backend accesses approved S3 resources through its dedicated IAM task role.

⸻

4. Identity and Access Management (IAM)

IAM controls which identities can access AWS resources and which actions they can perform.

JRIFGH uses three important IAM roles.

4.1 JRIFGH-GitHub-Actions-Role

Purpose: Allows GitHub Actions to authenticate to AWS and perform backend deployment operations.

Authentication method: GitHub OpenID Connect (OIDC).

The role uses a trust policy that:

* Trusts GitHub’s OIDC identity provider.
* Allows the sts:AssumeRoleWithWebIdentity action.
* Checks the token audience (sts.amazonaws.com).
* Restricts the repository and branch identity to the JRIFGH repository on main.

This avoids relying on long-lived AWS access keys stored in GitHub.

Attached IAM policies

Policy	Purpose and permissions
JRIFGH-ECR-Push-Backend	Allows authentication to Amazon ECR and uploading Docker images to the JRIFGH backend repository.
JRIFGH-ECS-Deployment	Allows describing ECS services and task definitions, registering new task definitions, and updating the ECS service.
JRIFGH-ECS-PassRole	Allows passing IAM roles to ECS tasks through iam:PassRole.
JRIFGH-Database-Migration	Allows running ECS migration tasks and inspecting their status.
JRIFGH-LoadBalancer-Diagnostics-ReadOnly	Allows read-only inspection of load balancers, listeners, target groups, and target health.

4.2 JRIFGH-ECS-Backend-Role

Purpose: Provides AWS permissions to the JRIFGH FastAPI application running on ECS Fargate.

This is the application task role. It represents the backend application when it accesses AWS resources.

Attached IAM policies

Policy	Purpose
JRIFGH-ECS-Exec-Permissions	Provides the application role with additional permissions defined for JRIFGH.
JRIFGH-Vehicle-Images-Access	Controls the application’s access to vehicle images stored in Amazon S3.

These are customer-created inline policies.

4.3 ecsTaskExecutionRole

Purpose: Allows Amazon ECS to perform the operations required to start and run the backend container.

This is the ECS task execution role, which is separate from the application task role.

Attached IAM policies

Policy	Purpose
AmazonECSTaskExecutionRolePolicy	AWS-managed policy providing standard ECS task execution permissions, including ECR image retrieval and CloudWatch Logs permissions.
JRIFGH-Read-Database-URL	Provides permission to retrieve the configured database connection secret from AWS Secrets Manager.
JRIFGH-Read-JWT-Secret	Provides permission to retrieve the configured JWT secret from AWS Secrets Manager.

⸻

5. Important IAM Permissions

The following permissions are particularly important to the JRIFGH deployment architecture.

Permission	Explanation
ecr:GetAuthorizationToken	Obtains an authentication token for Amazon ECR.
ecr:PutImage	Publishes a Docker image to an ECR repository.
ecs:RegisterTaskDefinition	Registers a new ECS task definition.
ecs:UpdateService	Updates the ECS service to deploy a new task definition.
ecs:RunTask	Starts an ECS task, including database migration tasks.
ecs:DescribeTasks	Retrieves ECS task status and execution information.
iam:PassRole	Allows an IAM role to be passed to an AWS service, subject to its policy conditions.
sts:AssumeRoleWithWebIdentity	Allows an identity to assume an IAM role using a federated OIDC token.

Understanding IAM Policy Elements

* Effect: Specifies whether an action is allowed or denied.
* Action: Identifies the AWS operation permitted or denied.
* Resource: Identifies the AWS resource to which the permission applies.
* Condition: Adds requirements that must be met before a permission is granted.
* Wildcard (*): Represents all applicable resources or values in a policy statement.

Least Privilege

Least privilege means granting an identity only the permissions necessary to perform its intended tasks.

JRIFGH uses separate IAM roles and policies for deployment, application access, and container execution.

The IAM review also identified opportunities to improve resource-level restrictions, particularly for iam:PassRole and some ECS deployment permissions.

These opportunities are documented for future security improvements.

⸻

6. GitHub Actions and Secure CI/CD

GitHub Actions automates backend deployment.

The deployment workflow is configured to run when:

* Backend files change on the main branch.
* The deployment workflow itself changes.
* A manual workflow dispatch is requested.

Deployment process

1. GitHub Actions checks out the repository.
2. GitHub authenticates to AWS using OIDC.
3. AWS STS issues temporary credentials after validating the federated identity.
4. The workflow authenticates to Amazon ECR.
5. Docker builds the backend image.
6. The image is pushed to the JRIFGH ECR repository.
7. A new ECS task definition is registered with the updated image.
8. Database migrations run before the new backend is deployed.
9. ECS updates the backend service.
10. Deployment health and diagnostic checks are performed.

CI/CD Security Controls

* OIDC federation instead of long-lived AWS access keys.
* Restricted GitHub repository and branch trust conditions.
* Explicit GitHub Actions token permissions.
* Separate IAM permissions for deployment responsibilities.
* Commit-based Docker image tags.
* Database migration verification before backend deployment.
* ECS service and load balancer health diagnostics.

⸻

7. Secrets Management

AWS Secrets Manager is used to protect sensitive application configuration.

The JRIFGH production environment uses Secrets Manager for:

* Database connection credentials.
* JWT signing secret.

Security approach

* Secrets are not intentionally stored as plaintext in the ECS task definition.
* ECS retrieves configured secrets through its execution role.
* The execution role has separate permissions for the database URL and JWT secret.
* Access is controlled through IAM policies.

This approach separates secret storage from application deployment configuration.

⸻

8. Network Security

The architecture uses an Application Load Balancer to expose the backend API.

Network security controls

* HTTPS is configured for external API access.
* HTTP traffic is redirected to HTTPS.
* The backend runs on ECS Fargate.
* The PostgreSQL database is deployed privately.
* The load balancer forwards traffic to the backend target group.
* Target health checks are used to monitor backend availability.

The database is not intended to be directly accessible from the public internet.

⸻

9. Security Improvement Opportunities

The IAM review identified the following areas for possible future improvement:

1. Restrict iam:PassRole to the specific ECS task and execution roles instead of allowing all account roles.
2. Review ECS deployment permissions that currently use wildcard resources.
3. Continue reviewing GitHub Actions third-party action versions and workflow permissions.
4. Continue reviewing IAM policies as the application and infrastructure evolve.

These are identified improvement opportunities. No changes to these policies were made during the review.

⸻

10. Security Architecture Summary

JRIFGH demonstrates practical implementation of several important cloud security concepts:

* Federated identity using GitHub OIDC.
* Temporary AWS credentials through AWS STS.
* IAM role separation.
* Permission-based access control.
* Container image management through Amazon ECR.
* Application deployment using ECS Fargate.
* Secure storage of application secrets.
* Private database architecture.
* HTTPS traffic protection.
* Automated deployment and operational diagnostics.

11. Project Objective

JRIFGH is both a production-oriented car rental platform and a practical cloud security portfolio project.

It demonstrates hands-on experience with AWS architecture, identity federation, IAM permissions, secrets management, container deployment, and CI/CD security.

The project also documents security review findings and opportunities for continuous improvement.

## 12. Automated DevSecOps Security Scanning

JRIFGH integrates four security tools into its GitHub Actions security pipeline.

| Tool | Purpose |
|---|---|
| npm audit | Identifies known vulnerabilities in frontend npm dependencies. |
| pip-audit | Identifies known vulnerabilities in backend Python dependencies. |
| GitHub CodeQL | Analyzes Python and JavaScript/TypeScript source code for security issues. |
| Trivy | Scans backend Docker images for operating-system and library vulnerabilities. |

These tools provide multiple layers of security analysis:

* Dependency vulnerability detection.
* Static application security testing (SAST).
* Container image vulnerability scanning.
* Automated security checks within CI/CD workflows.

Trivy is configured as a deployment gate for HIGH and CRITICAL vulnerability findings. A failed scan stops the workflow before the subsequent deployment steps.

Together, these tools strengthen the JRIFGH development lifecycle by identifying security issues before application changes are deployed.
