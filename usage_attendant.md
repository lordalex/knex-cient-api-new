# KNEX Valet Dashboard API Usage Guide

This document provides a detailed guide on how to use the KNEX Valet Dashboard API. Each endpoint is described with a scenario, request and response formats, and practical examples based on the provided firestore data.

## Authentication

All API requests must be authenticated. You can use either a **Bearer Token** (Firebase ID Token) or an **API Key**.

- **Bearer Token**: Include the Firebase ID token in the `Authorization` header as a Bearer token.
- **API Key**: Include your API key in the `X-API-Key` header.

The request body for all POST requests is a JSON object with two main properties:
- `idToken`: Your Firebase ID token (if using token authentication).
- `data`: A JSON object containing the endpoint-specific payload.

---

## Endpoints

### Company Management

#### `POST /createCompanyAndUpdateProfile`

- **Description**: Onboarding endpoint for new `BUSINESS_OWNER` to create their company and user profile.
- **Scenario**: A new business owner signs up and needs to create their company and associate it with their user account.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
  - `data` (object): Company details.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "name": "Valet Pros Inc.",
      "address": "123 Main St, Anytown, USA",
      "phone": "555-123-4567",
      "ownerId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63",
    "success": true,
    "message": "Company created successfully."
  }
  ```

#### `POST /getCompany`

- **Description**: Retrieves the company details associated with the authenticated user.
- **Scenario**: An admin wants to view the details of their company.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token"
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63",
    "name": "Valet Pros Inc.",
    "address": "123 Main St, Anytown, USA",
    "phone": "555-123-4567",
    "ownerId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63"
  }
  ```

#### `POST /updateCompany`

- **Description**: Updates the details of a company.
- **Scenario**: A business owner updates their company's phone number.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
  - `data` (object): Company details to update, including the company `id`.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "id": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63",
      "phone": "555-555-5555"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63",
    "success": true,
    "message": "Company updated successfully."
  }
  ```

---

### User Management

#### `POST /createUser`

- **Description**: Creates a new user (e.g., an Admin or Attendant) within a company.
- **Scenario**: A business owner needs to add a new attendant to their company.
- **Request Body**:
  - `idToken` (string): Firebase authentication token of an admin or business owner.
  - `data` (object): User details.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "email": "la+attendant@lordalexand.co",
      "firstName": "LordAlex_Att",
      "lastName": "Leon",
      "phoneNumber": "5142950724",
      "role": "ATTENDANT",
      "companyId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "8EHEadEPK4zrYWgpX1qZ",
    "success": true,
    "message": "User created successfully."
  }
  ```

#### `POST /updateUser`

- **Description**: Updates an existing user's information.
- **Scenario**: An attendant changes their phone number, and the admin needs to update their profile.
- **Request Body**:
  - `idToken` (string): Firebase authentication token of an admin or business owner.
  - `data` (object): User details to update, including the user's `id`.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "id": "8EHEadEPK4zrYWgpX1qZ",
      "phoneNumber": "555-555-5555"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "8EHEadEPK4zrYWgpX1qZ",
    "success": true,
    "message": "User updated successfully."
  }
  ```

#### `POST /getUsersForCompany`

- **Description**: Retrieves a list of all users for the authenticated user's company.
- **Scenario**: An admin wants to see a list of all employees in their company.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token"
  }
  ```
- **Example Response**:
  ```json
  [
    {
      "id": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63",
      "email": "la@lordalexand.co",
      "firstName": "LordAlex",
      "lastName": "Leon",
      "role": "BUSINESS_OWNER",
      "companyId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63"
    },
    {
      "id": "8EHEadEPK4zrYWgpX1qZ",
      "email": "la+attendant@lordalexand.co",
      "firstName": "LordAlex_Att",
      "lastName": "Leon",
      "phoneNumber": "5142950724",
      "role": "ATTENDANT",
      "companyId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63"
    }
  ]
  ```

