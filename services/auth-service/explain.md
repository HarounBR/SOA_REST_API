# Code Explanation for `auth-service`

This document provides a step-by-step breakdown of each file within the `auth-service/src` directory. It also includes potential questions and answers that might arise during a code review or presentation.

---

## 1. `app.js`

This file is the main entry point for the authentication service application.

### Step-by-Step Explanation

1.  **Import Dependencies:** It imports `express` for the web server framework, security middleware like `helmet`, `cors`, and `express-mongo-sanitize`, a `rate-limit` middleware to prevent brute-force attacks, and the application's configuration files.
2.  **Database Connection:** It imports the `connectDB` function from `./config/database.js`.
3.  **Initialize Express:** It creates an instance of the Express application.
4.  **Apply Middleware:** It applies all the imported middleware. `helmet` adds various security-related HTTP headers, `cors` allows cross-origin requests, `express.json()` parses incoming JSON payloads, `mongoSanitize` prevents NoSQL injection attacks, and `rateLimit` restricts how many requests a user can make in a given time frame.
5.  **Register Routes:** It passes the `app` instance to `auth_routes.js`, which sets up all the API endpoints under the `/v1/auth` prefix.
6.  **Error Handling:** It defines a simple, catch-all error handling middleware that logs the error and sends a generic "Internal Server Error" response to the client.
7.  **Start Server:** It calls the `connectDB` function. Once the database connection is successfully established (in the `.then()` block), it starts the Express server, which begins listening for HTTP requests on the configured port.

### Predicted Questions & Answers

*   **Question:** Why is middleware like `helmet` and `express-mongo-sanitize` necessary?
    *   **Answer:** Security is critical. `helmet` protects against common web vulnerabilities like Cross-Site Scripting (XSS) and click-jacking by setting secure HTTP headers. `express-mongo-sanitize` prevents attackers from injecting MongoDB operators (like `$where` or `$gt`) into the query, which could be used to bypass authentication or modify data.

*   **Question:** Why does the server only start *after* the database connection is established?
    *   **Answer:** This is a "fail-fast" approach. The authentication service is useless without a database. By waiting for the connection, we ensure that if the service starts, it is fully operational. If it can't connect, it will fail to start, which is a clear signal that there's a problem with the infrastructure.

---

## 2. `config/database.js`

This module is responsible for managing the connection to the MongoDB database.

### Step-by-Step Explanation

1.  **Import Dependencies:** It imports `mongoose`, the object data modeling (ODM) library for MongoDB, and the application's main configuration file to get the database URI.
2.  **Define `connectDB` function:** It exports a single asynchronous function named `connectDB`.
3.  **Connection Logic:** Inside a `try...catch` block, it calls `mongoose.connect` with the MongoDB URI and some options to avoid deprecation warnings.
4.  **Success & Failure:** If the connection is successful, it logs a confirmation message. If it fails, the `catch` block logs the error and immediately terminates the application with `process.exit(1)`, indicating a fatal error.

### Predicted Questions & Answers

*   **Question:** What is the advantage of having the database connection logic in its own file?
    *   **Answer:** This follows the **Separation of Concerns** principle. It keeps the main application file (`app.js`) clean and focused on server setup, while all database-related logic is neatly contained in one place. This makes the code easier to read, test, and maintain.

*   **Question:** Is `process.exit(1)` the best way to handle a connection failure?
    *   **Answer:** For a microservice, it's a robust strategy. If the service can't reach its database, it can't perform its function. Crashing immediately makes the problem visible to orchestration tools (like Docker Compose or Kubernetes), which can then automatically attempt to restart it. A more advanced implementation might include a retry mechanism with exponential backoff before exiting.

---

## 3. `config.js`

This file centralizes all environment-specific configurations.

### Step-by-Step Explanation

1.  **Load `.env`:** It uses `require('dotenv').config()` to load environment variables from a `.env` file into `process.env`.
2.  **Export Configuration Object:** It exports a JavaScript object that reads values from `process.env`.
3.  **Provide Defaults:** For each variable, it provides a sensible default value using the `||` operator (e.g., `process.env.PORT || 4000`). This ensures the application can still run even if a `.env` file is missing.
4.  **Organize JWT Settings:** It groups all JWT-related settings into a nested `jwt` object for better organization.

### Predicted Questions & Answers

*   **Question:** Why not just hardcode these configuration values?
    *   **Answer:** Hardcoding sensitive information like database URIs and JWT secrets is a major security risk. Using environment variables allows us to keep secrets out of the source code (e.g., Git repository) and allows for different configurations across different environments (development, testing, production) without changing the code.

---

## 4. `routes/auth_routes.js`

This file defines the API routes for the authentication service.

