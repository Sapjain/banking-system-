# How to Run the SecureBank Web Application

Follow these steps to set up and run the complete project from scratch on any machine.

## Prerequisites
Before you begin, ensure you have the following installed on your system:
- **Node.js**: Download and install from [nodejs.org](https://nodejs.org/) (Version 16+ recommended).
- **Git**: (Optional) If you are cloning a repository.

## Step 1: Open the Project Directory
1. Open your terminal (Command Prompt, PowerShell, or macOS/Linux Terminal).
2. Navigate to the folder where the project is located. For example:
   ```bash
   cd f:\sp
   ```

## Step 2: Install Dependencies
The project relies on a few backend packages (Express, SQLite, JSONWebToken, bcrypt). Install them by running:
```bash
npm install
```
*(This will read the `package.json` file and download all required modules into a `node_modules` folder).*

## Step 3: Configure Environment Variables
The application requires a few secret keys to run securely.
1. In the root directory (`f:\sp`), create a file named `.env` if it doesn't already exist.
2. Add the following configuration to the `.env` file:
   ```env
   # JWT secret for signing auth tokens (make this a long, random string in production)
   JWT_SECRET=super_secret_jwt_key_2024
   JWT_EXPIRES_IN=1h
   
   # Server Port
   PORT=3000
   
   # Default Administrator Credentials (created automatically on first run)
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=Admin@1234!
   ```

## Step 4: Start the Server
Start the backend Express server. This command will also automatically initialize the SQLite database (`bank.db`) and seed the default admin account.

```bash
node server/index.js
```
*You can also use `npm start` if you have that script defined in package.json, but `node server/index.js` is the direct way.*

**Expected Output:**
```
[DB] Database initialized
[DB] Admin user seeded: admin

🏦 Secure Banking System running at http://localhost:3000
   Admin credentials: admin / Admin@1234!
```

## Step 5: Access the Application
1. Open your web browser (Chrome, Firefox, Edge, etc.).
2. Navigate to: **`http://localhost:3000`**
3. You should be automatically redirected to the Login page (`/login.html`).

## Step 6: Test the System
- **Login as Admin:** Use the credentials defined in your `.env` file (e.g., `admin` / `Admin@1234!`) to access the dashboard and the exclusive Admin Panel.
- **Register a New User:** Click "Register here" on the login page to create a standard user account. New accounts automatically start with a $1,000 balance.

## Troubleshooting FAQ
- **Address already in use (EADDRINUSE):** This means another program is using port 3000. Stop the existing terminal process (using `Ctrl+C`) or change the `PORT` variable in your `.env` file to `3001` and restart the server.
- **Missing modules error:** If the server fails to start complaining about missing modules, ensure you ran `npm install` successfully without errors.
- **Resetting the Database:** If you want to completely wipe all users, accounts, and transactions to start fresh, simply delete the `bank.db` file in the root directory and restart the server. It will automatically recreate fresh tables.
