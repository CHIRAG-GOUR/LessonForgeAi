# LessonForge AI - Deployment Instructions

## Prerequisites
1. **Node.js** v18 or later.
2. **Firebase Account**: You need a Firebase project.
3. **Google AI Studio Account**: You need an API key for Gemini.
4. **Vercel Account**: For deploying the Next.js application.

## Step 1: Environment Variables
Create a `.env.local` file in the root of your project and add the following:

```env
# Gemini AI
GEMINI_API_KEY=your_gemini_api_key_here

# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

## Step 2: Local Development
To test the application locally:
1. Run `npm install` to ensure all dependencies are installed.
2. Run `npm run dev` to start the development server.
3. Open `http://localhost:3000` in your browser.

## Step 3: Firebase Setup
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project.
3. Enable **Authentication** (Email/Password and Google Provider).
4. Enable **Firestore Database** (Start in test mode or configure proper security rules for the `generations` collection).
5. Enable **Storage** (Configure rules to allow authenticated users to upload files up to 10MB).

## Step 4: Vercel Deployment
1. Push your code to a GitHub, GitLab, or Bitbucket repository.
2. Go to the [Vercel Dashboard](https://vercel.com/dashboard).
3. Click **Add New** > **Project**.
4. Import your repository.
5. In the "Environment Variables" section, copy and paste all variables from your `.env.local` file.
6. Click **Deploy**.

## Future Scalability (Day 2 Operations)
- **Edge Caching**: Add caching to the `/api/generate` route for common identical queries.
- **File Upload Limits**: Ensure you implement strict file size limits and virus scanning if users are uploading Excel/PDF files to Firebase Storage.
- **RAG Implementation**: If schools want to upload large curriculums (100+ pages), implement Pinecone or Weaviate for vector chunking instead of sending raw files to Gemini.