### Step-by-Step Explanation

1.  **Create Router:** It creates an instance of an `express.Router`. A router is like a mini-application, capable of having its own middleware and routing.
2.  **Import Controller & Middleware:** It imports the `auth_controller` which contains the logic for each route, and the `authenticate` middleware.
3.  **Define Routes:** It defines each endpoint:
    *   `POST /register`: Maps to the `register` function in the controller.
    *   `POST /login`: Maps to the `login` function.
    *   `POST /refresh`: Maps to the `refresh` function.
    *   `POST /logout`: Maps to the `logout` function.
    *   `GET /me`: Maps to the `me` function. Crucially, it uses the `authenticate` middleware to ensure only logged-in users can access this route.
4.  **Export Mounting Function:** Instead of exporting the router directly, it exports a function that takes the main `app` object and mounts the router on the `/v1/auth` path prefix. This makes all the defined routes available under, for example, `/v1/auth/login`.

### Predicted Questions & Answers

*   **Question:** What is the purpose of the `authenticate` middleware on the `/me` route?
    *   **Answer:** It protects the endpoint. The `authenticate` middleware runs before the `me` controller function. It checks for a valid JSON Web Token (JWT) in the request header. If the token is valid, it allows the request to proceed; otherwise, it sends a `401 Unauthorized` error, preventing unauthorized users from accessing user profile data.

---

## 5. `controllers/auth_controller.js`

This is the heart of the service, containing the business logic for each API endpoint.

### Step-by-Step Explanation

1.  **`register`:**
    *   Validates the incoming `email` and `password`.
    *   Checks if a user with that email already exists to prevent duplicates.
    *   Hashes the password using `bcrypt`.
    *   Creates a new `User` document in the database.
    *   Returns a success response.
2.  **`login`:**
    *   Validates the `email` and `password`.
    *   Finds the user by email. If not found, returns an "Invalid credentials" error.
    *   Compares the provided password with the stored hash using `bcrypt.compare`. If they don't match, returns the same error to prevent leaking information about which field was wrong.
    *   Generates a short-lived `accessToken` and a long-lived `refreshToken`.
    *   Hashes and stores the `refreshToken` in the user's document.
    *   Returns both tokens to the client.
3.  **`refresh`:**
    *   Verifies the provided `refreshToken`.
    *   Finds the user associated with the token.
    *   Finds and removes the used `refreshToken` from the database. This is **token rotation**.
    *   Generates a new pair of access and refresh tokens and saves the new refresh token.
    *   Returns the new tokens.
4.  **`logout`:**
    *   Finds the user associated with the `refreshToken`.
    *   Finds and removes the matching `refreshToken` from the user's document, effectively invalidating it.
    *   Returns a success message.
5.  **`me`:**
    *   This function runs after the `authenticate` middleware.
    *   It retrieves the user's ID from the payload that the middleware attached to the request (`req.user`).
    *   It fetches the user's data from the database (excluding the password hash and refresh tokens) and returns it.
6.  **Error Handling:** Every function is wrapped in a `try...catch` block to handle any unexpected errors and return a `500 Internal Server Error` response.

### Predicted Questions & Answers

*   **Question:** What is the difference between an access token and a refresh token?
    *   **Answer:** An **access token** is short-lived (e.g., 15 minutes) and is sent with every request to access protected resources. Its short life limits the damage if it's stolen. A **refresh token** is long-lived (e.g., 7 days) and is used only once to get a new access token when the old one expires. This provides a seamless user experience without forcing them to log in frequently.

*   **Question:** Why do you hash the refresh token before storing it in the database?
    *   **Answer:** For the same reason we hash passwords. If the database is compromised, attackers can't use the stolen refresh tokens directly to impersonate users. The application can still validate a token by hashing the one provided by the user and comparing it to the stored hash.

*   **Question:** In the `login` function, why do you return the same error message for "user not found" and "wrong password"?
    *   **Answer:** This prevents **user enumeration attacks**. If we returned different messages, an attacker could use the login endpoint to figure out which email addresses are registered in our system by trying a list of emails and seeing which ones give the "wrong password" error.

---

## 6. `middlewares/auth_middleware.js`

This file contains custom middleware for handling authentication and authorization.

### Step-by-Step Explanation

1.  **`authenticate`:**
    *   It checks the `Authorization` header for a `Bearer <token>`.
    *   If the header is missing or malformed, it returns a `401 Unauthorized` error.
    *   It extracts the token string.
    *   It uses the `tokenService` to verify the access token.
    *   If verification is successful, it attaches the token's payload (containing user ID and roles) to the `req` object as `req.user`.
    *   It calls `next()` to pass control to the next middleware or route handler.
    *   If verification fails (e.g., expired or invalid token), it returns a `401 Unauthorized` error.
