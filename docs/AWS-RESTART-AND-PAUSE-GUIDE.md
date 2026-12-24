# JRIFGH AWS Pause and Restart Guide

This runbook explains how to preserve the JRIFGH project before temporarily removing its AWS hosting, and how to rebuild the cloud environment later.

**Repository:** https://github.com/lyzoone/Jrifgh-car-rental  
**Default branch:** `main`  
**AWS Region:** `eu-west-3` (Europe/Paris)  
**Frontend domain:** `www.jrifghcar.com`  
**Backend API domain:** `api.jrifghcar.com`

> This document is a restart plan, not proof that every AWS resource has been exported or recreated. Before deleting resources, complete the pause checklist below and store configuration exports securely outside the public repository.

## 1. What is preserved in GitHub

The repository contains the application source, Docker backend, database migration scripts, GitHub Actions workflows, and cloud-security documentation. Keep the repository and its history. Do not delete or archive the repository when pausing the website.

Important existing documentation:

- `README.md`
- `SECURITY.md`
- `docs/SECURITY-ARCHITECTURE.md`
- `docs/IAM-AND-OIDC.md`
- `docs/NETWORK-SECURITY.md`
- `docs/SECRETS-MANAGEMENT.md`
- `docs/CI-CD-SECURITY.md`

The backend deployment workflow is `.github/workflows/push-backend-to-ecr.yml`. It builds and scans the Docker image, pushes it to ECR, runs Alembic migrations as an ECS task, updates the ECS service, waits for stability, and checks production CORS.

**Important limitation:** This workflow deploys to existing AWS resources. It does not create the VPC, subnets, security groups, load balancer, RDS instance, ECS cluster/service, task definition, ECR repository, IAM roles, Secrets Manager secrets, or Amplify app. Those resources must be recreated or reconfigured before the workflow can deploy successfully.

## 2. Known AWS configuration

The following names and settings are recorded in the project documentation and deployment workflow. Verify them against the live AWS account before rebuilding; do not assume an old resource identifier is still valid.

| Component | Recorded configuration |
|---|---|
| Region | `eu-west-3` |
| ECS cluster | `jrifgh-production` |
| ECS service | `jrifgh-backend-service` |
| ECS task family | `jrifgh-backend-task` |
| ECR repository | `jrifgh-backend` |
| Backend container name | `jrifgh-backend` |
| Backend container port | `8000` |
| RDS instance name | `jrifgh-production-db` |
| PostgreSQL database name | `jrifgh_db` |
| Frontend domain | `www.jrifghcar.com` |
| Backend API domain | `api.jrifghcar.com` |
| Amplify app | `jrifgh-car-rental` |
| Amplify API environment variable | `JRIFGH_API_URL` |
| GitHub Actions AWS role variable | `AWS_ROLE_ARN` |

The production API URL recorded for Amplify is `https://api.jrifghcar.com`. The backend workflow uses GitHub Actions OIDC and the repository variable `AWS_ROLE_ARN`; it should not require long-lived AWS access keys in GitHub.

## 3. Pause checklist — complete before deleting AWS resources

### A. Confirm GitHub is safe

- [ ] Confirm the repository is public or otherwise accessible to the project owner.
- [ ] Confirm the latest intended application changes are committed and merged into `main`.
- [ ] Confirm the restart guide is merged into `main`.
- [ ] Keep the repository, branches needed for development, issues, and documentation.
- [ ] Confirm GitHub Actions repository variable `AWS_ROLE_ARN` is recorded by name only. Do not copy its value into this document.

### B. Record the live AWS configuration

Save exports in a private, encrypted local backup folder or a secure password manager—not in this public GitHub repository. Redact passwords, tokens, secret values, account identifiers where not needed, and any sensitive customer information.

