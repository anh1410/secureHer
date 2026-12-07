# secureHer

A safety web app that listens for a keyword I choose and, when it hears it, texts my emergency contacts my live location.

## Why I built it

In a scary moment you may not be able to unlock your phone and call someone. I wanted to see if saying a single word could be enough to ask for help, so I built the full flow from voice to SMS.

## What it does

- You register once with your name, an emergency contact number and a trigger keyword. These are saved in MongoDB.
- The app keeps listening in the browser using speech recognition and shows what it hears.
- When it hears the keyword, it gets your location and sends an SMS through Twilio to each emergency contact, with your name and a Google Maps link.
- At the same time it records a 10 second video from the camera and uploads it to the backend with your location.
- Each SOS and each video is saved as an incident in the database.
- It waits 15 seconds before it can trigger again, so one shout doesn't send a flood of messages.
- The dashboard shows a live camera preview and a map of where you are.

## Tech

React, Vite, Tailwind CSS, Leaflet, Node.js, Express, MongoDB (Mongoose), Twilio, Multer.

## Run it locally

You need Node.js, a MongoDB database and a Twilio account. Speech recognition works best in Chrome. The browser only allows the mic, camera and location on localhost or HTTPS.

Backend:

```bash
cd backend
npm install
cp .env.example .env   # then fill in PORT, MONGO_URI and your Twilio details
npm run dev
```

Frontend, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend forwards `/api` calls to the backend on port 5000. You can also run `npm run build` in `frontend`, and the backend will serve the built app itself.

## What I'd improve next

- Add a manual SOS button, so it still works when speaking isn't possible.
- Add login, so only the owner can trigger alerts or see incidents.
- Store videos in cloud storage instead of the server's disk.