2.  **`authorize`:**
    *   This is a higher-order function; it takes an array of `allowedRoles` and returns a middleware function.
    *   The returned middleware checks if `req.user` exists (meaning `authenticate` must have run first).
    *   It checks if the user's roles (from `req.user.roles`) include any of the `allowedRoles`.
    *   If the user has a permitted role, it calls `next()`.
    *   If not, it returns a `403 Forbidden` error, which means "I know who you are, but you don't have permission to be here."

### Predicted Questions & Answers

*   **Question:** What's the difference between `401 Unauthorized` and `403 Forbidden`?
    *   **Answer:** `401 Unauthorized` means the request lacks valid authentication credentials; the server doesn't know who the user is. This is used when a token is missing, malformed, or invalid. `403 Forbidden` means the server knows who the user is, but that user does not have the necessary permissions to access the requested resource.

---

## 7. `models/user_model.js`

This file defines the data structure (schema) for a user in the database.

### Step-by-Step Explanation

1.  **Import `mongoose`:** It needs mongoose to create a schema and model.
2.  **`RefreshTokenSchema`:** It first defines a small, separate schema for the embedded refresh tokens. This object contains the hashed token and a `createdAt` timestamp.
3.  **`UserSchema`:** It then defines the main user schema.
    *   `email`: A required, unique string. `index: true` is added to optimize database lookups by email.
    *   `passwordHash`: A required string to store the hashed password.
    *   `roles`: An array of strings with a default value of `['student']`.
    *   `refreshTokens`: An array that will contain documents matching the `RefreshTokenSchema`.
4.  **Export Model:** It compiles the schema into a Mongoose model named `User` and exports it.

### Predicted Questions & Answers

*   **Question:** What does `index: true` do?
    *   **Answer:** It instructs MongoDB to create a database index on the `email` field. An index is a special data structure that allows the database to find documents much faster. Since we frequently look up users by their email during login, this index significantly improves performance.

---

## 8. `services/token_service.js`

A utility module that centralizes all logic for creating, verifying, and hashing tokens.

### Step-by-Step Explanation

1.  **Import Dependencies:** It imports `jsonwebtoken` for handling JWTs, `bcrypt` for hashing, and the `config` file for secrets and settings.
2.  **JWT Functions:**
    *   `generateAccessToken`: Creates a short-lived access token signed with the access secret.
    *   `generateRefreshToken`: Creates a long-lived refresh token signed with the refresh secret.
    *   `verifyAccessToken` & `verifyRefreshToken`: Wrapper functions for `jwt.verify`, using the appropriate secret key for each token type.
3.  **Hashing Functions:**
    *   `hashToken`: An async function that hashes a token string using `bcrypt`. Used for storing refresh tokens securely.
    *   `compareToken`: An async function that compares a plain-text token with a hash to see if they match.
4.  **Export All Functions:** It exports all the helper functions for use in other parts of the application, primarily the controller.

### Predicted Questions & Answers

*   **Question:** Why is this logic in a separate "service" file?
    *   **Answer:** It follows the **Don't Repeat Yourself (DRY)** and **Separation of Concerns** principles. All token-related logic is in one place, making it easy to manage and test. The controllers are cleaner because they can just call `tokenService.generateAccessToken()` without needing to know the implementation details. If we ever needed to change our token library, we would only have to modify this one file.

---

## 9. `utils/validator.js`

A utility module for validating incoming request data.

### Step-by-Step Explanation

1.  **`rules` object:** It defines a central object containing validation rules for different fields (e.g., `email`, `password`), including `required`, `regex`, and `minLength` properties.
2.  **`validate` function:** This is a generic helper function that takes a data object and an array of field names. It iterates through the fields, looks up the corresponding rule in the `rules` object, and checks the data against it, accumulating any errors.
3.  **Exported Validators:** It exports specific validation functions like `validateRegister` and `validateLogin`. These functions simply call the generic `validate` function with the appropriate list of fields to check for that specific action.

### Predicted Questions & Answers

*   **Question:** What was the benefit of refactoring this file from its original state?
    *   **Answer:** The refactoring greatly reduced code duplication. Instead of having the same validation logic for `email` and `password` written out in two separate functions, it's now defined once in the `rules` object. This makes the code more maintainable; if we need to change a validation rule (e.g., increase the minimum password length), we only have to change it in one place.

*   **Question:** Could this validation be improved further?
    *   **Answer:** Yes. For a more complex application, using a dedicated validation library like `Joi` or `express-validator` would be better. These libraries are more powerful, can produce more detailed error messages, and can be integrated directly into the Express route definitions as middleware, which would clean up the controller code even more.
