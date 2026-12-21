JRIFGH – AWS Secrets Management

1. Overview

Secrets management is an important part of the JRIFGH cloud security architecture.

The application uses AWS Secrets Manager to store sensitive configuration separately from application source code and deployment configuration.

The objective is to protect credentials, control access, and reduce the risk of exposing sensitive information.

2. AWS Secrets Manager

JRIFGH uses AWS Secrets Manager for sensitive production configuration, including:

* PostgreSQL database connection credentials.
* JWT signing secret.

These values are stored in Secrets Manager rather than intentionally exposed as plaintext in the ECS task definition.

3. ECS Secret Retrieval

The ECS task execution role retrieves configured secrets when starting the backend container.

The execution role is:

ecsTaskExecutionRole

It has two JRIFGH-specific inline policies:

Policy	Purpose
JRIFGH-Read-Database-URL	Grants permission to retrieve the configured database connection secret.
JRIFGH-Read-JWT-Secret	Grants permission to retrieve the configured JWT secret.

The role also has the AWS-managed policy:

AmazonECSTaskExecutionRolePolicy

This provides standard ECS task execution permissions, including container image retrieval and CloudWatch Logs permissions.

4. Separation of IAM Responsibilities

JRIFGH separates the responsibilities of the ECS execution role and application task role.

ECS Task Execution Role

ecsTaskExecutionRole

Used by ECS to perform startup operations, including:

* Retrieving the backend container image from Amazon ECR.
* Retrieving configured secrets from AWS Secrets Manager.
* Supporting configured container logging.

ECS Application Task Role

JRIFGH-ECS-Backend-Role

Used by the running FastAPI application when it needs to access approved AWS resources.

This separation follows the principle of assigning different responsibilities to different identities.

5. Database Credentials Protection

The PostgreSQL database connection URL contains sensitive connection information.

JRIFGH stores this configuration in AWS Secrets Manager.

The ECS task definition references the secret instead of requiring the database password to be written directly into the task definition.

The ECS execution role has permission to retrieve the configured database secret.

This reduces the risk of exposing database credentials through source code or ordinary task definition environment variables.

6. JWT Secret Protection

The application uses a JWT signing secret for authentication-related operations.

The configured secret is stored in AWS Secrets Manager.

The ECS execution role has a separate policy:

JRIFGH-Read-JWT-Secret

This policy provides access to the configured JWT secret.

Keeping the signing secret outside the source code helps protect authentication security.

7. Secrets Management Security Principles

The JRIFGH implementation demonstrates the following principles:

Centralized secret storage

Sensitive configuration is stored in AWS Secrets Manager.

IAM-based access control

Access to configured secrets is controlled through IAM permissions.

Separation of responsibilities

The ECS execution role retrieves startup secrets, while the application task role provides AWS permissions to the running backend.

Reduced exposure

Secrets are not intentionally embedded as plaintext in the application source code or ECS task definition.

Restricted access

Only identities with the required permissions should be able to retrieve sensitive configuration.

8. Security Improvement Opportunities

Future improvements may include:

* Reviewing secret resource permissions to confirm they are restricted to the exact required secrets.
* Reviewing encryption key configuration and access policies.
* Establishing an appropriate secret rotation strategy.
* Reviewing secret access activity and monitoring.
* Periodically auditing which IAM roles can retrieve production secrets.

These are opportunities for further improvement and are not claims that every control has already been implemented.

9. Security Summary

JRIFGH uses AWS Secrets Manager and IAM-based access control to protect sensitive production configuration.

The implementation demonstrates practical experience with:

* Centralized secrets management.
* Database credential protection.
* JWT signing secret protection.
* ECS task execution roles.
* IAM permission separation.
* Secure container startup configuration.
* Reducing exposure of sensitive application credentials.

The goal is to protect sensitive configuration throughout the application deployment and runtime lifecycle.