- [ ] **Amplify:** Record app ID, connected repository, production branch, build settings, domain associations, and environment variable *names*. Record the non-secret API URL value if needed. Do not export or publish secret values.
- [ ] **Route 53 / DNS:** Record every hosted-zone record for the apex and `www` website and the `api` subdomain, including record type, target, routing policy, and TTL. Keep domain registration active if the domain is to be reused.
- [ ] **ACM:** Record the certificate domains, region, validation method, and which load balancer or service uses each certificate. Certificates themselves can be reissued later.
- [ ] **VPC/network:** Record VPC ID/CIDR, subnet IDs and public/private roles, route tables, internet/NAT gateways, security group rules, and network ACLs. Export configuration only; do not publish secrets.
- [ ] **Load balancer:** Record ALB scheme, subnets, security groups, listeners, redirect rules, target group name/port/health check, and certificate association.
- [ ] **ECS:** Save the task definition JSON, service configuration, desired count, launch type/capacity settings, CPU/memory, container port, health check, environment variable names, secret references (ARNs only in private notes), execution role, task role, and network configuration. Inspect the JSON and remove secret values before storing it.
- [ ] **ECR:** Record repository settings and image tags/digests. The Dockerfile and build context are in GitHub; images can be rebuilt from source.
- [ ] **RDS:** Record engine/version, instance class, storage settings, subnet group, security groups, parameter group, and encryption settings. The owner reports the application database is empty and has not had customers. Confirm there is no vehicle or other data that must be retained before deleting it.
- [ ] **Secrets Manager/KMS:** Record secret names and which ECS task definition references them. Do not copy secret values into GitHub or ordinary notes. If the secrets are deleted, generate new database credentials and a new JWT signing secret when rebuilding.
- [ ] **IAM:** Save role trust policies and attached/inline policy JSON for the GitHub Actions OIDC role, ECS task role, and ECS task execution role. Do not save access keys. Recheck least privilege when recreating; the existing documentation identifies wildcard `iam:PassRole` scope as an improvement opportunity.
- [ ] **CloudFormation / Amplify Gen 3:** Record any stack or backend deployment outputs and resource dependencies that are not already represented in source control.

### C. Confirm data expectations

The owner reports that PostgreSQL has no customer or booking data and has not been used by customers. Before deleting RDS, separately confirm whether the seeded vehicle records, vehicle descriptions, and vehicle photos need to be recreated. The project has previously stored vehicle photos in PostgreSQL, so deleting an empty customer database does not by itself prove that every application asset is disposable.

If all database contents are confirmed disposable, a database snapshot is optional. If there is any uncertainty, take a final snapshot and verify that it is available before deleting the DB instance.

### D. Check remaining billable resources

Use AWS Billing and Cost Explorer to review charges and credits. Then inspect resources in `eu-west-3` and any other region used by the account, including:

- ECS services and running tasks.
- Application Load Balancers, target groups, and unused Elastic IP addresses.
- RDS instances, snapshots, and retained automated backups.
- NAT Gateways and VPC endpoints.
- ECR image storage.
- S3 buckets and stored objects.
- Secrets Manager secrets and customer-managed KMS keys.
- CloudWatch logs, alarms, and custom metrics.
- Amplify hosting/build usage.
- Route 53 hosted zones and domain registration/renewal.

A Cost Explorer total of $0.00 does not guarantee there are no running resources or future charges. Promotional credits can also offset eligible usage. Check both usage and the billing credit balance.

## 4. Recommended shutdown order

Only proceed after the pause checklist is complete. Confirm each resource's dependencies in the live account; names and dependencies may have changed.