---

### Ticket Management

#### `POST /createTicket`

- **Description**: Creates a new valet ticket.
- **Scenario**: An attendant checks in a new vehicle and creates a ticket for it.
- **Request Body**:
  - `idToken` (string): Firebase authentication token of the attendant.
  - `data` (object): Ticket details.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "status": "Arrival",
      "companyId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63",
      "user_client": { "id": "9BDE7B1F-F508-47E3-920C-531445B110EF" },
      "vehicle": { "id": "5A088100-0584-49B6-BA50-0785A97BD532" },
      "parkingSpace": "A6",
      "lockerSpace": "L6"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "00058377-44D2-44BA-BC6F-94A9A6B6926D",
    "success": true,
    "message": "Ticket created successfully."
  }
  ```

#### `POST /getTicketByPIN`

- **Description**: Retrieves a ticket by its PIN.
- **Scenario**: A customer returns with their PIN, and the attendant needs to retrieve the ticket details to fetch the car.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
  - `data` (object): An object containing the `pin`.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "pin": "351116"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "rqhimDpeyuK3EXCv9H8Q",
    "provisionalPIN": "351116",
    "createdBy": "la+att3@lordalexand.co",
    "createdAt": {
      "_seconds": 1764442911,
      "_nanoseconds": 725000000
    },
    "updatedAt": {
      "_seconds": 1764442911,
      "_nanoseconds": 725000000
    }
  }
  ```

#### `POST /getTicketList`

- **Description**: Retrieves a list of tickets.
- **Scenario**: An admin wants to see all the tickets for their company.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token"
  }
  ```
- **Example Response**:
  ```json
  [
    {
      "id": "00058377-44D2-44BA-BC6F-94A9A6B6926D",
      "ticket_number": "125605",
      "status": "Complete",
      "companyId": "0a7e7082-1405-4b47-a37a-11c75128c7f7"
    },
    {
      "id": "029CC91C-6ED6-4D75-A65A-F3D8E37E3C25",
      "ticket_number": "131244",
      "status": "Parked",
      "companyId": "0a7e7082-1405-4b47-a37a-11c75128c7f7"
    }
  ]
  ```

#### `POST /setTicketStatus`

- **Description**: Updates the status of a ticket.
- **Scenario**: An attendant moves a car to the departure area and updates the ticket status to "Processing-Departure".
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
  - `data` (object): An object containing the `ticketId` and the new `status`.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "ticketId": "029CC91C-6ED6-4D75-A65A-F3D8E37E3C25",
      "status": "Processing-Departure"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "029CC91C-6ED6-4D75-A65A-F3D8E37E3C25",
    "success": true,
    "message": "Ticket status updated successfully."
  }
  ```

---

### Location Management

#### `POST /createLocation`

- **Description**: Creates a new location for a company.
- **Scenario**: A valet company expands to a new hotel and needs to add the hotel as a new location.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
  - `data` (object): Location details.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token",
    "data": {
      "name": "Downtown Garage",
      "address": "100 City Center",
      "companyId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63"
    }
  }
  ```
- **Example Response**:
  ```json
  {
    "id": "fpyOo8sHXzMvTvDZyyJR",
    "success": true,
    "message": "Location created successfully."
  }
  ```

#### `POST /getLocationsForCompany`

- **Description**: Retrieves all locations for the authenticated user's company.
- **Scenario**: An admin wants to see a list of all the locations their company operates at.
- **Request Body**:
  - `idToken` (string): Firebase authentication token.
- **Example Request**:
  ```json
  {
    "idToken": "your_firebase_id_token"
  }
  ```
- **Example Response**:
  ```json
  [
    {
      "id": "fpyOo8sHXzMvTvDZyyJR",
      "name": "Downtown Garage",
      "address": "100 City Center",
      "companyId": "tFJf1DCm16Rt76ujwGZ7pmQ1YL63"
    }
  ]
  ```