JRIFGH – AWS Network Security

1. Overview

Network security is an important part of the JRIFGH cloud architecture.

The production environment uses AWS networking services to separate public application access from private backend and database resources.

The objective is to expose only the services that need to receive external traffic while protecting internal application and database components.

⸻

2. Network Architecture

JRIFGH uses the following AWS services and components:

Component	Purpose
AWS Amplify	Hosts the public frontend application.
Application Load Balancer (ALB)	Receives external backend API traffic.
Amazon ECS Fargate	Runs the backend application containers.
Amazon RDS	Hosts the PostgreSQL database in a private environment.
Amazon VPC	Provides the network environment for backend infrastructure.
Security Groups	Control permitted network traffic between resources.

Application domains

* Frontend: www.jrifghcar.com
* Backend API: api.jrifghcar.com

⸻

3. Application Load Balancer

The Application Load Balancer provides the public entry point for backend API traffic.

Its responsibilities include:

* Receiving incoming HTTP and HTTPS traffic.
* Forwarding permitted traffic to the backend target group.
* Performing health checks on registered backend targets.
* Supporting secure communication through HTTPS.

HTTP to HTTPS redirection

The production ALB has an HTTP listener configured to redirect traffic to HTTPS.

This helps ensure that users access the backend API through an encrypted connection.

⸻

4. Amazon ECS Fargate

The JRIFGH FastAPI backend runs on Amazon ECS Fargate.

Fargate provides managed container infrastructure without requiring the project to manage underlying EC2 servers.

The backend runs as an ECS service and is registered with the Application Load Balancer target group.

The ALB target group uses HTTP port 8000 to communicate with the backend.

The external API is accessed through the HTTPS endpoint.

⸻

5. Amazon RDS and Database Protection

JRIFGH uses Amazon RDS PostgreSQL for application data.

The database is deployed in a private network environment.

Security objectives include:

* Avoiding direct public database access.
* Restricting database connectivity to authorized application infrastructure.
* Protecting database credentials through AWS Secrets Manager.
* Separating database access from public frontend traffic.

The backend application connects to the database using its configured database connection secret.

⸻

6. Security Groups and Traffic Control

AWS Security Groups act as virtual firewalls that control inbound and outbound traffic for supported resources.

They help enforce network boundaries between:

* Public load balancer traffic.
* Backend ECS tasks.
* Private database resources.

A secure configuration should permit only the traffic required for application operation.

For JRIFGH, the intended communication pattern is:

1. Users access the frontend through HTTPS.
2. The frontend communicates with the backend API through HTTPS.
3. The ALB forwards permitted requests to the backend on its configured target port.
4. The backend communicates with PostgreSQL through the private network.
5. The backend accesses approved S3 resources through AWS service permissions.

Important: The exact security group rules and subnet assignments have not yet been documented in this review. They should be verified in AWS before publishing specific CIDR ranges or claiming exact ingress restrictions.

⸻

7. Network Security Principles

The JRIFGH architecture applies the following network security principles:

Public and private separation

Public application access is handled through the appropriate frontend and load balancer endpoints.

The database remains in a private environment.

Encrypted external communication

HTTPS protects traffic between users and the public application endpoints.

Restricted service communication

Internal application components should communicate only through the required ports and authorized network paths.

Reduced attack surface

Keeping the database private reduces its direct exposure to internet-based threats.

Health monitoring

ALB target health checks help identify backend availability problems.

⸻

8. Network Security Improvement Opportunities

Potential areas for continued improvement include:

* Verifying that database security group ingress permits only the required backend source.
* Reviewing ECS task security group inbound and outbound rules.
* Reviewing subnet routing and public IP assignment for ECS tasks.
* Reviewing network access logs and monitoring capabilities.
* Periodically auditing network rules to remove unnecessary access.

These are review opportunities, not claims that additional controls have already been implemented.

⸻

9. Security Summary

The JRIFGH network architecture demonstrates practical use of:

* AWS VPC networking.
* Application Load Balancer.
* HTTPS traffic protection.
* ECS Fargate networking.
* Private database deployment.
* Security Groups.
* Network segmentation principles.
* Service-to-service communication controls.

The goal is to provide secure public application access while protecting internal backend and database resources.