1. Put the website into maintenance/Coming Soon mode and stop accepting reservations.
2. Save the configuration exports described above.
3. Confirm whether vehicle seed data and photos must be retained or recreated. Take a final RDS snapshot if anything must be preserved.
4. Disable automated deployment triggers temporarily if they could attempt to deploy into resources being removed. Preserve the workflow source in GitHub.
5. Scale the ECS service down to zero or delete the ECS service; confirm all Fargate tasks have stopped.
6. Remove the Application Load Balancer and associated resources after recording listeners, rules, target group, and certificates.
7. Delete the RDS instance only after the data decision and snapshot decision are final. Review retained automated backups and manual snapshots separately because storage may continue to cost money.
8. Remove unused NAT Gateways, Elastic IPs, VPC endpoints, and other networking resources only after checking dependencies.
9. Decide whether to retain or delete ECR images, S3 objects, Secrets Manager secrets, and KMS keys. Retained storage or secrets may still incur charges; deleting encryption keys can make encrypted backups unrecoverable.
10. Remove or disconnect Amplify hosting only after recording the app, branch, domain, build settings, and environment configuration. Do not delete Amplify Gen 3 backend resources until their dependencies and data implications are understood.
11. Keep domain registration if the domain is to be reused. DNS hosting may have a recurring charge; decide whether to retain the hosted zone or move DNS elsewhere before deleting it.
12. Recheck Cost Explorer, Bills, and the resource inventory after shutdown. Review the next bill after the billing period closes for delayed or residual charges.

Do not delete the entire AWS account. The goal is to remove or minimize the JRIFGH hosting resources while keeping the account available for future deployment.

## 5. Rebuild sequence when JRIFGH reopens

Rebuild in dependency order. Exact configuration must come from the private exports and current AWS service requirements, not from assumptions in this guide.

1. Confirm the AWS account, region (`eu-west-3`), domain registration, and DNS provider.
2. Recreate networking: VPC, public/private subnets, route tables, internet/NAT connectivity as required, and security groups.
3. Recreate ACM certificates and validate domain ownership.
4. Recreate the ECR repository `jrifgh-backend`.
5. Recreate PostgreSQL RDS, subnet group, security groups, and database `jrifgh_db`.
6. Generate new database credentials and JWT signing secret; store them in Secrets Manager. Never reuse credentials that may have been exposed or deleted.
7. Recreate IAM roles and policies: GitHub Actions OIDC role, ECS task role, and ECS task execution role. Recheck trust conditions and least-privilege resource scope.
8. Recreate the ALB, listeners, HTTPS certificate association, target group on port 8000, and health checks.
9. Recreate ECS cluster `jrifgh-production`, task definition family `jrifgh-backend-task`, and service `jrifgh-backend-service` with the recorded container settings and network configuration.
10. Recreate/configure Amplify app `jrifgh-car-rental`, connect the GitHub repository and production branch, restore build settings, and set `JRIFGH_API_URL=https://api.jrifghcar.com` when the API is ready.
11. Restore DNS records for `www.jrifghcar.com` and `api.jrifghcar.com`.
12. Restore required vehicle seed data and photos if they were deleted.
13. Set the GitHub repository variable `AWS_ROLE_ARN` to the newly created OIDC role ARN. Confirm the OIDC trust policy permits this repository and the intended branch.
14. Run database migrations and deploy the backend using the GitHub Actions workflow.
15. Deploy the frontend through Amplify.
16. Verify API health, CORS, HTTPS, login, vehicle listing and photos, pickup/return locations, booking flow, and English/French/Arabic experiences before opening the website publicly.

## 6. What must never be committed to this repository

Never commit:

- AWS access keys, secret access keys, session tokens, or passwords.
- Database connection strings containing credentials.
- JWT signing secrets or other application secrets.
- Unredacted ECS task definitions or configuration exports containing secret values.
- Private customer information or personal data.

Use GitHub repository variables for non-secret configuration and GitHub Actions secrets or AWS Secrets Manager for sensitive values, as appropriate. Continue using GitHub OIDC instead of long-lived AWS access keys.

## 7. Restart readiness sign-off

Before considering the project safely paused, verify:

- [ ] Latest source code and this guide are merged into `main`.
- [ ] Private configuration exports are stored and can be opened.
- [ ] DNS/domain renewal decision is recorded.
- [ ] Database and vehicle-photo retention decision is recorded.
- [ ] Every billable AWS resource has been inventoried and assigned a retain/delete decision.
- [ ] Shutdown has been completed and verified.
- [ ] A later billing review confirms no unexpected residual charges.

**Status:** Preparation guide. Complete the checklists with live AWS values before deleting production resources.
