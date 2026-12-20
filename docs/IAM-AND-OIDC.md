JRIFGH – IAM and OpenID Connect (OIDC) Security

1. Overview

Identity and Access Management (IAM) is a fundamental part of the JRIFGH AWS security architecture.

IAM controls who or what can access AWS resources and which actions they are allowed to perform.

JRIFGH uses separate IAM roles for GitHub Actions, the backend application, and ECS task execution.

GitHub Actions authenticates to AWS using OpenID Connect (OIDC), avoiding the need for long-lived AWS access keys stored in GitHub.

⸻

2. IAM Roles

2.1 JRIFGH-GitHub-Actions-Role

Purpose: Allows GitHub Actions to authenticate to AWS and perform backend deployment operations.

Authentication: GitHub OIDC federation.

The role trust policy:

* Trusts GitHub’s OIDC identity provider.
* Requires the audience sts.amazonaws.com.
* Restricts the subject claim to the JRIFGH repository and the main branch.
* Uses sts:AssumeRoleWithWebIdentity.

Attached policies

Policy	Main responsibility
JRIFGH-ECR-Push-Backend	ECR authentication and backend Docker image publishing.
JRIFGH-ECS-Deployment	ECS task definition registration and service deployment.
JRIFGH-ECS-PassRole	Passing IAM roles to ECS tasks.
JRIFGH-Database-Migration	Running and inspecting database migration tasks.
JRIFGH-LoadBalancer-Diagnostics-ReadOnly	Read-only load balancer diagnostics.

2.2 JRIFGH-ECS-Backend-Role

Purpose: Provides the FastAPI application with permissions to access approved AWS resources.

This role is assumed by the ECS task when the backend application needs AWS access.

Attached policies:

* JRIFGH-ECS-Exec-Permissions
* JRIFGH-Vehicle-Images-Access

2.3 ecsTaskExecutionRole

Purpose: Allows ECS to perform container startup and execution operations.

Attached policies:

* AmazonECSTaskExecutionRolePolicy
* JRIFGH-Read-Database-URL
* JRIFGH-Read-JWT-Secret

The execution role is separate from the application task role.

⸻

3. Understanding OpenID Connect

OpenID Connect (OIDC) is an identity protocol that allows one system to prove its identity to another system using signed tokens.

In JRIFGH:

* GitHub Actions is the requesting identity.
* GitHub provides a signed OIDC token.
* AWS validates the token.
* AWS STS issues temporary credentials if the trust policy allows access.

This replaces the need to store permanent AWS access keys in GitHub repository secrets for this deployment workflow.

⸻

4. GitHub OIDC Authentication Flow

The authentication process works as follows:

1. A GitHub Actions workflow starts.
2. GitHub Actions requests an OIDC token from GitHub.
3. GitHub issues a signed identity token.
4. The workflow presents the token to AWS Security Token Service (STS).
5. AWS validates the token’s issuer, signature, audience, expiration, and subject against the configured identity provider and role trust policy.
6. AWS checks whether the repository and branch satisfy the trust conditions.
7. If validation succeeds, STS issues temporary AWS credentials.
8. GitHub Actions uses those credentials to perform the AWS operations allowed by the role’s permission policies.

Authentication sequence

GitHub Actions Workflow
          |
          v
Request GitHub OIDC Token
          |
          v
Signed Identity Token
          |
          v
AWS Security Token Service
          |
          v
Validate Token and Trust Policy
          |
          v
Assume IAM Role
          |
          v
Temporary AWS Credentials
          |
          v
Authorized AWS Operations

⸻

5. IAM Trust Policy

A trust policy defines which identities are allowed to assume an IAM role.

The JRIFGH GitHub Actions role uses:

* Federated identity provider: token.actions.githubusercontent.com
* Action: sts:AssumeRoleWithWebIdentity
* Audience: sts.amazonaws.com
* Subject: Restricted to the JRIFGH GitHub repository and main branch.

The subject condition is important because it prevents unrelated repositories or branches from assuming this deployment role.

The trust policy controls who can assume the role. It does not independently grant permission to deploy or access AWS resources.

⸻

6. IAM Permission Policies

Permission policies determine what an identity can do after assuming a role.

The GitHub Actions role has five inline policies.

Policy	Important permissions	Purpose
JRIFGH-ECR-Push-Backend	ecr:GetAuthorizationToken, ecr:PutImage, image upload operations	Authenticate and publish backend images.
JRIFGH-ECS-Deployment	ecs:DescribeServices, ecs:DescribeTaskDefinition, ecs:RegisterTaskDefinition, ecs:UpdateService	Manage backend deployments.
JRIFGH-ECS-PassRole	iam:PassRole	Pass IAM roles to ECS tasks.
JRIFGH-Database-Migration	ecs:RunTask, ecs:DescribeTasks	Run and monitor migration tasks.
JRIFGH-LoadBalancer-Diagnostics-ReadOnly	elasticloadbalancing:Describe* operations	Inspect load balancer health and configuration.

The ECS application role and task execution role have separate permission policies for their respective responsibilities.

⸻

7. Temporary Credentials and AWS STS

AWS Security Token Service (STS) issues temporary security credentials when GitHub Actions successfully assumes the IAM role.

These credentials consist of:

* Access key ID.
* Secret access key.
* Session token.
* Expiration time.

Unlike permanent IAM user access keys, these credentials are temporary and expire.

This reduces the risk associated with long-lived credentials being stored in CI/CD systems.

⸻

8. IAM PassRole

The iam:PassRole permission allows an identity to pass an IAM role to an AWS service.

JRIFGH uses this permission when the GitHub Actions workflow registers and runs ECS tasks.

The policies include the condition:

iam:PassedToService = ecs-tasks.amazonaws.com

This restricts role passing to ECS tasks.

Security observation: The current policies use a wildcard role resource (role/*). This is broader than necessary. Restricting the resource to the two JRIFGH ECS roles would strengthen least privilege.

This improvement was identified during the review but has not been implemented.

⸻

9. Least-Privilege Review

The IAM configuration was reviewed to understand the scope of deployment permissions.

Existing security strengths

* GitHub OIDC federation instead of long-lived AWS access keys.
* Repository and branch restrictions in the role trust policy.
* Separate IAM roles for deployment, application access, and task execution.
* ECR image publishing permissions restricted to the JRIFGH backend repository.
* Database migration task execution restricted to the JRIFGH task definition and production cluster.
* Read-only permissions for load balancer diagnostics.

Identified improvement opportunities

* Restrict iam:PassRole to the two required ECS roles.
* Review wildcard resource permissions in ECS deployment and diagnostic policies.
* Continue reviewing policy scope as the infrastructure evolves.

No IAM permission changes were made during this review.

⸻

10. Security Summary

The JRIFGH IAM and OIDC implementation demonstrates practical understanding of:

* Federated identity.
* OpenID Connect authentication.
* AWS STS temporary credentials.
* IAM trust policies.
* IAM permission policies.
* Role separation.
* Resource-level permissions.
* Least-privilege security principles.
* Secure CI/CD authentication.

This configuration provides a foundation for secure automated deployments from GitHub Actions to AWS.