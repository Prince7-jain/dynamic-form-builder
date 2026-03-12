# Form Builder Application

A full-stack, customizable form builder application that allows users to create, design, share, and collect responses for custom forms. 

## 🚀 Features

* **User Authentication**: Secure login and registration system using JWT and bcrypt.
* **Interactive Form Builder**: 
  * Add multiple field types (Short Text, Long Text, Checkboxes, Radio Buttons, Dropdowns, Date, Number).
  * Mark fields as required or optional.
  * Reorder and delete fields.
* **Customizable Design**: Personalize forms with custom background colors, text colors, primary accents, and font families.
* **Public Form Sharing**: Generate unique, shareable links for forms so anyone can submit responses without needing an account.
* **Dashboard & Response Management**: View all your created forms, track submission counts, and view detailed responses in a clean interface.
* **Database Flexibility**: Built-in support for MongoDB, with an automatic fallback to in-memory storage if no database URI is provided.

## 🛠️ Tech Stack

**Frontend:**
* React 18
* Vite
* Tailwind CSS (Styling)
* React Router DOM (Navigation)
* Lucide React (Icons)

**Backend:**
* Node.js
* Express.js
* MongoDB & Mongoose (Database)
* JSON Web Tokens (JWT) for Authentication
* bcryptjs (Password Hashing)

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
* [Node.js](https://nodejs.org/) (v18 or higher recommended)
* npm (comes with Node.js)

## ⚙️ Setup & Installation

1. **Install Dependencies**
   Navigate to the project directory and install the required packages:
   ```bash
   npm install
   ```

2. **Environment Variables**
   Create a `.env` file in the root directory of the project and add the following variables:
   ```env
   # Required for secure authentication
   JWT_SECRET=your_super_secret_jwt_key_here

   # Optional: MongoDB Connection String
   # If not provided, the app will automatically use in-memory storage for testing/development
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/formbuilder
   ```

3. **Start the Development Server**
   Run the following command to start the full-stack application (both frontend and backend):
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`.

## 📦 Building for Production

To build the application for production, run:
```bash
npm run build
```
This will compile the React frontend into the `dist` directory. 

To start the production server:
```bash
npm start
```

## 🔐 Authentication Flow

1. Users must register an account to access the Dashboard and Form Builder.
2. Upon login, a JWT token is generated and stored securely in an `HttpOnly` cookie.
3. Protected API routes verify this token to ensure users can only view, edit, and delete their own forms and responses.
4. Form submission routes (`/form/:id`) remain public so anyone with the link can participate.

## 🗄️ Database Structure (MongoDB)

* **Users**: Stores `email`, `password` (hashed), and timestamps.
* **Forms**: Stores `id`, `userId` (owner), `title`, `description`, `fields` (array of form inputs), `styles`, and `isPublished` status.
* **Responses**: Stores `id`, `formId`, `answers` (key-value pairs of field IDs and user inputs), and submission timestamps.
