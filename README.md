# Claims Management System

Full-stack claims management system with **Spring Boot 3.x** backend (Java 25) and **Angular** frontend (Angular 17).

## Features

- **Claimants**: Report incidents, track claims, provide additional information, receive decisions
- **Claims staff**: Pick up incoming claims, review/assess, progress to settlement/rejection, view team workload & performance
- **Liquibase**: Database versioning and migration management

## Backend (Spring Boot)

Java 25 LTS, Spring Boot 3.2.x, Spring Data JPA, Liquibase, H2 (dev)

### Run

```bash
cd C:/Users/aizat/claims-system
mvn spring-boot:run
```

Backend starts at `http://localhost:8080`

REST endpoints:

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/claims` | List all claims |
| POST | `/api/v1/claims` | Create a new claim |
| GET | `/api/v1/claims/status/{status}` | Filter claims by status |
| GET | `/api/v1/users/{id}/claims` | Get claims by user |
| DELETE | `/api/v1/claims/{id}` | Delete a claim |

H2 console: `http://localhost:8080/h2-console`

## Frontend (Angular 17)

Angular 17.x, TypeScript, HttpClient

### Run

```bash
cd frontend
npm install
ng serve
```

Frontend starts at `http://localhost:4200`

CORS is configured to allow Angular dev server on port 4200.

## Project Structure

```
claims-system/
├── pom.xml                              # Maven build config
├── src/main/java/com/example/claims/     # Java backend
│   ├── ClaimsSystemApplication.java
│   ├── controller/ClaimController.java
│   ├── controller/UserController.java
│   ├── service/ClaimService.java
│   ├── repository/ClaimRepository.java
│   ├── repository/ClaimDocumentRepository.java
│   ├── repository/ClaimNoteRepository.java
│   └── model/
│       ├── User.java
│       ├── Claim.java
│       ├── ClaimDocument.java
│       ├── ClaimNote.java
│   └── Status.java (enum)
├── src/main/resources/
│   ├── application.properties
│   └── liquibase/changelog-master.xml
├── frontend/                             # Angular frontend
│   ├── package.json
│   ├── angular.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.html
│   │   ├── main.ts
│   │   └── app/
│   │       ├── app.component.ts
│   │       ├── app.config.ts
│   │       └── claim.service.ts
```
