JRIFGH – CI/CD Security Architecture

1. Overview

JRIFGH uses GitHub Actions to automate backend build, image publishing, database migration, and deployment to Amazon ECS.

The deployment pipeline integrates GitHub with AWS using OpenID Connect (OIDC).

The objective is to automate deployments while controlling access to production AWS resources.

2. GitHub Actions Workflows

The repository contains four GitHub Actions workflow files:

Workflow	Purpose
diagnose-ecs.yml    Performs ECS service and infrastructure diagnostics.
frontend-build-check.yml	Runs frontend build validation.
push-backend-to-ecr.yml	Builds and publishes backend images and deploys the backend to ECS.
validate-vehicle-save.yml	Validates vehicle-save functionality through an automated workflow.

Each workflow has its own triggers and responsibilities.

3. Secure GitHub-to-AWS Authentication

The backend deployment workflow authenticates to AWS using GitHub OpenID Connect.

It uses:

aws-actions/configure-aws-credentials@v4

The workflow assumes:

JRIFGH-GitHub-Actions-Role

The role trust policy restricts access to the JRIFGH repository and the main branch.

GitHub Actions token permissions

The backend deployment workflow declares:

permissions:
  id-token: write
  contents: read

* id-token: write allows the workflow to request a GitHub OIDC token.
* contents: read allows the workflow to read repository contents.

These permissions support federated authentication without storing permanent AWS access keys in GitHub for this workflow.

4. Backend Deployment Triggers

The backend deployment workflow runs when:

* Files under backend/ change on main.
* The backend deployment workflow itself changes.
* A manual workflow dispatch is requested.

This path-based configuration avoids triggering a backend image build for ordinary frontend-only changes.

5. Docker Image Build and Publishing

The workflow builds the backend Docker image from the backend directory.

The image is pushed to:

jrifgh-backend

Amazon ECR stores the container image for use by ECS.

The workflow uses a commit-based image tag combined with the GitHub Actions run attempt.

This supports identifying which source revision produced a deployed image.

6. ECS Task Definition Registration

After publishing the image, the workflow:

1. Retrieves the current ECS task definition.
2. Updates the backend container image reference.
3. Registers a new task definition revision.

The workflow uses AWS CLI commands to manage these operations.

7. Database Migration Before Deployment

Before updating the production ECS service, the workflow starts a dedicated Fargate migration task.

The migration task executes:

alembic upgrade head

The workflow waits for the task to stop and checks its container exit code.

If the migration does not complete successfully, the workflow stops before updating the ECS service.

This helps prevent deployment of a new backend version when its required database migration has failed.

8. ECS Deployment

After successful migration, the workflow updates:

* ECS cluster: Production application cluster.
* ECS service: Backend application service.
* Task definition family: Backend application task definition.

ECS then deploys the updated backend container.

The workflow also checks service stability and deployment health.

9. Deployment Diagnostics

The deployment workflow includes diagnostic steps that inspect:

* ECS service status.
* ECS deployment information.
* Task status.
* Task definition information.
* Load balancer target health.
* Listener configuration.
* Backend API health.
* Selected frontend-to-backend CORS behavior.

These checks help identify deployment and connectivity problems.

10. CI/CD Security Controls

The JRIFGH pipeline demonstrates several security practices:

Federated authentication

GitHub OIDC is used instead of permanent AWS access keys for backend deployment authentication.

Restricted trust relationship

The AWS role trust policy restricts the repository and branch permitted to authenticate.

Explicit token permissions

The deployment workflow explicitly declares the GitHub token permissions it needs.

IAM role separation

A dedicated IAM role controls GitHub Actions access to AWS.

Repository-specific ECR permissions

Backend image publishing permissions are restricted to the JRIFGH backend repository.

Migration verification

Database migrations are checked before the new backend is deployed.

Deployment diagnostics

ECS and load balancer health checks provide operational visibility.

11. CI/CD Security Improvement Opportunities

Potential future improvements include:

* Pinning third-party GitHub Actions to verified full commit SHAs.
* Reviewing workflow permissions and reducing them where possible.
* Reviewing access to production deployment logs.
* Restricting IAM permissions to the minimum required resources.
* Reviewing and maintaining automated dependency and vulnerability scanning.
* Reviewing branch protection and required status checks.

These are improvement opportunities, not claims that every control has already been implemented.

12. Security Summary

The JRIFGH CI/CD implementation demonstrates practical experience with:

* GitHub Actions automation.
* GitHub OIDC federation.
* AWS STS temporary credentials.
* IAM role-based deployment access.
* Docker image publishing.
* Amazon ECR.
* Amazon ECS Fargate.
* Automated database migrations.
* Deployment health verification.
* CI/CD security review.

The objective is to make backend deployments repeatable, controlled, and secure.

## 13. Automated DevSecOps Security Scanning

JRIFGH integrates four security tools into its GitHub Actions workflows:

| Tool | Security purpose |
|---|---|
| npm audit | Scans frontend npm dependencies for known vulnerabilities. |
| pip-audit | Checks backend Python dependencies against known vulnerability advisories. |
| GitHub CodeQL | Performs static application security analysis of Python and JavaScript/TypeScript code. |
| Trivy | Scans the backend Docker image for operating-system and library vulnerabilities. |

Deployment security gate

Trivy is integrated into the backend image deployment workflow. It scans for HIGH and CRITICAL vulnerabilities and is configured to fail the workflow when matching findings are detected, preventing subsequent deployment steps from proceeding.

These tools provide dependency, source-code, and container security checks throughout the development and deployment lifecycle.
